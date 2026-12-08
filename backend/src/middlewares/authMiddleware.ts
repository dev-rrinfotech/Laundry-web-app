import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export default prisma;


// -----------------------------
// Generate Token (for signup/login)
// -----------------------------
export const generateToken = (user: any) => {
  const safeToString = (value: any) =>
    value !== null && value !== undefined ? value.toString() : null;

  const payload = {
    id: safeToString(user.id),
    role: user.role,
    type: user.branch?.type || null,
    branchId: safeToString(user.branchId),
    storeId: safeToString(user.branch?.storeId),
    sessionId: user.sessionId || null,
  };

  return jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: "7d",
  });
};


// -----------------------------
// Verify JWT Token
// -----------------------------
export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const header = req.headers.authorization;
    if (!header) {
      return res
        .status(401)
        .json({ error: "Authorization header missing" });
    }

    const token = header.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ error: "Invalid token format" });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET!
    ) as {
      id: string;
      role: string;
      type: string | null;
      branchId: string | null;
      storeId: string | null;
      sessionId: string | null;
    };

    const userId = BigInt(decoded.id);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { branch: { include: { store: true } } },
    });

    if (!user) {
      return res
        .status(401)
        .json({ error: "User not found or deleted" });
    }

    /* ------------------------------------
        SINGLE SESSION ENFORCEMENT
    ------------------------------------ */
    if (user.sessionId !== decoded.sessionId) {
      return res.status(401).json({
        code: "SESSION_REVOKED",
        error:
          "You have been logged out because your account was used elsewhere",
      });
    }

    // Attach both user and decoded data to request
    (req as any).user = user;
    (req as any).auth = decoded;

    next();
  } catch (err) {
    console.error("verifyToken error:", err);
    return res
      .status(401)
      .json({ error: "Invalid or expired token" });
  }
};

// -----------------------------
// Verify Role-based JWT
// -----------------------------
export const verifyRole = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = (req as any).auth;

    if (!auth) return res.status(401).json({ error: "User not authenticated" });

    if (!allowedRoles.includes(auth.role)) {
      return res.status(403).json({ error: "Access denied for this role" });
    }

    next();
  };
};

// -----------------------------
// Verify JWT token within Branch Scope
// (Admins from same store can access all branches in that store)
// -----------------------------
export const verifyBranchAccess = () => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = (req as any).auth;
      const user = (req as any).user;
      const { branchId } = req.params;

      if (!auth || !user) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      //  Customers have no branch access
      if (auth.role === "customer") {
        return res.status(403).json({ error: "Customers cannot access branch-level routes" });
      }

      //  Validate target branch
      const targetBranch = await prisma.branch.findUnique({
        where: { id: Number(branchId) },
        include: { store: true },
      });

      if (!targetBranch) {
        return res.status(404).json({ error: "Target branch not found" });
      }

      //  Validate user's branch
      const userBranch =
        user.branchId &&
        (await prisma.branch.findUnique({
          where: { id: Number(user.branchId) },
          include: { store: true },
        }));

      if (!userBranch) {
        // Covers both null branchId and missing record
        return res.status(403).json({ error: "User is not assigned to any branch" });
      }

      //  Admin logic
      if (auth.role === "admin") {
        const sameStore = userBranch.storeId === targetBranch.storeId;

        if (sameStore) {
          // Head admin → full access
          if (userBranch.type === "HEAD") {
            return next();
          }

          // Regular branch admin → only their own branch
          if (userBranch.id === targetBranch.id) {
            return next();
          }

          return res.status(403).json({
            error: "Branch admin cannot access other branches within the same store",
          });
        }

        return res.status(403).json({
          error: "Admin cannot access branches of another store",
        });
      }

      //  Staff & driver: only their own branch
      if (["staff", "driver"].includes(auth.role)) {
        if (Number(branchId) === Number(user.branchId)) return next();
        return res.status(403).json({ error: "Unauthorized branch access" });
      }

      //  Superadmin bypass
      if (auth.role === "superadmin") return next();

      return res.status(403).json({ error: "Access denied" });
    } catch (error) {
      console.error("verifyBranchAccess error:", error);
      return res.status(500).json({ error: "Internal error verifying branch access" });
    }
  };
};



export const verifyActiveSubscription = () => {
  
  return async (req: Request, res: Response, next: NextFunction) => {
    
    try {
      
      const auth = (req as any).auth;



      // Superadmin & admin bypass
      if (["superadmin"].includes(auth?.role)) {
        return next();
      }


      const branchIdRaw = auth?.branchId;
      if (!branchIdRaw) {
        return res.status(403).json({
          code: "SUBSCRIPTION_INACTIVE",
          message: "No branch context",
        });
      }

      const branchId = Number(branchIdRaw);

      const branch = await prisma.branch.findUnique({
        where: { id: branchId },
        select: { isActive: true },
      });

      if (!branch?.isActive) {
        return res.status(403).json({
          code: "BRANCH_INACTIVE",
          message: "Branch is disabled",
        });
      }

      const subscription = await prisma.branchSubscription.findUnique({
        where: { branchId },
      });

      if (!subscription || subscription.status !== "ACTIVE") {
        return res.status(403).json({
          code: "SUBSCRIPTION_INACTIVE",
          message: "Branch subscription inactive",
        });
      }

      if (subscription.endDate <= new Date()) {
        return res.status(403).json({
          code: "SUBSCRIPTION_EXPIRED",
          message: "Subscription expired",
        });
      }

      next();
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Subscription check failed" });
    }
  };
};


