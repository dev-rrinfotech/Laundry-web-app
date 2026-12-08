import { Request, Response } from "express";
import prisma from "../prisma";
import { exportToExcel } from "../utils/excelExport";

const toNumber = (v: any): number => {
  if (v === null || v === undefined) return 0;
  return Number(v);
};

async function getBranchTax(branchId: bigint) {
  const settings = await prisma.branchSettings.findUnique({
    where: { branchId },
    select: {
      cgstPercent: true,
      sgstPercent: true,
    },
  });

  return {
    cgstRate: toNumber(settings?.cgstPercent) / 100,
    sgstRate: toNumber(settings?.sgstPercent) / 100,
  };
}

function calculateInvoiceAmounts(
  rawTotal: number,
  cgstRate: number,
  sgstRate: number,
  discountAmount?: number | null
) {
  const safeDiscount = toNumber(discountAmount);

  const cgst = rawTotal * cgstRate;
  const sgst = rawTotal * sgstRate;

  const gross = rawTotal + cgst + sgst;
  const finalTotal = Math.max(gross - safeDiscount, 0);

  return {
    rawTotal,
    cgst,
    sgst,
    taxTotal: cgst + sgst,
    discountAmount: safeDiscount,
    finalTotal,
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


export const exportSalesExcel = async (req: Request, res: Response) => {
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
        invoice: {
        select: {
            invoiceNo: true,
            discountAmount: true,
        },
        },
    },
    orderBy: { createdAt: "desc" },
  });


  const rows = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount,
    );

    return {
      orderCode: o.orderCode,
      invoiceNo: o.invoice?.invoiceNo,
      subtotal: calc.rawTotal,
      cgst: calc.cgst,
      sgst: calc.sgst,
      discount: calc.discountAmount,
      finalAmount: calc.finalTotal,
      date: o.createdAt.toISOString().split("T")[0],
    };
  });

  await exportToExcel(res, "Sales_Report", "Sales", [
    { header: "Order Code", key: "orderCode" },
    { header: "Invoice NO", key: "invoiceNO"},
    { header: "Subtotal", key: "subtotal" },
    { header: "CGST", key: "cgst" },
    { header: "SGST", key: "sgst" },
    { header: "Discount", key: "discount" },
    { header: "Final Amount", key: "finalAmount" },
    { header: "Date", key: "date" },
  ], rows);
};


export const exportTaxExcel = async (req: Request, res: Response) => {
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
    include: { invoice: true },
  });

  const rows = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount,
    );

    return {
      orderCode: o.orderCode,
      invoiceNO: o.invoice?.invoiceNo,
      taxableValue: calc.rawTotal,
      cgst: calc.cgst,
      sgst: calc.sgst,
      totalTax: calc.taxTotal,
      invoiceTotal: calc.finalTotal,
    };
  });

  await exportToExcel(res, "GST_Report", "GST", [
    { header: "Order Code", key: "orderCode" },
    { header: "Invoice NO", key: "invoiceNO"},
    { header: "Taxable Value", key: "taxableValue" },
    { header: "CGST", key: "cgst" },
    { header: "SGST", key: "sgst" },
    { header: "Total Tax", key: "totalTax" },
    { header: "Invoice Total", key: "invoiceTotal" },
  ], rows);
};


export const exportPaymentExcel = async (req: Request, res: Response) => {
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

  const rows = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount,
    );

    return {
      orderCode: o.orderCode,
      invoiceNO: o.invoice?.invoiceNo,
      method: o.payments[0]?.paymentMethod ?? "UNKNOWN",
      paidAmount: calc.finalTotal,
    };
  });

  await exportToExcel(res, "Payment_Report", "Payments", [
    { header: "Order Code", key: "orderCode" },
    { header: "Invoice NO", key: "invoiceNO"},
    { header: "Payment Method", key: "method" },
    { header: "Paid Amount", key: "paidAmount" },
  ], rows);
};

/* -------------------------------------------------------------------------- */
/*  ORDER CANCELLATION EXCEL                                                 */
/* -------------------------------------------------------------------------- */
export const exportOrderCancellationExcel = async (req: Request, res: Response) => {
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
      customer: true,
      cancelledBy: true,
      payments: true,
    },
    orderBy: { cancellationDate: "desc" },
  });

  const rows = orders.map((o) => ({
    orderCode: o.orderCode,
    customerName: o.customer.name,
    customerPhone: o.customer.phone,
    cancelledOn: o.cancellationDate
      ? o.cancellationDate.toISOString().split("T")[0]
      : "",
    cancelledBy: o.cancelledBy?.name ?? "System",
    reason: o.cancellationReason,
    paymentStatus: o.paymentStatus,
    paidAmount: o.payments.reduce((s, p) => s + toNumber(p.amount), 0),
  }));

  await exportToExcel(res, "Order_Cancellation_Report", "Cancellations", [
    { header: "Order Code", key: "orderCode" },
    { header: "Customer Name", key: "customerName" },
    { header: "Phone", key: "customerPhone" },
    { header: "Cancelled On", key: "cancelledOn" },
    { header: "Cancelled By", key: "cancelledBy" },
    { header: "Reason", key: "reason" },
    { header: "Payment Status", key: "paymentStatus" },
    { header: "Paid Amount", key: "paidAmount" },
  ], rows);
};


