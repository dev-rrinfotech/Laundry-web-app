import { Router } from "express";
import { verifyToken, verifyBranchAccess, verifyActiveSubscription } from "../middlewares/authMiddleware";
import {
  getBranchStaff,
  //createStaff,
  updateStaff,
  deleteStaff,
  changePassword,
  exportBranchUsers,
} from "../controllers/staffManagementController";

const router = Router();


router.get("/:branchId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), getBranchStaff);
//router.post("/:branchId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), createStaff);
router.put("/:branchId/:userId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), updateStaff);
router.delete("/:branchId/:userId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), deleteStaff);
router.put("/user/:userId/change-password", verifyToken, verifyActiveSubscription(), changePassword);
router.get("/:branchId/export-users",verifyToken,verifyBranchAccess(), verifyActiveSubscription(), exportBranchUsers);
export default router;
