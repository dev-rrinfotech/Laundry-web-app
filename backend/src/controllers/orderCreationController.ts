import { Request, Response } from "express";
import prisma from "../prisma";
import { Prisma } from "@prisma/client";
import { generateOrderId } from "../utils/idGen";

// ----------------------------------------------------
// GET NEXT ORDER ID
// ----------------------------------------------------
export const getNextOrderId = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.query.branchId);
    const storeId = Number(req.query.storeId);

    if (!branchId || !storeId) {
      return res.status(400).json({ error: "branchId & storeId required" });
    }

    //  Start of current month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    //  Count orders for this branch in current month
    const serial =
      (await prisma.order.count({
        where: {
          branchId: BigInt(branchId),
          createdAt: { gte: startOfMonth },
        },
      })) + 1;

    //  Generate order code (same style as invoice)
    const orderId = generateOrderId(storeId, branchId, serial);

    return res.json({
      orderId,
      nextSerial: serial,
    });
  } catch (err) {
    console.error("getNextOrderId error", err);
    return res.status(500).json({ error: "internal-error" });
  }
};



// ----------------------------------------------------
// GET ITEMS (With itemservices inside)
// ----------------------------------------------------
export const getItems = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.query.branchId);

    const items = await prisma.item.findMany({
      where: { branchId: BigInt(branchId) },
      include: { itemServices: true }
    });

    res.json(items);
  } catch (e) {
    res.status(500).json({ error: "internal-error" });
  }
};

// ----------------------------------------------------
// GET ITEM SERVICES FOR ONE ITEM
// ----------------------------------------------------
export const getItemServices = async (req: Request, res: Response) => {
  try {
    const itemId = Number(req.query.itemId);

    const services = await prisma.itemService.findMany({
      where: { itemId: BigInt(itemId) }
    });

    res.json(services);
  } catch (e) {
    res.status(500).json({ error: "internal-error" });
  }
};

// ----------------------------------------------------
// GET BRANCH SETTINGS (Currency, Tax, Info)
// ----------------------------------------------------
export const getBranchInfo = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);

    const branch = await prisma.branch.findUnique({
      where: { id: BigInt(branchId) },
      include: { settings: true }
    });

    res.json(branch);
  } catch (e) {
    res.status(500).json({ error: "internal-error" });
  }
};

// ----------------------------------------------------
// CREATE ORDER
// ----------------------------------------------------
export const createOrder = async (req: Request, res: Response) => {
  try {
    const {
      orderCode,
      branchId,
      storeId,
      customerId,
      items,
      photos,
      pickupAddress,
      deliveryAddress,
      pickupTime,
      deliveryTime,
      altPhone,
      notes
    } = req.body;

    const lastOrder = await prisma.order.findFirst({
      where: { branchId: BigInt(branchId) },
      orderBy: { id: "desc" }
    });

    const lastSerial = lastOrder ? Number(String(lastOrder.id).slice(-3)) : 0;
    const nextSerial = lastSerial + 1;

    const newOrderId = generateOrderId(storeId, branchId, nextSerial);

    const settings = await prisma.branchSettings.findUnique({
      where: { branchId: BigInt(branchId) }
    });

    const subtotal = items.reduce(
      (sum: number, it: any) => sum + it.qty * it.price,
      0
    );

    //const tax = (subtotal * (settings?.defaultTaxPercent || 0)) / 100;
    const total = subtotal;

    // CREATE ORDER
    const createdOrder = await prisma.order.create({
      data: {
        orderCode: newOrderId,
        branchId: BigInt(branchId),
        customerId: BigInt(customerId),
        pickupAddress,
        deliveryAddress,
        pickupTime: pickupTime ? new Date(pickupTime) : null,
        deliveryTime: deliveryTime ? new Date(deliveryTime) : null,
        notes,
        altPhone,
        total: new Prisma.Decimal(total),

        items: {
          create: items.map((it: any) => ({
            itemServiceId: BigInt(it.itemServiceId),
            qty: it.qty,
            price: new Prisma.Decimal(it.price)
          }))
        }
      },
      include: { items: true }
    });

    // SAVE PHOTOS
    if (photos?.length) {
      await prisma.orderItemPhoto.createMany({
        data: photos.map((p: any) => ({
          orderId: createdOrder.id,
          itemId: p.itemId ? BigInt(p.itemId) : null,
          imageUrl: p.url
        }))
      });
    }

    res.json({ success: true, order: createdOrder });
  } catch (e) {
    console.log(e);
    res.status(500).json({ error: "internal-error" });
  }
};
