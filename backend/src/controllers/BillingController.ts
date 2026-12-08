import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware"; // exports PrismaClient
import { Prisma } from "@prisma/client";
import { generateInvoiceId } from "../utils/idGen";
import { PaymentMethod } from "@prisma/client";
import { PaymentStatus } from "@prisma/client";
/**
 * -------------------------------------------------------
 * GET NEXT INVOICE NUMBER (Invoice page open)
 * -------------------------------------------------------
 * GET /admin/invoices/next/:orderId
 */
    export const getNextInvoice = async (req: Request, res: Response) => {
      try {
        const { orderId } = req.params;
        if (!orderId) {
          return res.status(400).json({ error: "orderId is required" });
        }

        const orderIdBigInt = BigInt(orderId);

        const order = await prisma.order.findUnique({
          where: { id: orderIdBigInt },
          include: { branch: true },
        });

        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }

        //  Prevent duplicate invoice
        const existing = await prisma.invoice.findUnique({
          where: { orderId: order.id },
        });

        if (existing) {
          return res.json({
            invoiceNo: existing.invoiceNo,
            alreadyGenerated: true,
            invoiceId: existing.id,
          });
        }

        //  calculate serial
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const serial =
          (await prisma.invoice.count({
            where: {
              branchId: order.branchId,
              createdAt: { gte: startOfMonth },
            },
          })) + 1;

        const invoiceNo = generateInvoiceId(
          Number(order.branch.storeId),
          Number(order.branchId),
          serial
        );

        return res.json({
          invoiceNo,
          alreadyGenerated: false,
        });
      } catch (err) {
        console.error("getNextInvoice error", err);
        return res.status(500).json({ error: "Failed to generate invoice number" });
      }
    };


/**
 * -------------------------------------------------------
 * CREATE INVOICE (Make Invoice button)
 * -------------------------------------------------------
 * POST /admin/invoices
 */

  export const createInvoice = async (req: Request, res: Response) => {
    try {
      const auth = (req as any).auth;

      const {
        orderId,
        invoiceNo,
        customerGST,
        paymentMethod,
        paymentStatus,
        discountAmount,
        discountType,
        discountValue,
      }: {
        orderId: number;
        invoiceNo: string;
        customerGST?: string;
        paymentMethod: PaymentMethod;
        paymentStatus: PaymentStatus;
        discountAmount: number;
        discountType: string;
        discountValue: number;
      } = req.body;

      // -----------------------------
      // VALIDATION
      // -----------------------------
      if (!orderId || !invoiceNo || !paymentMethod || !paymentStatus) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const order = await prisma.order.findUnique({
        where: { id: BigInt(orderId) },
        include: {
          items: true,
          customer: true,
        },
      });

      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      //  Prevent duplicate invoice
      const existingInvoice = await prisma.invoice.findUnique({
        where: { orderId: order.id },
      });

      if (existingInvoice) {
        return res.status(409).json({
          error: "Invoice already exists",
          invoiceId: existingInvoice.id,
        });
      }

      // -----------------------------
      // CALCULATE TOTAL
      // -----------------------------
      const subtotal = order.items.reduce(
        (sum, i) => sum + Number(i.price) * i.qty,
        0
      );

      // -----------------------------
      // TRANSACTION
      // -----------------------------
      const invoice = await prisma.$transaction(async (tx) => {
        // 1️ Update customer GST (if provided)
        if (customerGST && customerGST !== order.customer?.gstNumber) {
          await tx.customer.update({
            where: { id: order.customerId },
            data: { gstNumber: customerGST },
          });
        }

        // 2️ Create invoice
        const inv = await tx.invoice.create({
          data: {
            invoiceNo,
            orderId: order.id,
            branchId: order.branchId,
            createdBy: BigInt(auth.id),
            discountAmount,
            discountType,
            discountValue,
          },
        });

        // 3️ Create payment
        await tx.payment.create({
          data: {
            orderId: order.id,
            branchId: order.branchId,
            userId: BigInt(auth.id),
            amount: subtotal,
            paymentMethod,
            status: paymentStatus,
          },
        });

        // 4️ Update order
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: "delivered",
            deliveryTime: new Date(),
            paymentStatus,
          },
        });

        return inv;
      });

      return res.status(201).json({
        invoiceId: invoice.id,
        invoiceNo: invoice.invoiceNo,
      });
    } catch (err) {
      console.error("createInvoice error:", err);
      return res.status(500).json({ error: "Failed to create invoice" });
    }
  };


/**
 * -------------------------------------------------------
 * GET INVOICE (View / Print / Reprint)
 * -------------------------------------------------------
 * GET /admin/invoices/:invoiceId
 */
  export const getInvoiceById = async (req: Request, res: Response) => {
    try {
      const { invoiceId } = req.params;

      if (!invoiceId) {
        return res.status(400).json({ error: "invoiceId is required" });
      }

      const invoice = await prisma.invoice.findUnique({
        where: { id: BigInt(invoiceId) }, 
        include: {
          order: {
            include: {
              customer: true,
              items: {
                include: {
                  itemService: {
                    include: {
                      item: true,
                      serviceMaster: true,
                    },
                  },
                },
              },
              payments: true,
            },
          },
        },
      });

      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      return res.json(invoice);
    } catch (error) {
      console.error("getInvoiceById error:", error);
      return res.status(500).json({ error: "Failed to fetch invoice" });
    }
  };