/* -------------------------------------------------------------------------- */
/*  CREDIT PAYMENT EXCEL                                                     */
/* -------------------------------------------------------------------------- */
export const exportCreditPaymentExcel = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const dateFilter = getDateFilter(from as string, to as string);

  const payments = await prisma.payment.findMany({
    where: {
      branchId,
      status: "CREDIT",
      ...(dateFilter ? { createdAt: dateFilter.createdAt } : {}),
    },
    include: {
      order: { include: { customer: true, invoice: true } },
      user: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const rows = payments.map((p) => ({
    orderCode: p.order.orderCode,
    invoiceNO: p.order.invoice?.invoiceNo,
    customerName: p.order.customer.name,
    customerPhone: p.order.customer.phone,
    paymentMethod: p.paymentMethod,
    creditAmount: p.amount,
    takenBy: p.user.name,
    date: p.createdAt.toISOString().split("T")[0],
  }));

  await exportToExcel(res, "Credit_Payment_Report", "Credits", [
    { header: "Order Code", key: "orderCode" },
    { header: "Invoice No", key: "invoiceNo" },
    { header: "Customer Name", key: "customerName" },
    { header: "Phone", key: "customerPhone" },
    { header: "Payment Method", key: "paymentMethod" },
    { header: "Credit Amount", key: "creditAmount" },
    { header: "Taken By", key: "takenBy" },
    { header: "Date", key: "date" },
  ], rows);
};


/* -------------------------------------------------------------------------- */
/*  TOTAL ORDER EXCEL (ALL STATUS)                                           */
/* -------------------------------------------------------------------------- */
export const exportTotalOrderExcel = async (req: Request, res: Response) => {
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
      customer: true,
      invoice: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const rows = orders.map((o) => {
    const calc = calculateInvoiceAmounts(
      toNumber(o.total),
      tax.cgstRate,
      tax.sgstRate,
      o.invoice?.discountAmount,
    );

    return {
      orderCode: o.orderCode,
      customerName: o.customer.name,
      status: o.status,
      paymentStatus: o.paymentStatus,
      subtotal: calc.rawTotal,
      tax: calc.taxTotal,
      finalAmount: calc.finalTotal,
      date: o.createdAt.toISOString().split("T")[0],
    };
  });

  await exportToExcel(res, "Total_Order_Report", "Orders", [
    { header: "Order Code", key: "orderCode" },
    { header: "Customer Name", key: "customerName" },
    { header: "Order Status", key: "status" },
    { header: "Payment Status", key: "paymentStatus" },
    { header: "Subtotal", key: "subtotal" },
    { header: "Tax", key: "tax" },
    { header: "Final Amount", key: "finalAmount" },
    { header: "Date", key: "date" },
  ], rows);
};


/* -------------------------------------------------------------------------- */
/*  CUSTOMER PURCHASE EXCEL                                                 */
/* -------------------------------------------------------------------------- */
export const exportCustomerPurchaseExcel = async (req: Request, res: Response) => {
  const branchId = BigInt((req as any).auth.branchId);
  const { from, to } = req.query;

  const tax = await getBranchTax(branchId);
  const dateFilter = getDateFilter(from as string, to as string);

  const customers = await prisma.customer.findMany({
    where: {
      orders: {
        some: {
          branchId,
          status: "delivered",
          ...(dateFilter || {}),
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

  const rows = customers.map((c) => {
    let totalSpent = 0;

    c.orders.forEach((o) => {
      const calc = calculateInvoiceAmounts(
        toNumber(o.total),
        tax.cgstRate,
        tax.sgstRate,
        o.invoice?.discountAmount,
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

  await exportToExcel(res, "Customer_Purchase_Report", "Customers", [
    { header: "Customer Name", key: "customerName" },
    { header: "Phone", key: "phone" },
    { header: "Total Orders", key: "totalOrders" },
    { header: "Total Spent", key: "totalSpent" },
  ], rows);
};



