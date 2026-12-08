import { Router } from "express";
import { settleOrderPayments } from "../controllers/paymentsController";
import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();


/* ==========================================
   Payments (Settlement Only)
========================================== */

/**
 * Settle payment for
 * - Single order
 * - Multiple orders
 */
router.post(
  "/settle",
  verifyToken,
  verifyRole(["admin", "staff"]),
  verifyActiveSubscription(),
  settleOrderPayments
);

export default router;
