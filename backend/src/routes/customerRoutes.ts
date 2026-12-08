import express from "express";
import {
  getCustomers,
  createCustomer,
  updateCustomer,
} from "../controllers/customerController";
import { verifyToken, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = express.Router();


router.get("/", verifyToken, getCustomers);
router.post("/", verifyToken, createCustomer);
router.put("/:id", verifyToken, updateCustomer);

export default router;
