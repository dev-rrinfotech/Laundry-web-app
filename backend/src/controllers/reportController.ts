import { Request, Response } from "express";
import prisma from "../prisma";
import { Decimal } from "@prisma/client/runtime/library";

const toNumber = (v: any) => Number(v ?? 0);

async function getBranchTax(branchId: bigint) {
  const settings = await prisma.branchSettings.findUnique({
    where: { branchId },
    select: {
      cgstPercent: true,
      sgstPercent: true,
    },
  });

  return {
    cgstRate: (settings?.cgstPercent ?? 0) / 100,
    sgstRate: (settings?.sgstPercent ?? 0) / 100,
  };
}

function calculateInvoiceAmounts(
  rawTotal: number,
  cgstRate: number,
  sgstRate: number,
  discountAmount?: number | null
) {
  const cgst = rawTotal * cgstRate;
  const sgst = rawTotal * sgstRate;

  const gross = rawTotal + cgst + sgst;

  const discount = toNumber(discountAmount);




  return {
    rawTotal,
    cgst,
    sgst,
    taxTotal: cgst + sgst,
    discountAmount,
    finalTotal: gross - discount,
  };
}

function getDateFilter(from?: string, to?: string) {
  if (!from || !to) return undefined;
  return {
    createdAt: {
      gte: new Date(from),
      lte: new Date(to),
    },
  };
}


