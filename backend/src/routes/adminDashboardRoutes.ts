import express from "express";
import {
  dashboardSummary,
  orderStatusStats,
  complaintStatusStats,
  orderTrend,
  recentOrders,
  paymentMethodStats,
  revenueTrend
} from "../controllers/adminDashboardController";

import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = express.Router();

router.use(verifyToken, verifyRole(["admin","staff", "superadmin"]), verifyActiveSubscription());

router.get("/summary", dashboardSummary);
router.get("/orders-status", orderStatusStats);
router.get("/complaints-status", complaintStatusStats);
router.get("/orders-trend", orderTrend);
router.get("/recent-orders", recentOrders);
router.get("/payments-method", paymentMethodStats);
router.get("/revenue-trend", verifyToken, revenueTrend);


export default router;
