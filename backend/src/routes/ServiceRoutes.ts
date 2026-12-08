import { Router } from "express";
import {
  getItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  createItemService,
  updateItemService,
  deleteItemService,
} from "../controllers/serviceManagementController";
import {verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";



const router = Router();
router.use(verifyToken, verifyRole(["admin", "superadmin", "staff"]),verifyActiveSubscription());

// ITEMS
router.get("/branch/:branchId/items", getItems);
router.get("/items/:id", getItemById);
router.post("/items", createItem);
router.put("/items/:id", updateItem);
router.delete("/items/:id", deleteItem);

// ITEM SERVICES
router.post("/item-services", createItemService);
router.put("/item-services/:id", updateItemService);
router.delete("/item-services/:id", deleteItemService);

export default router;
