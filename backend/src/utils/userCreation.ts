import bcrypt from "bcryptjs";
import prisma from "../prisma";
import { generateEmployeeId } from "./idGen";
import { Prisma } from "@prisma/client";

type PrismaDB = Prisma.TransactionClient | typeof prisma;

type CreateInternalUserInput = {
  user: {
    name?: string;
    username: string;
    password: string;
    role: "admin" | "staff" | "driver";
    email?: string;
    phone?: string;
    branchId: number;
  };
  staffProfile?: {
    shift?: string;
  };
};

/**
 * ======================================================
 * Create Internal User (admin / staff / driver)
 * - Transaction safe
 * - Reusable everywhere
 * ======================================================
 */
export async function createInternalUser(
  { user, staffProfile }: CreateInternalUserInput,
  db: PrismaDB = prisma   
) {
  // ========================
  // Duplicate checks
  // ========================
  if (await db.user.findUnique({ where: { username: user.username } })) {
    throw new Error("Username already exists");
  }

  if (user.email && (await db.user.findUnique({ where: { email: user.email } }))) {
    throw new Error("Email already exists");
  }

  if (user.phone && (await db.user.findUnique({ where: { phone: user.phone } }))) {
    throw new Error("Phone already exists");
  }

  // ========================
  // Hash password
  // ========================
  const hashedPassword = await bcrypt.hash(user.password, 10);

  // ========================
  // Generate Employee ID
  // ========================
  const extractSerial = (id?: string | null) =>
    id ? Number(id.slice(-2)) : 0;

  const [lastAdmin, lastStaff, lastDriver] = await Promise.all([
    db.adminProfile.findFirst({
      where: { user: { branchId: user.branchId } },
      orderBy: { id: "desc" },
      select: { employeeId: true },
    }),
    db.staffProfile.findFirst({
      where: { user: { branchId: user.branchId } },
      orderBy: { id: "desc" },
      select: { employeeId: true },
    }),
    db.driverProfile.findFirst({
      where: { user: { branchId: user.branchId } },
      orderBy: { id: "desc" },
      select: { employeeId: true },
    }),
  ]);

  const serials = [lastAdmin, lastStaff, lastDriver]
    .map((r) => extractSerial(r?.employeeId))
    .filter((n) => !isNaN(n));

  const nextSerial = (serials.length ? Math.max(...serials) : 0) + 1;

  const branch = await db.branch.findUnique({
    where: { id: user.branchId },
    select: { storeId: true },
  });

  if (!branch) {
    throw new Error("Branch not found");
  }

  const employeeId = generateEmployeeId(
    Number(branch.storeId),
    user.branchId,
    nextSerial
  );

  // ========================
  // Create user
  // ========================
  const newUser = await db.user.create({
    data: {
      name: user.name ?? null,
      username: user.username,
      email: user.email ?? null,
      phone: user.phone ?? null,
      password: hashedPassword,
      role: user.role,
      branchId: user.branchId,
    },
  });

  // ========================
  // Create role profile
  // ========================
  if (user.role === "staff") {
    await db.staffProfile.create({
      data: {
        userId: newUser.id,
        employeeId,
        shift: staffProfile?.shift ?? null,
      },
    });
  }

  if (user.role === "driver") {
    await db.driverProfile.create({
      data: {
        userId: newUser.id,
        employeeId,
        shift: staffProfile?.shift ?? null,
      },
    });
  }

  if (user.role === "admin") {
    await db.adminProfile.create({
      data: {
        userId: newUser.id,
        employeeId,
      },
    });
  }

  return newUser;
}
