import { Router } from "express";
import {
  businessOverview,

  // Orders
  peakHours,

  // Revenue

  revenueByService,

  // Payments
  paymentSplit,

  // Customers
  customerAnalytics,
  customerRetention,

  cancellationReasons,
  cancellationsTrend,

  // Staff
  staffPerformance,

  // Complaints
  complaintAnalytics,

  // Admin / Head office
  branchComparison,
} from "../controllers/analyticsController";

import {
  verifyToken,
  verifyRole,
  verifyActiveSubscription,
} from "../middlewares/authMiddleware";

const router = Router();

/* -------------------------------------------------------------------------- */
/*  GLOBAL SECURITY (APPLIED TO ALL ANALYTICS ROUTES)                        */
/* -------------------------------------------------------------------------- */
router.use(verifyToken);
router.use(verifyRole(["admin", "superadmin"]));
router.use(verifyActiveSubscription());

/* -------------------------------------------------------------------------- */
/*  BUSINESS OVERVIEW                                                        */
/* -------------------------------------------------------------------------- */
router.get("/overview", businessOverview);

/* -------------------------------------------------------------------------- */
/*  ORDER ANALYTICS                                                          */
/* -------------------------------------------------------------------------- */

router.get("/orders/peak-hours", peakHours);

/* -------------------------------------------------------------------------- */
/*  REVENUE ANALYTICS                                                        */
/* -------------------------------------------------------------------------- */

router.get("/revenue/service", revenueByService);

/* -------------------------------------------------------------------------- */
/*  PAYMENT ANALYTICS                                                        */
/* -------------------------------------------------------------------------- */
router.get("/payments/split", paymentSplit);

/* -------------------------------------------------------------------------- */
/* CUSTOMER ANALYTICS                                                       */
/* -------------------------------------------------------------------------- */
router.get("/customers", customerAnalytics);
router.get("/customers/retention", customerRetention);


/* -------------------------------------------------------------------------- */
/* CANCELLATION ANALYTICS                                                     */
/* -------------------------------------------------------------------------- */
router.get("/cancellations-trend", cancellationsTrend);
router.get("/cancellation-reasons", cancellationReasons);



/* -------------------------------------------------------------------------- */
/*  STAFF ANALYTICS                                                         */
/* -------------------------------------------------------------------------- */
router.get("/staff/performance", staffPerformance);

/* -------------------------------------------------------------------------- */
/*  COMPLAINT ANALYTICS                                                       */
/* -------------------------------------------------------------------------- */
router.get("/complaints/status", complaintAnalytics);

/* -------------------------------------------------------------------------- */
/*  ADMIN / HEAD OFFICE ONLY                                                  */
/* -------------------------------------------------------------------------- */
router.get("/branches/compare", branchComparison);

export default router;
