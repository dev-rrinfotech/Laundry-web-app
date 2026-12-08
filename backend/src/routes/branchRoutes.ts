import { Router } from "express";
import prisma from "../prisma";
import {
  createBranch,
  updateBranch,
  getBranchDetails,
  toggleBranchStatus,
  getBranchStats,
} from "../controllers/branchController";
import { verifyToken, verifyRole } from "../middlewares/authMiddleware";

const router = Router();

router.use(verifyToken, verifyRole(["superadmin"]));

/* --------------------------------------------------
   STATIC ROUTES (MUST COME FIRST)
-------------------------------------------------- */

//  All branches
router.get("/", async (_req, res) => {
  const branches = await prisma.branch.findMany({
    select: {
      id: true,
      name: true,
      store: { select: { name: true } },
    },
    orderBy: { name: "asc" },
  });

  res.json(branches);
});

//  Branches with subscriptions (FIXED)
router.get("/subscriptions", async (_req, res) => {
  const data = await prisma.branch.findMany({
    select: {
      id: true,
      name: true,
      store: { select: { name: true } },
      subscription: {
        include: { plan: true },
      },
    },
    orderBy: { name: "asc" },
  });

  res.json(data);
});


/* --------------------------------------------------
   DYNAMIC ROUTES (MUST COME LAST)
-------------------------------------------------- */

router.post("/:storeId/branches", createBranch);
router.get("/:branchId", getBranchDetails);
router.put("/:branchId", updateBranch);
router.patch("/:branchId/status", toggleBranchStatus);
router.get("/:branchId/stats",getBranchStats);


export default router;
