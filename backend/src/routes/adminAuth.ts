// src/routes/auth.ts
import express from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { verifyToken, verifyRole, generateToken } from "../middlewares/authMiddleware";
import { generateEmployeeId } from "../utils/idGen";
import crypto from "crypto";

dotenv.config();

const router = express.Router();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error("JWT_SECRET is not defined in .env");


// ======================================================
//  LOGIN  (admin / staff / driver)
// ======================================================



router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "Username and password are required" });
    }

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        branch: {
          include: { store: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!["superadmin", "admin", "staff", "driver"].includes(user.role)) {
      return res.status(403).json({ error: "Access denied" });
    }

    /* ------------------------------------
        STORE / BRANCH ACTIVE CHECK
    ------------------------------------ */

    //  Superadmin bypass
    if (user.role !== "superadmin") {
      // Store inactive
      if (user.branch?.store?.isActive === false) {
        return res.status(403).json({
          code: "STORE_INACTIVE",
          error: "Store is inactive. Please contact administrator.",
        });
      }

      // Branch inactive
      if (user.branch?.isActive === false) {
        return res.status(403).json({
          code: "BRANCH_INACTIVE",
          error: "Branch is inactive. Please contact administrator.",
        });
      }
    }

    /* ------------------------------------
        PASSWORD CHECK
    ------------------------------------ */
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid password" });
    }

    /* ------------------------------------
        SINGLE SESSION ENFORCEMENT
    ------------------------------------ */
    const sessionId = crypto.randomUUID();

    await prisma.user.update({
      where: { id: user.id },
      data: { sessionId },
    });

    /* ------------------------------------
        JWT GENERATION
    ------------------------------------ */
    const token = generateToken({
      ...user,
      sessionId,
    });

    return res.json({
      message: "Login successful",
      user: {
        id: user.id.toString(),
        name: user.name,
        username: user.username,
        role: user.role,
        branchId: user.branchId,
        storeId: user.branch?.storeId,
      },
      token,
    });
  } catch (err: any) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({ error: err.message });
  }
});





