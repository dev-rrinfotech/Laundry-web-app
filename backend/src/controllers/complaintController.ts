import { Request, Response } from "express";
import { prisma } from "../prisma";
import { generateComplaintId } from "../utils/idGen";

export const createComplaint = async (req: Request, res: Response) => {
  try {
    const { orderId, scope, type, priority, description, items = [] } = req.body;

    if (!orderId || !scope || !type || !description) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const order = await prisma.order.findUnique({
      where: { id: BigInt(orderId) },
      select: {
        id: true,
        branchId: true,
        customerId: true,
        status: true,
        branch: {
          select: {
            storeId: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.status !== "delivered") {
      return res.status(400).json({ error: "Order not delivered" });
    }

    const serial =
      (await prisma.complaint.count({
        where: {
          storeId: order.branch.storeId,
          branchId: order.branchId,
        },
      })) + 1;

    const complaintCode = generateComplaintId(
      Number(order.branch.storeId),
      Number(order.branchId),
      serial
    );

    const complaint = await prisma.$transaction(async (tx) => {
      const created = await tx.complaint.create({
        data: {
          complaintCode,
          storeId: order.branch.storeId,
          branchId: order.branchId,
          orderId: order.id,
          customerId: order.customerId,
          scope,
          type,
          priority,
          description,
        },
      });

      if (scope === "ITEM" && items.length > 0) {
        for (const it of items) {
          await tx.complaintItem.create({
            data: {
              complaintId: created.id,
              orderItemId: BigInt(it.orderItemId),
              affectedQty: it.affectedQty,
            },
          });
        }
      }

      return created;
    });

    res.json(complaint);
  } catch (err) {
    console.error("createComplaint", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getComplaints = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.query.branchId);
    const status = req.query.status as string | undefined;
    const scope = req.query.scope as string | undefined;

    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const skip = (page - 1) * limit;

    if (!branchId) {
      return res.status(400).json({ error: "branchId is required" });
    }

    /* --------------------------------------------- */
    /* WHERE CLAUSE */
    /* --------------------------------------------- */

    const where: any = {
      branchId: BigInt(branchId),
    };

    if (status) where.status = status;
    if (scope) where.scope = scope;

    /* --------------------------------------------- */
    /* QUERY */
    /* --------------------------------------------- */

    const [complaints, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          complaintCode: true,
          scope: true,
          status: true,
          type: true,
          priority: true,
          description: true,
          createdAt: true,

          order: {
            select: {
              id: true,
              orderCode: true,
            },
          },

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
      }),

      prisma.complaint.count({ where }),
    ]);

    /* --------------------------------------------- */
    /* RESPONSE */
    /* --------------------------------------------- */

    res.json({
      data: complaints,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("getComplaintsByBranch", err);
    res.status(500).json({ error: "Internal server error" });
  }
};


export const updateComplaintStatus = async (req: Request, res: Response) => {
  try {
    const complaintId = Number(req.params.id);
    const { status: nextStatus, actionTaken } = req.body;

    if (!complaintId || !nextStatus) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const allowedStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"];
    if (!allowedStatuses.includes(nextStatus)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const complaint = await prisma.complaint.findUnique({
      where: { id: BigInt(complaintId) },
      select: { status: true },
    });

    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    const currentStatus = complaint.status;

    /* ----------------------------------
       WORKFLOW VALIDATION (IMPORTANT)
    ---------------------------------- */
    const validTransitions: Record<string, string[]> = {
      OPEN: ["IN_PROGRESS"],
      IN_PROGRESS: ["RESOLVED", "REJECTED"],
      RESOLVED: [],
      REJECTED: [],
    };

    if (!validTransitions[currentStatus]?.includes(nextStatus)) {
      return res.status(400).json({
        error: `Invalid status transition from ${currentStatus} to ${nextStatus}`,
      });
    }

    /* ----------------------------------
       ACTION TAKEN VALIDATION
    ---------------------------------- */
    if (nextStatus === "RESOLVED" && (!actionTaken || !actionTaken.trim())) {
      return res.status(400).json({
        error: "Action taken is required before resolving complaint",
      });
    }

    const updated = await prisma.complaint.update({
      where: { id: BigInt(complaintId) },
      data: {
        status: nextStatus,
        actionTaken:
          nextStatus === "RESOLVED" ? actionTaken.trim() : undefined,
        resolvedAt:
          nextStatus === "RESOLVED" || nextStatus === "REJECTED"
            ? new Date()
            : null,
      },
    });

    res.json(updated);
  } catch (err) {
    console.error("updateComplaintStatus", err);
    res.status(500).json({ error: "Internal server error" });
  }
};


