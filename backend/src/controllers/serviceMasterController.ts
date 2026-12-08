// src/controllers/serviceMasterController.ts
import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";

/**
 * Controller for ServiceMaster (works with the M:N relation `variants` <-> VariantMaster)
 *
 * Assumptions based on your schema:
 * - ServiceMaster.variants: VariantMaster[] (M:N)
 * - VariantMaster.serviceMasters: ServiceMaster[] (M:N)
 * - ItemService references serviceMasterId and optional variantId
 *
 * This controller:
 * - uses `variants: { connect: [...] }` on create
 * - uses `variants: { set: [...] }` on update (replace connections)
 * - includes the correct relation names (variants, itemServices, branch)
 */

// ----------------------------
// GET SERVICE MASTERS (list)
// GET  /service-master/:branchId
// ----------------------------
export const getServiceMasters = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    if (Number.isNaN(branchId)) {
      return res.status(400).json({ error: "Invalid branchId" });
    }

    const list = await prisma.serviceMaster.findMany({
      where: { branchId },
      orderBy: { originalSerial: "asc" },
      include: {
        branch: true,
        // include the M:N variants and useful nested data
        variants: {
          include: {
            branch: true,
            itemServices: true,
            serviceMasters: true, // reverse side of M:N (if you want)
          },
        },
        itemServices: true,
      },
    });

    return res.json(list);
  } catch (err) {
    console.error("getServiceMasters:", err);
    return res.status(500).json({ error: "Failed to fetch service masters" });
  }
};

// ----------------------------
// CREATE SERVICE MASTER
// POST  /service-master/:branchId
// body: { name, iconPath?, variantIds?: number[] }
// ----------------------------
export const createServiceMaster = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const { name, iconPath, variantIds } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "Name is required" });
    }

    const cleanName = name.trim().toLowerCase();

    // duplicate check inside same branch
    const exists = await prisma.serviceMaster.findFirst({
      where: { branchId, name: cleanName },
    });

    if (exists) {
      return res.status(400).json({ error: "Service name already exists" });
    }

    // compute next originalSerial (optional)
    const last = await prisma.serviceMaster.findFirst({
      where: { branchId },
      orderBy: { originalSerial: "desc" },
      select: { originalSerial: true },
    });
    const nextSerial = last?.originalSerial ? last.originalSerial + 1 : 1;

    // prepare data
    const data: any = {
      branchId,
      name: cleanName,
      iconPath: iconPath || null,
      originalSerial: nextSerial,
    };

    // if variantIds provided, connect them (M:N)
    if (Array.isArray(variantIds) && variantIds.length > 0) {
      data.variants = {
        connect: variantIds.map((id: number) => ({ id: Number(id) })),
      };
    }

    const created = await prisma.serviceMaster.create({
      data,
      include: {
        branch: true,
        variants: true,
        itemServices: true,
      },
    });

    return res.status(201).json(created);
  } catch (err) {
    console.error("createServiceMaster:", err);
    return res.status(500).json({ error: "Failed to create service master" });
  }
};

// ----------------------------
// UPDATE SERVICE MASTER
// PATCH /service-master/:branchId/:id
// body: { name, iconPath?, variantIds?: number[] }
// ----------------------------
export const updateServiceMaster = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const id = Number(req.params.id);
    const { name, iconPath, variantIds } = req.body;

    if (Number.isNaN(id) || Number.isNaN(branchId)) {
      return res.status(400).json({ error: "Invalid id or branchId" });
    }

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "Name is required" });
    }

    const cleanName = name.trim().toLowerCase();

    // duplicate name check (exclude current record)
    const duplicate = await prisma.serviceMaster.findFirst({
      where: {
        branchId,
        name: cleanName,
        id: { not: id },
      },
    });

    if (duplicate) {
      return res.status(400).json({ error: "Service name already exists" });
    }

    // build update payload
    const updateData: any = {
      name: cleanName,
      iconPath: iconPath || null,
    };

    // If variantIds provided, replace existing M:N links with new set.
    // Use set: [] to replace all connected variants.
    if (Array.isArray(variantIds)) {
      // Convert to connect format. If empty array, it will clear all relations.
      updateData.variants = {
        set: variantIds.map((v: number) => ({ id: Number(v) })),
      };
    }

    const updated = await prisma.serviceMaster.update({
      where: { id },
      data: updateData,
      include: {
        branch: true,
        variants: true,
        itemServices: true,
      },
    });

    return res.json(updated);
  } catch (err) {
    console.error("updateServiceMaster:", err);
    return res.status(500).json({ error: "Failed to update service master" });
  }
};

// ----------------------------
// DELETE SERVICE MASTER
// DELETE /service-master/:id
// ----------------------------
export const deleteServiceMaster = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    // To safely delete, remove M:N connections first (not strictly required,
    // Prisma will handle it, but being explicit avoids surprises)
    await prisma.serviceMaster.update({
      where: { id },
      data: {
        variants: { set: [] },
      },
    });

    await prisma.serviceMaster.delete({
      where: { id },
    });

    return res.json({ message: "Deleted" });
  } catch (err) {
    console.error("deleteServiceMaster:", err);
    return res.status(500).json({ error: "Failed to delete service master" });
  }
};
