import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";
import { getPrismaDateFilter } from "../utils/dateFilter";
import { parseDateFilter } from "../utils/dateFilter";


function getDateRange(year: number, month?: number) {
  let startDate: Date;
  let endDate: Date;

  if (month) {
    startDate = new Date(year, month - 1, 1, 0, 0, 0);
    endDate = new Date(year, month, 0, 23, 59, 59);
  } else {
    startDate = new Date(year, 0, 1, 0, 0, 0);
    endDate = new Date(year, 11, 31, 23, 59, 59);
  }

  return { startDate, endDate };
}


/**
 * GET /admin/dashboard/summary
 * Cards: Total Orders, Total Revenue
 */
export const dashboardSummary = async (req: Request, res: Response) => {
  try {
    const branchId = (req as any).auth.branchId;

    const year = Number(req.query.year);
    const month = req.query.month ? Number(req.query.month) : undefined;

    if (!year) {
      return res.status(400).json({ error: "Year is required" });
    }

    const { startDate, endDate } = getDateRange(year, month);

    const dateWhere = {
      gte: startDate,
      lte: endDate,
    };

    const totalOrders = await prisma.order.count({
      where: {
        branchId,
        createdAt: dateWhere,
      },
    });

    const revenue = await prisma.payment.aggregate({
      _sum: { amount: true },
      where: {
        branchId,
        status: "SUCCESS",
        createdAt: dateWhere,
      },
    });

    const complaints = await prisma.complaint.count({
      where: {
        branchId,
        createdAt: dateWhere,
      },
    });

    return res.json({
      totalOrders,
      totalRevenue: revenue._sum?.amount ?? 0,
      totalComplaints: complaints,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Dashboard summary failed" });
  }
};



/**
 * GET /admin/dashboard/orders-status
 */
export const orderStatusStats = async (req: Request, res: Response) => {
  const branchId = (req as any).auth.branchId;
  const year = Number(req.query.year);
  const month = req.query.month ? Number(req.query.month) : undefined;

  if (!year) {
    return res.status(400).json({ error: "Year is required" });
  }

  const { startDate, endDate } = getDateRange(year, month);

  const data = await prisma.order.groupBy({
    by: ["status"],
    where: {
      branchId,
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    _count: { status: true },
  });

  res.json(data);
};




/**
 * GET /admin/dashboard/complaints-status
 */
export const complaintStatusStats = async (req: Request, res: Response) => {
  const branchId = (req as any).auth.branchId;
  const year = Number(req.query.year);
  const month = req.query.month ? Number(req.query.month) : undefined;

  if (!year) {
    return res.status(400).json({ error: "Year is required" });
  }

  const { startDate, endDate } = getDateRange(year, month);

  const data = await prisma.complaint.groupBy({
    by: ["status"],
    where: {
      branchId,
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    _count: { status: true },
  });

  res.json(data);
};




/**
 * GET /admin/dashboard/orders-trend
 * ?view=MONTH | YEAR
 */
export const orderTrend = async (req: Request, res: Response) => {
  try {
    const branchId = (req as any).auth.branchId;

    const year = Number(req.query.year);
    const month = req.query.month ? Number(req.query.month) : null;

    if (!year) {
      return res.status(400).json({ error: "Year is required" });
    }

    // -----------------------------
    // Date range
    // -----------------------------
    let startDate: Date;
    let endDate: Date;

    if (month) {
      // Selected month
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0);
    } else {
      // Whole year
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31);
    }

    // -----------------------------
    // Fetch orders
    // -----------------------------
    const data = await prisma.$queryRaw<
      { date: Date; count: bigint }[]
    >`
      SELECT 
        DATE(createdAt) as date,
        COUNT(*) as count
      FROM \`Order\`
      WHERE branchId = ${branchId}
        AND createdAt BETWEEN ${startDate} AND ${endDate}
      GROUP BY DATE(createdAt)
      ORDER BY date ASC;
    `;

    // -----------------------------
    // Normalize bigint → number
    // -----------------------------
    const result = data.map((d) => ({
      date: d.date,
      count: Number(d.count),
    }));

    return res.json(result);
  } catch (err) {
    console.error("orderTrend error", err);
    return res.status(500).json({
      error: "Failed to load order trend",
    });
  }
};



/**
 * GET /admin/dashboard/recent-orders
 */
  export const recentOrders = async (req: Request, res: Response) => {
    try {
      const branchId = (req as any).auth.branchId;
      const limit = Number(req.query.limit) || 13;

      const orders = await prisma.order.findMany({
        where: {
          branchId, 
        },
        orderBy: {
          createdAt: "desc",
        },
        take: limit,
        include: {
          customer: {
            select: { name: true },
          },
        },
      });

      return res.json(orders);
    } catch (err) {
      console.error("recentOrders error", err);
      res.status(500).json({ error: "Failed to load recent orders" });
    }
  };


/**
 * GET /admin/dashboard/payments-method
 */
export const paymentMethodStats = async (req: Request, res: Response) => {
  const branchId = (req as any).auth.branchId;
  const filter = parseDateFilter(req.query.filter);

  const dateFilter = getPrismaDateFilter(filter);

  const where: any = {
    branchId,
    status: "SUCCESS",
  };

  if (dateFilter) where.createdAt = dateFilter;

  const data = await prisma.payment.groupBy({
    by: ["paymentMethod"],
    where,
    _sum: { amount: true },
  });

  res.json(data);
};


export const revenueTrend = async (req: Request, res: Response) => {
  try {
    const branchId = (req as any).auth.branchId;

    //  frontend sends these
    const year = Number(req.query.year);
    const month = req.query.month ? Number(req.query.month) : null;

    if (!year) {
      return res.status(400).json({ error: "Year is required" });
    }

    // -----------------------------
    // DATE RANGE
    // -----------------------------
    let startDate: Date;
    let endDate: Date;

    if (month) {
      // Specific month
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
    } else {
      // Entire year
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59);
    }

    // -----------------------------
    // FETCH PAYMENTS
    // -----------------------------
    const payments = await prisma.payment.findMany({
      where: {
        branchId,
        status: "SUCCESS",
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        amount: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // -----------------------------
    // RETURN RAW DATA
    // -----------------------------
    return res.json(
      payments.map((p) => ({
        date: p.createdAt,
        amount: Number(p.amount),
      }))
    );
  } catch (err) {
    console.error("revenueTrend error", err);
    return res.status(500).json({
      error: "Failed to load revenue trend",
    });
  }
};




