import express from "express";
import {
  getNextOrderId,
  getItems,
  getItemServices,
  getBranchInfo,
  createOrder
} from "../controllers/orderCreationController";

import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = express.Router();

router.use(verifyToken, verifyRole(["admin", "superadmin", "staff"]),verifyActiveSubscription());

router.get("/next-id", getNextOrderId);
router.get("/items", getItems);
router.get("/itemservices", getItemServices);
router.get("/branch/:branchId", getBranchInfo);
router.post("/", createOrder);

export default router;
