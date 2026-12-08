import { Router } from "express";
import {
  getGeneralSettings,
  updateGeneralSettings,
  getStoreSettings,
  updateStoreSettings
} from "../controllers/settingsController";
import { verifyToken, verifyRole, verifyBranchAccess, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();


// GENERAL SETTINGS
router.get("/:branchId/general", verifyToken, verifyBranchAccess(), getGeneralSettings);
router.put("/:branchId/general", verifyToken, verifyBranchAccess(), updateGeneralSettings);

// STORE SETTINGS
router.get("/:branchId/store", verifyToken, verifyBranchAccess(), getStoreSettings);
router.put("/:branchId/store", verifyToken, verifyBranchAccess(), updateStoreSettings);

export default router;
