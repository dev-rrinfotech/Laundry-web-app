import { Router } from "express";
import {
  getStores,
  createStore,
  updateStore,
  toggleStoreStatus,
  getStoreDetails,
  getStoreBranches,
  getNextBranchCode
} from "../controllers/storeController";


const router = Router();


/* ================= STORES LIST ================= */
router.get("/", getStores);
router.post("/", createStore);
router.put("/:storeId", updateStore);
router.patch("/:storeId/status", toggleStoreStatus);
router.get("/:storeId/branches/next-code", getNextBranchCode);

/* ================= STORE DETAILS ================= */
router.get("/:storeId", getStoreDetails);
router.get("/:storeId/branches", getStoreBranches);

export default router;
