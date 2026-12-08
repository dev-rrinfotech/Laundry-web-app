
import { Router } from "express";
import {
  getNextInvoice,
  createInvoice,
  getInvoiceById,
} from "../controllers/BillingController";

import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";


const router = Router();


/**
 * ---------------------------------------
 * INVOICE ROUTES
 * ---------------------------------------
 */

// Get next invoice number (open invoice page)
router.get(
  "/invoices/next/:orderId",
  verifyToken,
  verifyRole(["admin", "staff"]),
  verifyActiveSubscription(),
  getNextInvoice
);

// Create invoice (Make Invoice)
router.post(
  "/invoices",
  verifyToken,
  verifyRole(["admin", "staff"]),
  verifyActiveSubscription(),
  createInvoice
);

// Get invoice by ID (view / print / reprint)
router.get(
  "/invoices/:invoiceId",
  verifyToken,
  verifyRole(["admin", "staff"]),
  verifyActiveSubscription(),
  getInvoiceById
);

export default router;