// ======================================================
//  ADMIN CREATE USER (admin only)
// ======================================================
router.post("/signup", verifyToken, verifyRole(["admin"]), async (req, res) => {
  try {
    const { user, staffProfile } = req.body || {};
    const admin = (req as any).user;

    if (!user?.name || !user?.username || !user?.password || !user?.role) {
      return res.status(400).json({ error: "All user fields are required" });
    }

    const targetBranchId = user.branchId || admin.branchId;
    if (!targetBranchId)
      return res.status(400).json({ error: "Branch ID missing for new user" });

    const allowedRoles = ["admin", "staff", "driver"];
    if (!allowedRoles.includes(user.role))
      return res.status(400).json({ error: "Invalid role" });

    // Duplicate checks
    if (await prisma.user.findUnique({ where: { username: user.username } }))
      return res.status(400).json({ error: "Username already exists" });

    if (user.email && (await prisma.user.findUnique({ where: { email: user.email } })))
      return res.status(400).json({ error: "Email already exists" });

    if (user.phone && (await prisma.user.findUnique({ where: { phone: user.phone } })))
      return res.status(400).json({ error: "Phone already exists" });

    // Validate target branch & store access rules
    const targetBranch = await prisma.branch.findUnique({
      where: { id: Number(targetBranchId) },
      include: { store: true },
    });

    if (!targetBranch) return res.status(404).json({ error: "Branch not found" });

    if (admin.role === "admin" && admin.branch?.storeId !== targetBranch.storeId) {
      return res.status(403).json({
        error: "Admin cannot create users in another store",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(user.password, 10);

    // ============================================
    //  AUTO GENERATE EMPLOYEE ID (for staff only)
    // ============================================

    const internalRoles = ["staff", "admin", "driver"];  
      let finalEmployeeId: string | null = null;

    if (internalRoles.includes(user.role)) {

      const extractSerial = (id: string | undefined | null): number => {
        if (!id) return 0;
        return Number(id.slice(-2));   // last 2 digits
      };

      const [lastAdmin, lastStaff, lastDriver] = await Promise.all([
        prisma.adminProfile.findFirst({
          where: { user: { branchId: Number(targetBranchId) } },
          orderBy: { id: "desc" },
          select: { employeeId: true }
        }),

        prisma.staffProfile.findFirst({
          where: { user: { branchId: Number(targetBranchId) } },
          orderBy: { id: "desc" },
          select: { employeeId: true }
        }),

        prisma.driverProfile.findFirst({
          where: { user: { branchId: Number(targetBranchId) } },
          orderBy: { id: "desc" },
          select: { employeeId: true }
        }),
      ]);

      const allIds = [
        lastAdmin?.employeeId,
        lastStaff?.employeeId,
        lastDriver?.employeeId,
      ].filter(Boolean);

      const serials = allIds
        .map((id) => extractSerial(id))
        .filter((n) => !isNaN(n));

      const maxSerial = serials.length ? Math.max(...serials) : 0;
      const nextSerial = maxSerial + 1;

      finalEmployeeId = generateEmployeeId(
        Number(targetBranch.storeId),
        Number(targetBranch.id),
        nextSerial
      );
    }



    // ========================
    // Create user
    // ========================
    const newUser = await prisma.user.create({
      data: {
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        password: hashedPassword,
        role: user.role,
        branchId: Number(targetBranchId),
      },
      include: { branch: true },
    });

    // ========================
    // Create Profiles
    // ========================
    if (user.role === "staff") {
      await prisma.staffProfile.create({
        data: {
          userId: newUser.id,
          employeeId: finalEmployeeId,
          shift: staffProfile?.shift || null,
        },
      });
    }

    if (user.role === "driver") {
      await prisma.driverProfile.create({
        data: {
          userId: newUser.id,
          employeeId: finalEmployeeId,
          shift: staffProfile?.shift || null,
        },
      });
    }

    if (user.role === "admin") {
      await prisma.adminProfile.create({
        data: {
          userId: newUser.id,
          employeeId: finalEmployeeId,
        },
      });
    }


    return res.status(201).json({
      message: `User created successfully as ${user.role}`,
      user: {
        id: newUser.id.toString(),
        username: newUser.username,
        role: newUser.role,
        branchId: newUser.branchId,
        storeId: newUser.branch?.storeId,
      },
    });
  } catch (err: any) {
    console.error("CREATE USER ERROR:", err);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
});



router.get(
  "/next-employee-id/:branchId",
  verifyToken,
  verifyRole(["admin"]),
  async (req, res) => {
    try {
      const branchId = Number(req.params.branchId);

      const branch = await prisma.branch.findUnique({
        where: { id: branchId },
        include: { store: true },
      });

      if (!branch)
        return res.status(404).json({ error: "Branch not found" });

      // Fetch last employee IDs
      const [lastAdmin, lastStaff, lastDriver] = await Promise.all([
        prisma.adminProfile.findFirst({
          where: { user: { branchId } },
          orderBy: { id: "desc" },
          select: { employeeId: true },
        }),

        prisma.staffProfile.findFirst({
          where: { user: { branchId } },
          orderBy: { id: "desc" },
          select: { employeeId: true },
        }),

        prisma.driverProfile.findFirst({
          where: { user: { branchId } },
          orderBy: { id: "desc" },
          select: { employeeId: true },
        }),
      ]);

      const allIds = [
        lastAdmin?.employeeId,
        lastStaff?.employeeId,
        lastDriver?.employeeId,
      ].filter(Boolean);

      // Extract numeric serial from any employeeId format
      const extractSerial = (id: string | undefined | null): number => {
        if (!id) return 0;
        return Number(id.slice(-2));   // last 2 digits
      };


      let nextSerial = 1;

      if (allIds.length > 0) {
        const serials = allIds
          .map((id) => extractSerial(id))
          .filter((n) => !isNaN(n) && n >= 0);

        const maxSerial = serials.length ? Math.max(...serials) : 0;
        nextSerial = maxSerial + 1;
      }

      const nextId = generateEmployeeId(
        Number(branch.storeId!),
        Number(branch.id!),
        nextSerial
      );

      res.json({ nextId });

    } catch (err) {
      console.error("NEXT EMPLOYEE ID ERROR:", err);
      return res.status(500).json({ error: "Something went wrong" });
    }
  }
);

export default router;
