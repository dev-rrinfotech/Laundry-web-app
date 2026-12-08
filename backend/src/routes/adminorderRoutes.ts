import { Router } from "express";
import * as ctrl from "../controllers/adminOrderController";
import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();



// All admin endpoints protected by verifyToken; for branch scope use additional middleware
router.get("/", verifyToken, verifyRole(["admin","superadmin","staff"]), verifyActiveSubscription(), ctrl.listOrders);
router.get("/:id/assignable-users", verifyToken, verifyRole(["admin","superadmin","staff"]), verifyActiveSubscription(),ctrl. getAssignableUsers);
router.get("/:id", verifyToken, verifyRole(["admin","superadmin","staff"]), ctrl.getOrder);
router.patch("/:id/cancel", verifyToken, verifyRole(["admin","superadmin"]), verifyActiveSubscription(), ctrl.cancelOrder);
router.get("/:id/complaints", verifyToken, verifyRole(["admin","staff","superadmin"]), verifyActiveSubscription(), ctrl.getComplaintsByOrderId);
router.patch("/:id/assign", verifyToken, verifyRole(["admin","superadmin"]), verifyActiveSubscription(), ctrl.assignOrder);
router.get("/export/:branchId", verifyToken, verifyRole(["admin","staff","superadmin"]),verifyActiveSubscription(), ctrl.exportOrders);
router.patch("/:id/status", verifyToken, verifyRole(["admin","staff","superadmin"]),verifyActiveSubscription(), ctrl. updateOrderStatus);



export default router;
