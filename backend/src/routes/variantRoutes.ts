import { Router } from "express";
import {
  getVariants,
  createVariant,
  updateVariant,
  deleteVariant,
} from "../controllers/variantController";

import { verifyToken, verifyBranchAccess, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();


// LIST all variants in branch
router.get("/:branchId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), getVariants);

// CREATE variant (branch-specific)
router.post("/:branchId", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), createVariant);

// UPDATE variant
router.put("/:branchId/:id", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), updateVariant);

// DELETE variant
router.delete("/:branchId/:id", verifyToken, verifyBranchAccess(), verifyActiveSubscription(), deleteVariant);

export default router;
