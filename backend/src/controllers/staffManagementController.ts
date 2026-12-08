import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware"; 
import { Parser } from "json2csv";
import bcrypt from "bcryptjs";


// ---------- GET all staff for a branch ----------
export const getBranchStaff = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    if (!branchId) return res.status(400).json({ error: "Branch ID required" });

      const users = await prisma.user.findMany({
      where: { branchId: Number(branchId) },
      include: { staffProfile: true, driverProfile: true, adminProfile: true },
    });

    res.json(users);
  } catch (error) {
    console.error("getBranchStaff error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ---------- UPDATE staff ----------
export const updateStaff = async (req: Request, res: Response) => {
  try {
    const branchId = Number(req.params.branchId);
    const userId = Number(req.params.userId);
    const { user, staffProfile } = req.body;

    // Ensure both IDs are valid
    if (!branchId || !userId) {
      return res.status(400).json({ error: "Invalid branch or user ID" });
    }

    // Update user info
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
      },
    });

    // Update or create staff profile
    const existingProfile = await prisma.staffProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      await prisma.staffProfile.update({
        where: { userId },
        data: {
          employeeId: staffProfile.employeeId,
          shift: staffProfile.shift,
        },
      });
    } else {
      await prisma.staffProfile.create({
        data: {
          userId,
          employeeId: staffProfile.employeeId,
          shift: staffProfile.shift,
        },
      });
    }

    res.json({ message: "Staff updated successfully", user: updatedUser });
  } catch (error) {
    console.error("updateStaff error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ---------- DELETE staff ----------
export const deleteStaff = async (req: Request, res: Response) => {
  try {
    const userId = Number(req.params.userId);
    if (!userId) return res.status(400).json({ error: "Invalid user ID" });

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) return res.status(404).json({ error: "User not found" });

    //  Delete all dependent rows in safe order
    await prisma.$transaction(async (tx) => {
      // 1️ Delete profile based on role
      switch (user.role) {
        case "staff":
          await tx.staffProfile.deleteMany({ where: { userId } });
          break;
        case "driver":
          await tx.driverProfile.deleteMany({ where: { userId } });
          break;
        case "admin":
          await tx.adminProfile.deleteMany({ where: { userId } });
          break;
        
      }

      // 2️ Delete all user-linked payments & orders
      await tx.payment.deleteMany({ where: { userId } });


      // 3️ If user participated as staff/driver in orders
      await tx.order.updateMany({
        where: { staffId: userId },
        data: { staffId: null },
      });
      await tx.order.updateMany({
        where: { driverId: userId },
        data: { driverId: null },
      });

      // 4️ Clean any order logs that reference this user as changedBy
      await tx.orderLog.updateMany({
        where: { changedBy: userId },
        data: { changedBy: null },
      });

      // 5️ Finally delete user
      await tx.user.delete({ where: { id: userId } });
    });

    return res.json({ message: `User (${user.role}) deleted successfully` });
  }catch (error: any) {
  console.error("❌ deleteStaff error:", error);
  return res
    .status(500)
    .json({ error: error.message || JSON.stringify(error) || "Failed to delete user." });
}

};



// ---------- Change Password ----------

export const changePassword = async (req: Request, res: Response) => {
  try {
    const userIdParam = req.params.userId;
    const { newPassword } = req.body;

    if (!userIdParam) {
      return res.status(400).json({ error: "User ID is required" });
    }

    if (!newPassword) {
      return res.status(400).json({ error: "New password required" });
    }

    const userId = BigInt(userIdParam);
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
};



//------------------Export Users -------------------

export const exportBranchUsers = async (req: Request, res: Response) => {
  try {
    const { branchId } = req.params;

    const users = await prisma.user.findMany({
      where: { branchId: Number(branchId) },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!users.length) {
      return res.status(404).json({ message: "No users found in this branch" });
    }

    const csv = new Parser().parse(
      users.map((u) => ({
        ID: u.id,
        Name: u.name || "",
        Username: u.username,
        Email: u.email || "",
        Phone: u.phone || "",
        Role: u.role,
        Active: u.isActive ? "Yes" : "No",
        CreatedAt: u.createdAt.toISOString(),
      }))
    );

    res.header("Content-Type", "text/csv");
    res.attachment(`branch_${branchId}_users.csv`);
    res.send(csv);
  } catch (error) {
    console.error("Export users error:", error);
    res.status(500).json({ error: "Failed to export users" });
  }
};