import { Router } from "express";
import {
  // ---------------- JSON REPORTS ----------------
  salesReport,
  paymentReport,
  taxReport,
  orderReport,
  customerReport,
  orderCancellationReport,
  creditPaymentReport,
  totalOrderReport,
  customerPurchaseReport,
} from "../controllers/reportController";

import {
  // ---------------- EXCEL EXPORTS ----------------
  exportSalesExcel,
  exportTaxExcel,
  exportPaymentExcel,
  exportOrderCancellationExcel,
  exportCreditPaymentExcel,
  exportTotalOrderExcel,
  exportCustomerPurchaseExcel,
} from "../controllers/reportExportController";

import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();

/* -------------------------------------------------------------------------- */
/*  AUTH & ROLE GUARD                                                        */
/* -------------------------------------------------------------------------- */
router.use(verifyToken);
router.use(verifyRole(["admin", "superadmin"]));
router.use(verifyActiveSubscription());

/* -------------------------------------------------------------------------- */
/*  REPORT VIEW (JSON)                                                       */
/* -------------------------------------------------------------------------- */
router.get("/sales", salesReport);
router.get("/payments", paymentReport);
router.get("/tax", taxReport);
router.get("/orders", orderReport);
router.get("/customers", customerReport);

// NEW REPORTS
router.get("/cancellations", orderCancellationReport);
router.get("/credit-payments", creditPaymentReport);
router.get("/orders-all", totalOrderReport);
router.get("/customers-purchased", customerPurchaseReport);

/* -------------------------------------------------------------------------- */
/*  REPORT EXPORT (EXCEL)                                                    */
/* -------------------------------------------------------------------------- */
router.get("/sales/export", exportSalesExcel);
router.get("/payments/export", exportPaymentExcel);
router.get("/tax/export", exportTaxExcel);

// NEW EXPORTS
router.get("/cancellations/export", exportOrderCancellationExcel);
router.get("/credit-payments/export", exportCreditPaymentExcel);
router.get("/orders-all/export", exportTotalOrderExcel);
router.get("/customers-purchased/export", exportCustomerPurchaseExcel);

export default router;
