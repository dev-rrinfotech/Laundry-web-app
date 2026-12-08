import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";

// ----------------------------------------------------
// SUPERADMIN – PLANS (ONLY SUPERADMIN)
// ----------------------------------------------------

export const getSubscriptionPlans = async (_: Request, res: Response) => {
  const plans = await prisma.subscriptionPlan.findMany({
    orderBy: { priceMonthly: "asc" },
  });
  res.json(plans);
};

export const createSubscriptionPlan = async (req: Request, res: Response) => {
  const { name, priceMonthly, priceYearly, maxUsers, maxOrders, features } =
    req.body;

  const plan = await prisma.subscriptionPlan.create({
    data: {
      name,
      priceMonthly,
      priceYearly: priceYearly ?? null,
      maxUsers,
      maxOrders: maxOrders ?? null,
      features,
    },
  });

  res.status(201).json(plan);
};

export const updateSubscriptionPlan = async (req: Request, res: Response) => {
  const idParam = req.params.id;
  if (!idParam) {
    return res.status(400).json({ error: "Plan id is required" });
  }

  const id = Number(idParam);

  const { name, priceMonthly, priceYearly, maxUsers, maxOrders, features } =
    req.body;

  const plan = await prisma.subscriptionPlan.update({
    where: { id },
    data: {
      name,
      priceMonthly,
      priceYearly: priceYearly ?? null,
      maxUsers,
      maxOrders: maxOrders ?? null,
      features,
    },
  });

  res.json(plan);
};

export const toggleSubscriptionPlan = async (req: Request, res: Response) => {
  const idParam = req.params.id;
  if (!idParam) {
    return res.status(400).json({ error: "Plan id is required" });
  }

  const id = Number(idParam);

  const plan = await prisma.subscriptionPlan.findUnique({ where: { id } });
  if (!plan) {
    return res.status(404).json({ error: "Plan not found" });
  }

  const updated = await prisma.subscriptionPlan.update({
    where: { id },
    data: { isActive: !plan.isActive },
  });

  res.json(updated);
};

// ----------------------------------------------------
// ADMIN – BRANCH SUBSCRIPTION (READ / ASSIGN ONLY)
// ----------------------------------------------------

export const getActivePlans = async (_: Request, res: Response) => {
  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { priceMonthly: "asc" },
  });

  res.json(plans);
};

export const getBranchSubscription = async (req: Request, res: Response) => {
  const branchIdParam = req.params.branchId;
  if (!branchIdParam) {
    return res.status(400).json({ error: "branchId is required" });
  }

  const branchId = BigInt(branchIdParam);

  const subscription = await prisma.branchSubscription.findUnique({
    where: { branchId },
    include: { plan: true },
  });

  res.json(subscription);
};

export const subscribeBranchToPlan = async (req: Request, res: Response) => {
  const branchIdParam = req.params.branchId;
  if (!branchIdParam) {
    return res.status(400).json({ error: "branchId is required" });
  }

  const branchId = BigInt(branchIdParam);

  const { planId, durationMonths, paymentRef, notes } = req.body;

  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id: Number(planId) },
  });

  if (!plan || !plan.isActive) {
    return res.status(400).json({ error: "Invalid or inactive plan" });
  }

  const startDate = new Date();
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + Number(durationMonths));

  const subscription = await prisma.branchSubscription.upsert({
    where: { branchId },
    update: {
      planId,
      startDate,
      endDate,
      status: "ACTIVE",
      paymentRef,
      notes,
    },
    create: {
      branchId,
      planId,
      startDate,
      endDate,
      status: "ACTIVE",
      paymentRef,
      notes,
    },
  });

  res.status(201).json(subscription);
};

export const deactivateBranchSubscription = async (req: Request, res: Response)=> {
  const { branchId } = req.params;

  if (!branchId || isNaN(Number(branchId))) {
    return res.status(400).json({ error: "Invalid branch id" });
  }

  const subscription = await prisma.branchSubscription.findUnique({
    where: { branchId: BigInt(branchId) },
  });

  if (!subscription) {
    return res.status(404).json({ error: "Subscription not found" });
  }

  const updated = await prisma.branchSubscription.update({
    where: { branchId: BigInt(branchId) },
    data: { status: "SUSPENDED" },
  });

  res.json(updated);
};

export const activateBranchSubscription = async (req: Request, res: Response) => {
  const { branchId } = req.params;

  if (!branchId || isNaN(Number(branchId))) {
    return res.status(400).json({ error: "Invalid branch id" });
  }

  const subscription = await prisma.branchSubscription.findUnique({
    where: { branchId: BigInt(branchId) },
  });

  if (!subscription) {
    return res.status(404).json({ error: "Subscription not found" });
  }

  const updated = await prisma.branchSubscription.update({
    where: { branchId: BigInt(branchId) },
    data: { status: "ACTIVE" },
  });

  res.json(updated);
};


