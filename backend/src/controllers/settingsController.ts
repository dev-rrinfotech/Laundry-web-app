import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";

export const getGeneralSettings = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);

    let settings = await prisma.branchSettings.findUnique({
      where: { branchId },
    });

    // Create default if missing
    if (!settings) {
      settings = await prisma.branchSettings.create({
        data: { branchId },
      });
    }

    return res.json(settings);
  } catch (err) {
    console.error("getGeneralSettings error:", err);
    return res.status(500).json({ error: "Failed to fetch general settings" });
  }
};



export const updateGeneralSettings = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    if (!branchId) {
      return res.status(400).json({ error: "Invalid branchId" });
    }

    let {
      currency,
      timezone,
      cgstPercent = 0,
      sgstPercent = 0,
      minimumOrderAmount = 0,
      discountEnabled = false,
      discountPercent = 0,
      invoiceTerms,
      receiptEnabled,
      autoDownloadReceipt = false,
      autoPrintReceipt = false,
      invoiceLayout,
      autoDownloadInvoice = false,
      autoPrintInvoice = false,
    } = req.body;

    // -----------------------------
    //  VALIDATIONS
    // -----------------------------
    if (discountEnabled) {
      if (
        typeof discountPercent !== "number" ||
        discountPercent <= 0 ||
        discountPercent > 100
      ) {
        return res.status(400).json({
          error: "Discount percent must be between 1 and 100",
        });
      }
    } else {
      // normalize value when discount is OFF
      discountPercent = 0;
    }

    if (cgstPercent < 0 || sgstPercent < 0) {
      return res.status(400).json({
        error: "Tax percentage cannot be negative",
      });
    }

    if (!autoDownloadInvoice && !autoPrintInvoice) {
      return res.status(400).json({
        error: "At least one invoice option must be enabled",
      });
    }


    // -----------------------------
    //  UPSERT AFTER VALIDATION
    // -----------------------------
    const updated = await prisma.branchSettings.upsert({
      where: { branchId },
      update: {
        currency,
        timezone,
        cgstPercent,
        sgstPercent,
        minimumOrderAmount,
        discountEnabled,
        discountPercent,
        invoiceTerms,
        receiptEnabled,
        autoDownloadReceipt,
        autoPrintReceipt,
        invoiceLayout,
        autoDownloadInvoice,
        autoPrintInvoice,
      },
      create: {
        branchId,
        currency,
        timezone,
        cgstPercent,
        sgstPercent,
        minimumOrderAmount,
        discountEnabled,
        discountPercent,
        invoiceTerms,
        receiptEnabled,
        autoDownloadReceipt,
        autoPrintReceipt,
        invoiceLayout,
        autoDownloadInvoice,
        autoPrintInvoice,
      },
    });

    return res.json(updated);
  } catch (err) {
    console.error("updateGeneralSettings error:", err);
    return res.status(500).json({ error: "Failed to update general settings" });
  }
};



export const getStoreSettings = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);

    const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    select: {
      name: true,
      gstNumber: true,
      phone: true,
      secondaryPhone: true,
      email: true,
      address: true,
      openingTime: true,
      closingTime: true,
      timezone: true,  
      logo: true,
    },
  

    });

    if (!branch) return res.status(404).json({ error: "Branch not found" });

    return res.json(branch);
  } catch (err) {
    console.error("getStoreSettings error:", err);
    return res.status(500).json({ error: "Failed to fetch store settings" });
  }
};


export const updateStoreSettings = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);

    // Extract fields from frontend
    const {
      name,
      phonePrimary,
      phoneSecondary,
      email,
      gstNumber,
      address,
      openingTime,
      closingTime,
      timezone,
      logo,
    } = req.body;

    // Update Branch table
    const updated = await prisma.branch.update({
      where: { id: branchId },
      data: {
        name,
        phone: phonePrimary || null,
        secondaryPhone: phoneSecondary || null,
        email: email || null,
        address,
        openingTime,
        closingTime,
        logo,
        timezone: timezone || null,
        gstNumber: gstNumber || null,
      },
    });

    return res.json(updated);
  } catch (err) {
    console.error("updateStoreSettings error:", err);
    return res
      .status(500)
      .json({ error: "Failed to update store information" });
  }
};

