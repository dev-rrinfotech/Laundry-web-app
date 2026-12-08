import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";
import { generateBranchId } from "../utils/idGen";

import { createInternalUser } from "../utils/userCreation";


/**
 * ======================================================
 *  CREATE BRANCH + DEFAULT ADMIN
 * ======================================================
 * POST /stores/:storeId/branches
 */
export const createBranch = async (req: Request, res: Response) => {
  try {
    const storeId = Number(
      req.params.storeId ??
      req.params.id ??
      req.params.branchId
    );

    if (!storeId || isNaN(storeId)) {
      return res.status(400).json({ error: "Invalid storeId" });
    }

    const {
      name,
      phone,
      secondaryPhone,
      email,
      address,
      gstNumber,
      latitude,
      longitude,
      openingTime,
      closingTime,
      timezone,
      type,
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Branch name is required" });
    }

    //  Validate store
    const store = await prisma.store.findUnique({
      where: { id: BigInt(storeId) },
    });

    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    //  Generate branch code
    const branchCount = await prisma.branch.count({
      where: { storeId: BigInt(storeId) },
    });

    const serial = branchCount + 1;
    const branchCode = generateBranchId(serial, storeId);

    // ========================
    //  TRANSACTION
    // ========================
    const result = await prisma.$transaction(async (tx) => {
      // 1️ Create branch
      const branch = await tx.branch.create({
        data: {
          storeId: BigInt(storeId),
          name,
          code: branchCode,
          phone: phone ?? null,
          secondaryPhone: secondaryPhone ?? null,
          email: email ?? null,
          address: address ?? null,
          gstNumber: gstNumber ?? null,
          latitude: latitude ?? null,
          longitude: longitude ?? null,
          openingTime: openingTime ?? null,
          closingTime: closingTime ?? null,
          timezone: timezone ?? null,
          type: type || "BRANCH",
          isActive: true,
        },
      });

      await createInternalUser(
        {
          user: {
            name: `${branch.name} Admin`,
            username: branch.code!,
            password: branch.code!,
            role: "admin",
            branchId: Number(branch.id),
          },
        },
        tx   
      );


      return branch;
    });

    return res.status(201).json({
      message: "Branch and default admin created successfully",
      branch: {
        id: result.id.toString(),
        name: result.name,
        code: result.code,
        storeId,
      },
      defaultAdmin: {
        username: branchCode,
        password: branchCode, 
      },
    });
  } catch (error: any) {
    console.error("CREATE BRANCH ERROR:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        error: "Branch code or phone already exists",
      });
    }

    return res.status(500).json({
      error: error.message || "Failed to create branch",
    });
  }
};

/* ===========================
   UPDATE BRANCH
   PUT /superadmin/branches/:branchId
=========================== */
export const updateBranch = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const {
      name,
      phone,
      secondaryPhone,
      email,
      logo,
      address,
      gstNumber,
      latitude,
      longitude,
      openingTime,
      closingTime,
      timezone,
    } = req.body;

    if (Number.isNaN(branchId)) {
      return res.status(400).json({ error: "Invalid branch id" });
    }

    const branch = await prisma.branch.update({
      where: { id: BigInt(branchId) },
      data: {
        name,
        phone: phone || null,
        secondaryPhone: secondaryPhone || null,
        email: email || null,
        logo: logo || null,
        address: address || null,
        gstNumber: gstNumber || null,
        latitude: latitude || null,
        longitude: longitude || null,
        openingTime: openingTime || null,
        closingTime: closingTime || null,
        timezone: timezone || null,
      },
    });

    res.json({
      ...branch,
      id: Number(branch.id),
    });
  } catch (error: any) {
    console.error("updateBranch error:", error);

    if (error.code === "P2025") {
      return res.status(404).json({ error: "Branch not found" });
    }

    res.status(500).json({ error: "Failed to update branch" });
  }
};

/* ===========================
   GET SINGLE BRANCH DETAILS
   GET /superadmin/branches/:branchId
=========================== */
export const getBranchDetails = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);

    if (Number.isNaN(branchId)) {
      return res.status(400).json({ error: "Invalid branch id" });
    }

    const branch = await prisma.branch.findUnique({
      where: { id: BigInt(branchId) },
      select: {
        id: true,
        storeId: true,
        name: true,
        logo: true,
        code: true,
        phone: true,
        secondaryPhone: true,
        email: true,
        address: true,
        gstNumber: true,
        latitude: true,
        longitude: true,
        openingTime: true,
        closingTime: true,
        timezone: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!branch) {
      return res.status(404).json({ error: "Branch not found" });
    }

    res.json({
      ...branch,
      id: Number(branch.id),
      storeId: Number(branch.storeId),
    });
  } catch (error) {
    console.error("getBranchDetails error:", error);
    res.status(500).json({ error: "Failed to fetch branch details" });
  }
};

/* ===========================
   SOFT DELETE / TOGGLE STATUS
   PATCH /superadmin/branches/:branchId/status
=========================== */
export const toggleBranchStatus = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const { isActive } = req.body;

    if (Number.isNaN(branchId)) {
      return res.status(400).json({ error: "Invalid branch id" });
    }

    const branch = await prisma.branch.update({
      where: { id: BigInt(branchId) },
      data: { isActive },
    });

    res.json({
      ...branch,
      id: Number(branch.id),
    });
  } catch (error) {
    console.error("toggleBranchStatus error:", error);
    res.status(500).json({ error: "Failed to update branch status" });
  }
};

export const getBranchStats = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    if (Number.isNaN(branchId)) {
      return res.status(400).json({ error: "Invalid branch id" });
    }

    // Branch settings (for tax)
    const settings = await prisma.branchSettings.findUnique({
      where: { branchId: BigInt(branchId) },
    });

    const cgstPercent = settings?.cgstPercent || 0;
    const sgstPercent = settings?.sgstPercent || 0;

    // Orders aggregation
    const orderStats = await prisma.order.aggregate({
      where: {
        branchId: BigInt(branchId),
        paymentStatus: "SUCCESS",
      },
      _count: { id: true },
      _sum: { total: true },
    });

    // Users count (internal users only)
    const usersCount = await prisma.user.count({
      where: {
        branchId: BigInt(branchId),
        isActive: true,
      },
    });

    const revenue = Number(orderStats._sum.total || 0);
    const cgst = (revenue * cgstPercent) / 100;
    const sgst = (revenue * sgstPercent) / 100;

    res.json({
      orders: orderStats._count.id,
      revenue,
      cgst,
      sgst,
      users: usersCount,
    });
  } catch (error) {
    console.error("getBranchStats error:", error);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
};





