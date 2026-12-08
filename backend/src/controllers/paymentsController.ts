import { Request, Response } from "express";
import prisma from "../prisma";

/* =====================================================
   POST /admin/payments/settle
   Settle payment for SINGLE or MULTIPLE orders
   ===================================================== */
export const settleOrderPayments = async (
  req: Request,
  res: Response
) => {
  try {
    const { orderIds, method } = req.body;
    const userId = (req as any).auth?.id;

    /* ---------------- VALIDATION ---------------- */
    if (
      !Array.isArray(orderIds) ||
      orderIds.length === 0
    ) {
      return res.status(400).json({
        error: "orderIds array is required",
      });
    }

    if (!["CASH", "UPI", "CARD", "WALLET"].includes(method)) {
      return res.status(400).json({
        error: "Invalid payment method",
      });
    }

    /* ---------------- FETCH ORDERS ---------------- */
    const orders = await prisma.order.findMany({
      where: {
        id: { in: orderIds.map(BigInt) },
        status: "delivered",
        paymentStatus: {
          in: ["CREDIT"],
        },
      },
      include: {
        payments: {
          where: { status: "CREDIT" },
        },
      },
    });

    if (!orders.length) {
      return res.status(400).json({
        error: "No eligible delivered unpaid orders found",
      });
    }

    /* ---------------- TRANSACTION ---------------- */
    let settledCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const order of orders) {
        const payment = order.payments[0];
        if (!payment) continue;

        // 1️ Update payment
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "SUCCESS",
            paymentMethod: method,
            userId: BigInt(userId),
          },
        });

        // 2️ Update order paymentStatus
        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "SUCCESS",
          },
        });

        settledCount++;
      }
    });

    return res.json({
      success: true,
      settledCount,
      orderIds,
    });
  } catch (error) {
    console.error("settleOrderPayments error:", error);
    return res.status(500).json({
      error: "Failed to settle payments",
    });
  }
};
