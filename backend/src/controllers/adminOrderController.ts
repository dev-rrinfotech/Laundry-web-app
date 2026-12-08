import { Request, Response } from "express";
import prisma from "../../src/prisma";
import { ordersToCsvBuffer } from "../utils/csv";
import { parseISO } from "date-fns";
import { generateOrderId } from "../utils/idGen";

// GET /admin/orders?branchId=...
export const listOrders = async (req: Request, res: Response) => {
  try {
    const { branchId } = req.query;

    const orders = await prisma.order.findMany({
      where: {
        branchId: BigInt(branchId as string),
      },
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        items: true,
        payments: true,
        invoice: true,
        complaints: {
          select: {
            id: true,
            complaintCode: true,
            status: true,
          },
        },
        logs: {
          orderBy: { timestamp: "desc" },
          take: 1, 
        },
      },
    });

    res.json(orders);
  } catch (err) {
    console.error("listOrders error", err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
};


// GET /admin/orders/:id
export const getOrder = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const order = await prisma.order.findUnique({
      where: { id: BigInt(id) as any },
      include: {
        customer: true,
        invoice: true,
        payments: true,
        staff: true,
        driver: true,
        items: {
          include: {
            itemService: {
              include: {
                item: true,
                serviceMaster: true,
              }
            }
          }
        },
      },
    });

    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
  } catch (err) {
    console.error("getOrder", err);
    res.status(500).json({ error: "internal" });
  }
};



// PATCH /admin/orders/:id/cancel
export const cancelOrder = async (req: Request, res: Response) => {
  try {
    const idParam = req.params.id;

    if (!idParam || isNaN(Number(idParam))) {
      return res.status(400).json({ error: "Invalid order id" });
    }

    const orderId = BigInt(idParam);

    const { items, reason } = req.body || {};
    const userId = (req as any).user?.id || null;

    // Mandatory cancellation reason
    if (!reason || typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        error: "Cancellation reason is required",
      });
    }

    if (items && !Array.isArray(items)) {
      return res.status(400).json({
        error: "Invalid items payload",
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    //  Delivered orders → Complaint only
    if (order.status === "delivered") {
      return res.status(400).json({
        error: "Delivered orders cannot be cancelled. Use complaint flow.",
      });
    }

    await prisma.$transaction(async (tx) => {

      // ==================================================
      // FULL ORDER CANCELLATION
      // ==================================================
      if (!items || items.length === 0) {
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: "cancelled",
            cancellationDate: new Date(),
            cancellationReason: reason.trim(),
            cancelledById: userId ? BigInt(userId) : null,
          },
        });

        await tx.orderItem.updateMany({
          where: { orderId },
          data: { status: "cancelled", qty: 0 },
        });

        await tx.orderLog.create({
          data: {
            orderId,
            status: "cancelled",
            notes: reason.trim(),
            changedBy: userId,
          },
        });

        return;
      }

      // ==================================================
      //  PARTIAL CANCELLATION
      // ==================================================
      for (const item of items) {
        const orderItem = await tx.orderItem.findUnique({
          where: { id: BigInt(item.orderItemId) },
        });

        if (!orderItem || orderItem.status === "cancelled") continue;

        if (item.cancelQty > orderItem.qty) {
          throw new Error("Cancel quantity exceeds ordered quantity");
        }

        const remainingQty = orderItem.qty - item.cancelQty;

        if (remainingQty === 0) {
          await tx.orderItem.update({
            where: { id: orderItem.id },
            data: { qty: 0, status: "cancelled" },
          });
        } else {
          await tx.orderItem.update({
            where: { id: orderItem.id },
            data: { qty: remainingQty },
          });
        }
      }

      const activeItems = await tx.orderItem.findMany({
        where: { orderId, status: "active" },
      });

      const newTotal = activeItems.reduce(
        (sum, i) => sum + Number(i.price) * i.qty,
        0
      );

      await tx.order.update({
        where: { id: orderId },
        data: { total: newTotal },
      });

      await tx.orderLog.create({
        data: {
          orderId,
          status: "partial_cancel",
          notes: JSON.stringify({
            reason: reason.trim(),
            items,
          }),
          changedBy: userId,
        },
      });
    });

    const updatedOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    res.json(updatedOrder);

  } catch (err: any) {
    console.error("cancelOrder", err);
    res.status(400).json({ error: err.message || "Internal error" });
  }
};




