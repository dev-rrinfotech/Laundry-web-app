import { Router } from "express";
import { upload } from "../middlewares/upload";
import { uploadFile } from "../controllers/uploadController";
import { verifyToken, verifyRole, verifyActiveSubscription } from "../middlewares/authMiddleware";

const router = Router();
router.use(verifyToken, verifyRole(["admin", "superadmin", "staff"]),verifyActiveSubscription());

router.post("/", upload.single("file"), uploadFile);

export default router;