/* -------------------------------------------------------------------------- */
/* 1️ SALES REPORT                                                            */
/* -------------------------------------------------------------------------- */
export const salesReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const orders = await prisma.order.findMany({
    where: {
      branchId,
      status: "delivered",
      ...(dateFilter || {}),
    },
    include: {
      invoice: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const data = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount,
    );

    return {
      orderCode: o.orderCode,
      invoiceNO: o.invoice?.invoiceNo,
      subtotal: calc.rawTotal,
      cgst: calc.cgst,
      sgst: calc.sgst,
      discount: calc.discountAmount,
      finalAmount: calc.finalTotal,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    };
  });

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 2️ PAYMENT REPORT                                                          */
/* -------------------------------------------------------------------------- */
export const paymentReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const orders = await prisma.order.findMany({
    where: {
      branchId,
      paymentStatus: "SUCCESS",
      ...(dateFilter || {}),
    },
    include: {
      payments: true,
      invoice: true,
    },
  });

  const data = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount
    );

    return {
      orderCode: o.orderCode,
      invoiceNo: o.invoice?.invoiceNo,
      paymentMethod: o.payments[0]?.paymentMethod ?? "UNKNOWN",
      subtotal: calc.rawTotal,
      tax: calc.taxTotal,
      discount: calc.discountAmount,
      paidAmount: calc.finalTotal,
      createdAt: o.createdAt,
    };
  });

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 3️ GST / TAX REPORT (FULLY RECALCULATED)                                    */
/* -------------------------------------------------------------------------- */
export const taxReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const orders = await prisma.order.findMany({
    where: {
      branchId,
      status: "delivered",
      ...(dateFilter || {}),
    },
    include: {
      invoice: true,
    },
  });

  const data = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount,
    );

    return {
      orderCode: o.orderCode,
      invoiceNo: o.invoice?.invoiceNo,
      taxableValue: calc.rawTotal,
      cgst: calc.cgst,
      sgst: calc.sgst,
      totalTax: calc.taxTotal,
      invoiceTotal: calc.finalTotal,
      createdAt: o.createdAt,
    };
  });

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 4️ ORDER REPORT                                                            */
/* -------------------------------------------------------------------------- */
export const orderReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const orders = await prisma.order.findMany({
    where: {
      branchId,
      ...(dateFilter || {}),
    },
    include: { invoice: true },
    orderBy: { createdAt: "desc" },
  });

  const data = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount
    );

    return {
      orderCode: o.orderCode,
      status: o.status,
      subtotal: calc.rawTotal,
      finalAmount: calc.finalTotal,
      createdAt: o.createdAt,
    };
  });

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 5️ CUSTOMER REPORT                                                         */
/* -------------------------------------------------------------------------- */
export const customerReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const customers = await prisma.customer.findMany({
    where: {
      orders: {
        some: {
          branchId,
          ...(dateFilter || {}),
        },
      },
    },
    include: {
      orders: {
        include: { invoice: true },
      },
    },
  });

  const data = customers.map((c) => {
    let totalSpent = 0;

    c.orders.forEach((o) => {
      const calc = calculateInvoiceAmounts(
        toNumber(o.total),
        tax.cgstRate,
        tax.sgstRate,
        o.invoice?.discountAmount
      );
      totalSpent += calc.finalTotal;
    });

    return {
      name: c.name,
      phone: c.phone,
      totalOrders: c.orders.length,
      totalSpent,
    };
  });

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 6️ ORDER CANCELLATION REPORT                                               */
/* -------------------------------------------------------------------------- */
export const orderCancellationReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const dateFilter = getDateFilter(from as string, to as string);

  const orders = await prisma.order.findMany({
    where: {
      branchId,
      status: "cancelled",
      ...(dateFilter || {}),
    },
    include: {
      cancelledBy: true,
      customer: true,
      payments: true,
    },
    orderBy: { cancellationDate: "desc" },
  });

  const data = orders.map((o) => ({
    orderCode: o.orderCode,
    customerName: o.customer.name,
    customerPhone: o.customer.phone,
    cancelledOn: o.cancellationDate,
    cancelledBy: o.cancelledBy?.name || "System",
    reason: o.cancellationReason,
    notes: o.cancellationNotes,
    paymentStatus: o.paymentStatus,
    paidAmount:
      o.payments.reduce((sum, p) => sum + (p.amount || 0), 0) || 0,
  }));

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 7️ CREDIT PAYMENT REPORT                                                   */
/* -------------------------------------------------------------------------- */
export const creditPaymentReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const dateFilter = getDateFilter(from as string, to as string);

  const payments = await prisma.payment.findMany({
    where: {
      branchId,
      status: "CREDIT",
      ...(dateFilter
        ? { createdAt: dateFilter.createdAt }
        : {}),
    },
    include: {
      order: {
        include: {
          customer: true,
          invoice: true,
        },
      },
      user: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const data = payments.map((p) => ({
    orderCode: p.order.orderCode,
    invoiceNo: p.order.invoice?.invoiceNo,
    customerName: p.order.customer.name,
    customerPhone: p.order.customer.phone,
    paymentMethod: p.paymentMethod,
    creditAmount: p.amount,
    takenBy: p.user.name,
    createdAt: p.createdAt,
  }));

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 8️ TOTAL ORDER REPORT (ALL STATUS)                                         */
/* -------------------------------------------------------------------------- */
export const totalOrderReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const orders = await prisma.order.findMany({
    where: {
      branchId,
      ...(dateFilter || {}),
    },
    include: {
      invoice: true,
      customer: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const data = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount
    );

    return {
      orderCode: o.orderCode,
      customerName: o.customer.name,
      status: o.status, // pending | delivered | cancelled
      paymentStatus: o.paymentStatus,
      subtotal: calc.rawTotal,
      tax: calc.taxTotal,
      finalAmount: calc.finalTotal,
      createdAt: o.createdAt,
    };
  });

  res.json(data);
};


/* -------------------------------------------------------------------------- */
/* 9️ CUSTOMER PURCHASE REPORT (BRANCH)                                      */
/* -------------------------------------------------------------------------- */
export const customerPurchaseReport = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const customers = await prisma.customer.findMany({
    where: {
      orders: {
        some: {
          branchId,
          ...(dateFilter || {}),
          status: "delivered",
        },
      },
    },
    include: {
      orders: {
        where: {
          branchId,
          status: "delivered",
          ...(dateFilter || {}),
        },
        include: { invoice: true },
      },
    },
  });

  const data = customers.map((c) => {
    let totalSpent = 0;

    c.orders.forEach((o) => {
      const calc = calculateInvoiceAmounts(
        toNumber(o.total),
        tax.cgstRate,
        tax.sgstRate,
        o.invoice?.discountAmount
      );
      totalSpent += calc.finalTotal;
    });

    return {
      customerName: c.name,
      phone: c.phone,
      totalOrders: c.orders.length,
      totalSpent,
    };
  });

  res.json(data);
};