// PATCH /admin/orders/:id/assign
export const assignOrder = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { staffId, driverId } = req.body;
    const data: any = {};
    if (staffId) data.staffId = BigInt(staffId) as any;
    if (driverId) data.driverId = BigInt(driverId) as any;

    const order = await prisma.order.update({
      where: { id: BigInt(id) as any },
      data,
    });

    await prisma.orderLog.create({
      data: { orderId: BigInt(id) as any, status: "assigned", notes: `Assigned staff:${staffId} driver:${driverId}` }
    });

    res.json(order);
  } catch (err) {
    console.error("assignOrder", err);
    res.status(500).json({ error: "internal" });
  }
};

// GET /admin/orders/export/:branchId?startDate=...&endDate=...
export const exportOrders = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const startDate = req.query.startDate ? parseISO(String(req.query.startDate)) : null;
    const endDate = req.query.endDate ? parseISO(String(req.query.endDate)) : null;

    if (!branchId || !startDate || !endDate) return res.status(400).json({ error: "branchId + startDate + endDate required" });

    const orders = await prisma.order.findMany({
      where: {
        branchId: BigInt(branchId) as any,
        createdAt: { gte: startDate, lte: endDate }
      },
      include: { customer: true, items: { include: { itemService: true } } },
      orderBy: { createdAt: "desc" },
    });

    const buffer = await ordersToCsvBuffer(orders);
    res.setHeader("Content-Disposition", `attachment; filename=branch_${branchId}_orders.csv`);
    res.setHeader("Content-Type", "text/csv");
    res.send(buffer);
  } catch (err) {
    console.error("exportOrders", err);
    res.status(500).json({ error: "internal" });
  }
};


export const getAssignableUsers = async (req: Request, res: Response) => {
  try {
    const orderId = Number(req.params.id);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { branchId: true }
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const branchId = order.branchId;

    // Fetch staff (role = staff)
    const staff = await prisma.user.findMany({
      where: {
        role: "staff",
        isActive: true,
        branchId: branchId,
      },
      select: {
        id: true,
        name: true,
        role: true,
      },
    });

    // Fetch drivers (role = driver)
    const drivers = await prisma.user.findMany({
      where: {
        role: "driver",
        isActive: true,
        branchId: branchId,
      },
      select: {
        id: true,
        name: true,
        role: true,
      },
    });

    return res.json({
      staff,
      drivers,
    });

  } catch (error: any) {
    console.error("getAssignableUsers ERROR:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// PATCH /admin/orders/:id/status
export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { status: newStatus } = req.body;

    const allowedStatuses = [
      "pending",
      "in_process",
      "ready_for_delivery",
      "delivered",
    ];

    if (!allowedStatuses.includes(newStatus)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const order = await prisma.order.findUnique({
      where: { id: BigInt(id) },
      select: { status: true },
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const currentStatus = order.status;

    const workflow: Record<string, string[]> = {
      pending: ["in_process"],
      in_process: ["ready_for_delivery"],
      ready_for_delivery: ["delivered"],
      delivered: [],
    };

    if (!workflow[currentStatus]?.includes(newStatus)) {
      return res.status(400).json({
        error: `Invalid transition: cannot move from '${currentStatus}' to '${newStatus}'`,
      });
    }

    //  Build update payload dynamically
    const updateData: any = {
      status: newStatus,
    };

    //  Auto set deliveryTime ONLY when delivered
    if (newStatus === "delivered") {
      updateData.deliveryTime = new Date();
    }

    const updated = await prisma.order.update({
      where: { id: BigInt(id) },
      data: updateData,
    });

    await prisma.orderLog.create({
      data: {
        orderId: BigInt(id),
        status: newStatus,
        notes: `Status changed from ${currentStatus} → ${newStatus}`,
      },
    });

    return res.json(updated);
  } catch (err) {
    console.error("updateOrderStatus ERROR:", err);
    return res.status(500).json({ error: "internal" });
  }
};


export const getComplaintsByOrderId = async (
  req: Request,
  res: Response
) => {
  try {
    //  MUST COME FROM PARAMS
    const orderId = Number(req.params.id);

    if (!orderId || isNaN(orderId)) {
      return res.status(400).json({ error: "Invalid orderId" });
    }

    const complaints = await prisma.complaint.findMany({
      where: {
        orderId: BigInt(orderId),
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        complaintCode: true,
        scope: true,
        status: true,
        type: true,
        priority: true,
        description: true,
        createdAt: true,
        resolvedAt: true,

        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },

        items: {
          select: {
            affectedQty: true,
            orderItem: {
              select: {
                qty: true,
                itemService: {
                  select: {
                    name: true,
                    item: {
                      select: {
                        name: true,
                      },
                    },
                    serviceMaster: {
                      select: {
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    res.json({
      orderId,
      total: complaints.length,
      data: complaints,
    });
  } catch (err) {
    console.error("getComplaintsByOrderId", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

