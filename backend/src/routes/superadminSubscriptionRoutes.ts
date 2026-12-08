import { Router } from "express";
import {
  getSubscriptionPlans,
  createSubscriptionPlan,
  updateSubscriptionPlan,
  toggleSubscriptionPlan,
  deactivateBranchSubscription,
  activateBranchSubscription,
} from "../controllers/subscriptionController";
import {runAutoExpireSubscriptions} from"../controllers/subscriptionExpiryController";
import { verifyToken, verifyRole } from "../middlewares/authMiddleware";

const router = Router();

router.use(verifyToken, verifyRole(["superadmin"]));

router.get("/subscription-plans", getSubscriptionPlans);
router.post("/subscription-plans", createSubscriptionPlan);
router.put("/subscription-plans/:id", updateSubscriptionPlan);
router.patch("/subscription-plans/:id/toggle", toggleSubscriptionPlan);
router.patch(
  "/branches/:branchId/deactivate",
  deactivateBranchSubscription
);
router.patch(
  "/branches/:branchId/activate",
  activateBranchSubscription
);
router.post(
  "/auto-expire",
  runAutoExpireSubscriptions
);



export default router;
