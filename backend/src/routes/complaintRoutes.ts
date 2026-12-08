import express from "express";
import { createComplaint, getComplaints, updateComplaintStatus } from "../controllers/complaintController";
import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = express.Router();



router.post("/create",verifyToken,verifyRole(["admin", "superadmin", "staff"]), verifyActiveSubscription(), createComplaint);
router.get("/", verifyToken,verifyRole(["admin", "superadmin", "staff"]), verifyActiveSubscription(),  getComplaints);
router.patch("/:id/status",verifyToken,verifyRole(["admin", "superadmin", "staff"]), verifyActiveSubscription(), updateComplaintStatus);


export default router;
