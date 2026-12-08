import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";
import { generateItemId, generateServiceId } from "../utils/idGen";

/* =========================================================
   GET ITEMS WITH SERVICES (UPDATED FOR ORDER CREATE)
========================================================= */
  export const getItems = async (req: Request, res: Response) => {
    try {
      const branchId = Number(req.params.branchId);

      const items = await prisma.item.findMany({
        where: { branchId },
        include: {
          itemServices: {
            include: {
              serviceMaster: true,
              variant: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      // Transform to final frontend-friendly structure
      res.json(
        items.map((it) => ({
          ...it,
          services: it.itemServices.map((s) => ({
            id: s.id,
            serviceId: s.serviceId,
            serviceName: s.serviceMaster.name,
            variantName: s.variant?.name ?? null,
            name: s.name, 
            price: s.basePrice,
            basePrice: s.basePrice,
            itemId: s.itemId,
            serviceMasterId: s.serviceMasterId,
            variantId: s.variantId ?? null,
          })),
        }))
      );

    } catch (err) {
      console.error("getItems error:", err);
      res.status(500).json({ error: "Failed to fetch items" });
    }
  };


/* =========================================================
   GET SINGLE ITEM
========================================================= */
export const getItemById = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const item = await prisma.item.findUnique({
      where: { id },
      include: { itemServices: true },
    });

    if (!item) return res.status(404).json({ error: "Item not found" });

    res.json({
      ...item,
      services: item.itemServices.map((s) => ({
      ...s,
      price: s.basePrice,
      name: s.name,          
      variantId: s.variantId ?? null,
      })),
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch item" });
  }
};

/* =========================================================
   CREATE ITEM
========================================================= */
export const createItem = async (req: Request, res: Response) => {
  try {
    const { storeId, branchId, name, description, iconPath } = req.body;

    const lastItem = await prisma.item.findFirst({
      where: { branchId: Number(branchId) },
      orderBy: { id: "desc" },
    });

    const nextNumber =
      lastItem && lastItem.itemId
        ? Number(String(lastItem.itemId).slice(-3)) + 1
        : 1;

    const itemId = generateItemId(
      Number(storeId),
      Number(branchId),
      nextNumber
    );

    const newItem = await prisma.item.create({
      data: {
        name,
        itemId,
        description: description ?? null,
        iconPath: iconPath ?? null,
        store: { connect: { id: Number(storeId) } },
        branch: { connect: { id: Number(branchId) } },
      },
    });

    res.json(newItem);
  } catch (err) {
    console.error("createItem error:", err);
    res.status(500).json({ error: "Item creation failed" });
  }
};

/* =========================================================
   UPDATE ITEM
========================================================= */
export const updateItem = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { name, description, iconPath, isActive } = req.body;

    const updated = await prisma.item.update({
      where: { id },
      data: {
        name,
        description,
        iconPath,
        isActive,
      },
    });

    res.json(updated);
  } catch (err) {
    console.error("updateItem error:", err);
    res.status(500).json({ error: "Failed to update item" });
  }
};

/* =========================================================
   DELETE ITEM
========================================================= */
export const deleteItem = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    await prisma.itemService.deleteMany({ where: { item: { id } } });

    await prisma.item.delete({ where: { id } });

    res.json({ message: "Item and related services deleted" });
  } catch (err) {
    console.error("deleteItem error:", err);
    res.status(500).json({ error: "Failed to delete item" });
  }
};

/* =========================================================
   CREATE ITEM SERVICE
========================================================= */
export const createItemService = async (req: Request, res: Response) => {
  try {
    const {
      storeId,
      branchId,
      itemId,
      serviceMasterId,
      variantId,
      price,
    } = req.body;

    // validations
    const item = await prisma.item.findUnique({ where: { id: Number(itemId) } });
    if (!item) return res.status(404).json({ error: "Item not found" });

    const svc = await prisma.serviceMaster.findUnique({
      where: { id: Number(serviceMasterId) },
    });
    if (!svc) return res.status(404).json({ error: "Service master not found" });

    const variant = variantId
      ? await prisma.variantMaster.findUnique({
          where: { id: Number(variantId) },
        })
      : null;

    // prevent duplicates
    const duplicate = await prisma.itemService.findFirst({
      where: {
        item: { id: Number(itemId) },
        serviceMaster: { id: Number(serviceMasterId) },
        ...(variantId ? { variant: { id: Number(variantId) } } : { variantId: null }),
      },
    });

    if (duplicate)
      return res.status(400).json({ error: "Duplicate item service found" });

    // Generate serviceId
    const count = await prisma.itemService.count({
      where: { item: { id: Number(itemId) } },
    });

    const serviceId = generateServiceId(
      Number(storeId),
      Number(branchId),
      Number(itemId),
      count + 1
    );

    // Build create payload
    const createData: any = {
      basePrice: Number(price),
      serviceId,
      key: svc.name.toLowerCase(),
      name: variant ? `${svc.name} - ${variant.name}` : svc.name,
      iconPath: svc.iconPath ?? null,

      store: { connect: { id: Number(storeId) } },
      branch: { connect: { id: Number(branchId) } },
      item: { connect: { id: Number(itemId) } },
      serviceMaster: { connect: { id: Number(serviceMasterId) } },
    };

    if (variantId)
      createData.variant = { connect: { id: Number(variantId) } };

    const created = await prisma.itemService.create({
      data: createData,
    });

    //  Return price in frontend format
    return res.json({
      ...created,
      price: created.basePrice,
      variantId: created.variantId,
    });

  } catch (err) {
    console.error("💥 createItemService ERROR:", err);
    res.status(500).json({ error: "Service creation failed" });
  }
};

/* =========================================================
   UPDATE ITEM SERVICE
========================================================= */
 export const updateItemService = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { price, variantId } = req.body;

    // Fetch current service
    const existing = await prisma.itemService.findUnique({
      where: { id },
      include: {
        serviceMaster: true,
        variant: true,
      },
    });

    if (!existing)
      return res.status(404).json({ error: "Item service not found" });

    const updateData: any = {
      basePrice: Number(price),
    };

    // Handle variant update
    if (variantId === null) {
      updateData.variant = { disconnect: true };
      // NEW NAME = only serviceMaster name
      updateData.name = existing.serviceMaster.name;
    } else if (variantId) {
      updateData.variant = { connect: { id: Number(variantId) } };

      // Fetch the variant name
      const newVariant = await prisma.variantMaster.findUnique({
        where: { id: Number(variantId) },
      });

      updateData.name = `${existing.serviceMaster.name} - ${newVariant?.name}`;
    }

    const updated = await prisma.itemService.update({
      where: { id },
      data: updateData,
      include: { variant: true, serviceMaster: true },
    });

    return res.json({
      ...updated,
      price: updated.basePrice,
      variantId: updated.variantId ?? null,
    });
  } catch (err) {
    console.error("updateItemService error:", err);
    res.status(500).json({ error: "Failed to update item service" });
  }
};


/* =========================================================
   DELETE ITEM SERVICE
========================================================= */
export const deleteItemService = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    await prisma.itemService.delete({ where: { id } });

    res.json({ message: "Item service deleted" });
  } catch (err) {
    console.error("deleteItemService error:", err);
    res.status(500).json({ error: "Failed to delete service" });
  }
};
