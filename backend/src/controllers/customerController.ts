import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware"; // your file exports prisma
import { Prisma } from "@prisma/client";

// --------------------
// GET all customers
// --------------------
export const getCustomers = async (req: Request, res: Response) => {
  try {
    const customers = await prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.json(customers);
  } catch (err) {
    console.error("GET Customers:", err);
    return res.status(500).json({ error: "Failed to fetch customers" });
  }
};

// --------------------
// CREATE customer
// --------------------
// --------------------
// CREATE customer
// --------------------
export const createCustomer = async (req: Request, res: Response) => {
  try {
    const { name, phone, secondaryPhone, email, address, pickupAddress } = req.body;

    if (!name || !phone || !address) {
      return res.status(400).json({ error: "Required fields missing" });
    }

    const customer = await prisma.customer.create({
      data: {
        name,
        phone,
        secondaryPhone: secondaryPhone || null,
        email: email || null,
        address: { value: address },
        pickupAddress: pickupAddress ? { value: pickupAddress } : Prisma.JsonNull,
      },
    });

    return res.json(customer);
  } catch (err: any) {
    console.error("Create Customer:", err);

    //  Catch duplicate phone number error
    if (err.code === "P2002" && err.meta?.target?.includes("phone")) {
      return res.status(409).json({ error: "Phone number already exists" });
    }

    return res.status(500).json({ error: "Failed to create customer" });
  }
};



// --------------------
// UPDATE customer
// --------------------
export const updateCustomer = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const data: Prisma.CustomerUpdateInput = req.body;

    const updated = await prisma.customer.update({
      where: { id },
      data,
    });

    return res.json(updated);
  } catch (err) {
    console.error("Update Customer:", err);
    return res.status(500).json({ error: "Failed to update customer" });
  }
};
