import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";
import { generateStoreId, generateBranchId } from "../utils/idGen";

/* ===========================
   GET STORES (Paginated)
=========================== */
export const getStores = async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 10);
    const skip = (page - 1) * pageSize;

    const status = req.query.status as string | undefined;

    //  Build where condition dynamically
    const where: any = {};

    if (status === "active") where.isActive = true;
    if (status === "inactive") where.isActive = false;

    const [storesRaw, total, lastStore] = await Promise.all([
      prisma.store.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        select: {
          id: true,
          name: true,
          code: true,
          email: true,
          phone: true,
          address: true,
          gstNumber: true,
          isActive: true,
          createdAt: true,
        },
      }),

      prisma.store.count({ where }),

      prisma.store.findFirst({
        orderBy: { id: "desc" },
        select: { id: true },
      }),
    ]);

    //  Convert BigInt → number
    const stores = storesRaw.map((s) => ({
      ...s,
      id: Number(s.id),
    }));

    const nextSerial = lastStore ? Number(lastStore.id) + 1 : 1;
    const nextStoreCode = generateStoreId(nextSerial);

    res.json({
      data: stores,
      total,
      nextStoreCode,
    });
  } catch (error) {
    console.error("getStores error:", error);
    res.status(500).json({ error: "Failed to fetch stores" });
  }
};




export const createStore = async (req: Request, res: Response) => {
  try {
    const { name, email, phone, address, gstNumber } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Store name is required" });
    }

    //  Get next store code
    const lastStore = await prisma.store.findFirst({
      orderBy: { id: "desc" },
      select: { id: true },
    });

    const nextSerial = lastStore ? Number(lastStore.id) + 1 : 1;
    const storeCode = generateStoreId(nextSerial);

    const store = await prisma.store.create({
      data: {
        name,
        code: storeCode,         
        email: email || null,    
        phone: phone || null,     
        address: address || null,
        gstNumber: gstNumber || null,
        isActive: true,
      },
    });

    res.status(201).json(store);
  } catch (error: any) {
    console.error("createStore error:", error);

    if (error.code === "P2002") {
      return res
        .status(409)
        .json({ error: "Store email / phone / code already exists" });
    }

    res.status(500).json({ error: "Failed to create store" });
  }
};


export const updateStore = async (req: Request, res: Response) => {
  try {
    const storeId = Number(req.params.storeId); 

    if (!storeId || Number.isNaN(storeId)) {
      return res.status(400).json({ error: "Invalid store id" });
    }

    const { name, email, phone, address, gstNumber, logo } = req.body;

    //  Only update provided fields
    const updateData = Object.fromEntries(
      Object.entries({
        name,
        email,
        phone,
        address,
        gstNumber,
        logo,
      }).filter(([_, value]) => value !== undefined)
    );

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    const store = await prisma.store.update({
      where: { id: BigInt(storeId) },
      data: updateData,
    });

    return res.json({
      ...store,
      id: Number(store.id),
    });
  } catch (error: any) {
    console.error("UPDATE STORE ERROR:", error);

    if (error.code === "P2025") {
      return res.status(404).json({ error: "Store not found" });
    }

    return res.status(500).json({
      error: error.message || "Failed to update store",
    });
  }
};




export const toggleStoreStatus = async (req: Request, res: Response) => {
  try {
    const storeId = Number(req.params.storeId);
    const { isActive } = req.body;

    if (Number.isNaN(storeId) || typeof isActive !== "boolean") {
      return res.status(400).json({ error: "Invalid store id or status" });
    }

    const [store] = await prisma.$transaction([
      // 1️ Update store
      prisma.store.update({
        where: { id: BigInt(storeId) },
        data: { isActive },
      }),

      // 2️ Cascade update branches
      prisma.branch.updateMany({
        where: { storeId: BigInt(storeId) },
        data: { isActive },
      }),
    ]);

    res.json({
      ...store,
      id: Number(store.id),
    });
  } catch (error: any) {
    console.error("toggleStoreStatus error:", error);

    if (error.code === "P2025") {
      return res.status(404).json({ error: "Store not found" });
    }

    res.status(500).json({ error: "Failed to update store status" });
  }
};




export const getStoreDetails = async (req: Request, res: Response) => {
  try {
    const storeId = Number(req.params.storeId);

    const store = await prisma.store.findUnique({
      where: { id: BigInt(storeId) },
      select: {
        id: true,
        name: true,
        code: true,
        email: true,
        phone: true,
        address: true,
        gstNumber: true,
        logo: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    const branchCount = await prisma.branch.count({
      where: {
        storeId: BigInt(storeId),
        isActive: true,
      },
    });

    res.json({
      store: {
        ...store,
        id: Number(store.id), // BigInt → number
      },
      branchCount,
    });
  } catch (error) {
    console.error("getStoreDetails error:", error);
    res.status(500).json({ error: "Failed to fetch store details" });
  }
};


export const getStoreBranches = async (req: Request, res: Response) => {
  try {
    const storeId = Number(req.params.storeId);
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 10);
    const search = (req.query.search as string) || "";

    const skip = (page - 1) * pageSize;

    const where: any = {
      storeId: BigInt(storeId),
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { code: { contains: search, mode: "insensitive" } },
      ];
    }

    const [branchesRaw, total] = await Promise.all([
      prisma.branch.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        select: {
          id: true,
          name: true,
          code: true,
          phone: true,
          address: true,
          isActive: true,
        },
      }),

      prisma.branch.count({ where }),
    ]);

    const branches = branchesRaw.map((b) => ({
      ...b,
      id: Number(b.id),
    }));

    res.json({
      data: branches,
      total,
    });
  } catch (error) {
    console.error("getStoreBranches error:", error);
    res.status(500).json({ error: "Failed to fetch branches" });
  }
};


/* ===========================
   GET NEXT BRANCH CODE
=========================== */
export const getNextBranchCode = async (req: Request, res: Response) => {
  try {
    const storeId = Number(req.params.storeId);

    if (Number.isNaN(storeId)) {
      return res.status(400).json({ error: "Invalid store id" });
    }

    //  Count branches within this store
    const branchCount = await prisma.branch.count({
      where: { storeId: BigInt(storeId) },
    });

    // Next serial = existing count + 1
    const serial = branchCount + 1;

    const nextBranchCode = generateBranchId(storeId, serial);

    res.json({ nextBranchCode });
  } catch (error) {
    console.error("getNextBranchCode error:", error);
    res.status(500).json({ error: "Failed to get branch code" });
  }
};
