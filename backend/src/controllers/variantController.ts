import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware"; // ensure correct path

/* ============================================================
    GET LIST OF VARIANTS FOR BRANCH
   ============================================================ */
export const getVariants = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);

    const list = await prisma.variantMaster.findMany({
      where: { branchId },
      orderBy: { name: "asc" },
    });

    return res.json(list);
  } catch (err) {
    console.error("getVariants error:", err);
    return res.status(500).json({ error: "Failed to fetch variants" });
  }
};

/* ============================================================
    CREATE VARIANT
   ============================================================ */
export const createVariant = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const { name } = req.body;

    const cleanName = name.trim().toLowerCase();

    // Duplicate validation across branch
    const existing = await prisma.variantMaster.findFirst({
      where: { branchId, name: cleanName },
    });

    if (existing) {
      return res
        .status(400)
        .json({ error: "Variant name already exists in this branch" });
    }

    const created = await prisma.variantMaster.create({
      data: {
        branchId,
        name: cleanName,
      },
    });

    return res.json(created);
  } catch (err) {
    console.error("createVariant error:", err);
    return res.status(500).json({ error: "Failed to create variant" });
  }
};

/* ============================================================
    UPDATE VARIANT
   ============================================================ */
export const updateVariant = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const id = Number(req.params.id);
    const { name } = req.body;

    const cleanName = name.trim().toLowerCase();

    // Check duplicate except current id
    const exists = await prisma.variantMaster.findFirst({
      where: { branchId, name: cleanName, id: { not: id } },
    });

    if (exists) {
      return res
        .status(400)
        .json({ error: "Variant name already exists in this branch" });
    }

    const updated = await prisma.variantMaster.update({
      where: { id },
      data: {
        name: cleanName,
      },
    });

    return res.json(updated);
  } catch (err) {
    console.error("updateVariant error:", err);
    return res.status(500).json({ error: "Failed to update variant" });
  }
};

/* ============================================================
    DELETE VARIANT
   ============================================================ */
export const deleteVariant = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    await prisma.variantMaster.delete({
      where: { id },
    });

    return res.json({ message: "Variant deleted successfully" });
  } catch (err) {
    console.error("deleteVariant error:", err);
    return res.status(500).json({ error: "Failed to delete variant" });
  }
};
