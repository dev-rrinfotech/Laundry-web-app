import { Router } from "express";
import {
  getServiceMasters,
  createServiceMaster,
  updateServiceMaster,
  deleteServiceMaster,
} from "../controllers/serviceMasterController";
import { verifyToken, verifyBranchAccess, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();


// GET list for branch
router.get("/:branchId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), getServiceMasters);

// CREATE (branchId in URL)
router.post("/:branchId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), createServiceMaster);

// UPDATE (branchId in URL)
router.put("/:branchId/:id", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), updateServiceMaster);

// DELETE
router.delete("/:branchId/:id", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), deleteServiceMaster);

export default router;
