import { Router } from "express";
import {
  getActivePlans,
  getBranchSubscription,
  subscribeBranchToPlan,
} from "../controllers/subscriptionController";
import {
  verifyToken,
  verifyRole,
  verifyBranchAccess,
} from "../middlewares/authMiddleware";

const router = Router();

router.use(verifyToken);

router.get("/subscription-plans", getActivePlans);

router.get(
  "/branches/:branchId/subscription",
  verifyRole(["admin", "superadmin"]),
  verifyBranchAccess(),
  getBranchSubscription
);

router.post(
  "/branches/:branchId/subscribe",
  verifyRole(["admin", "superadmin"]),
  verifyBranchAccess(),
  subscribeBranchToPlan
);

export default router;
