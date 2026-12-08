import { Request, Response } from "express";
import prisma from "../middlewares/authMiddleware";

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                     */
/* -------------------------------------------------------------------------- */

function getMonthYearRange(month?: number, year?: number) {
  const y = year || new Date().getFullYear();

  if (!month) {
    return {
      from: new Date(y, 0, 1),
      to: new Date(y, 11, 31, 23, 59, 59),
    };
  }

  return {
    from: new Date(y, month - 1, 1),
    to: new Date(y, month, 0, 23, 59, 59),
  };
}

function branchWhere(auth: any) {
  return auth.branchId
    ? { branchId: auth.branchId }
    : { branch: { storeId: auth.storeId } };
}

/* -------------------------------------------------------------------------- */
/* BUSINESS OVERVIEW                                                           */
/* -------------------------------------------------------------------------- */
export const businessOverview = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    const where = {
      ...branchWhere(auth),
      createdAt: { gte: from, lte: to },
    };

    const [orders, revenue, pending, delivered, unpaid] =
      await Promise.all([
        prisma.order.count({ where }),
        prisma.order.aggregate({ where, _sum: { total: true } }),
        prisma.order.count({ where: { ...where, status: "pending" } }),
        prisma.order.count({ where: { ...where, status: "delivered" } }),
        prisma.order.count({ where: { ...where, paymentStatus: "unpaid" } }),
      ]);

    res.json({
      orders,
      revenue: revenue._sum.total || 0,
      pendingOrders: pending,
      deliveredOrders: delivered,
      unpaid,
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to load overview" });
  }
};


/* -------------------------------------------------------------------------- */
/* REVENUE BY SERVICE                                                          */
/* -------------------------------------------------------------------------- */
export const revenueByService = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    const data = await prisma.$queryRawUnsafe(`
      SELECT
        service,
        ROUND(SUM(service_revenue), 2) AS revenue
      FROM (
        SELECT
          sm.name AS service,
          (
            p.amount *
            (oi.qty * oi.price) /
            NULLIF(order_items.subtotal, 0)
          ) AS service_revenue
        FROM Payment p
        JOIN \`Order\` o ON p.orderId = o.id
        JOIN OrderItem oi ON oi.orderId = o.id
        JOIN ItemService isv ON oi.itemServiceId = isv.id
        JOIN ServiceMaster sm ON isv.serviceMasterId = sm.id
        JOIN (
          SELECT
            orderId,
            SUM(qty * price) AS subtotal
          FROM OrderItem
          WHERE status = 'active'
          GROUP BY orderId
        ) order_items ON order_items.orderId = o.id
        WHERE
          p.status = 'SUCCESS'
          AND oi.status = 'active'
          AND p.createdAt BETWEEN '${from.toISOString()}' AND '${to.toISOString()}'
          AND ${
            auth.branchId
              ? `o.branchId=${auth.branchId}`
              : `o.branchId IN (SELECT id FROM Branch WHERE storeId=${auth.storeId})`
          }
      ) x
      GROUP BY service
      ORDER BY revenue DESC
    `);

    res.json(data);
  } catch (e) {
    console.error("revenueByService error:", e);
    res.status(500).json({ error: "Revenue by service failed" });
  }
};




/* -------------------------------------------------------------------------- */
/* PAYMENT SPLIT                                                               */
/* -------------------------------------------------------------------------- */
export const paymentSplit = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    const data = await prisma.payment.groupBy({
      by: ["paymentMethod"],
      where: {
        createdAt: { gte: from, lte: to },
        ...branchWhere(auth),
      },
      _sum: { amount: true },
    });

    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Payment split failed" });
  }
};


/* -------------------------------------------------------------------------- */
/* PEAK HOURS                                                                  */
/* -------------------------------------------------------------------------- */
export const peakHours = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    type Row = { hour: number; count: bigint };

    const data = await prisma.$queryRawUnsafe<Row[]>(`
      SELECT HOUR(createdAt) AS hour, COUNT(*) AS count
      FROM \`Order\`
      WHERE createdAt BETWEEN '${from.toISOString()}' AND '${to.toISOString()}'
      AND ${
        auth.branchId
          ? `branchId=${auth.branchId}`
          : `branchId IN (SELECT id FROM Branch WHERE storeId=${auth.storeId})`
      }
      GROUP BY hour
      ORDER BY hour
    `);

    res.json(
      data.map(d => ({
        hour: `${d.hour}:00`,
        count: Number(d.count),
      }))
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Peak hours failed" });
  }
};


/* -------------------------------------------------------------------------- */
/* CUSTOMER RETENTION                                                          */
/* -------------------------------------------------------------------------- */
export const customerRetention = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    type Row = { customerId: bigint; firstOrder: Date };

    const rows = await prisma.$queryRawUnsafe<Row[]>(`
      SELECT o.customerId, MIN(o.createdAt) AS firstOrder
      FROM \`Order\` o
      WHERE ${
        auth.branchId
          ? `o.branchId=${auth.branchId}`
          : `o.branchId IN (SELECT id FROM Branch WHERE storeId=${auth.storeId})`
      }
      GROUP BY o.customerId
    `);

    let newCount = 0;
    let returningCount = 0;

    for (const r of rows) {
      if (r.firstOrder >= from && r.firstOrder <= to) {
        newCount++;
      } else {
        returningCount++;
      }
    }

    res.json([
      { label: "New", value: newCount },
      { label: "Returning", value: returningCount },
    ]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Customer retention failed" });
  }
};




export async function cancellationsTrend(req: Request, res: Response) {
  const year = Number(req.query.year);

  if (!year) {
    return res.status(400).json({ error: "Year is required" });
  }

  const start = new Date(`${year}-01-01`);
  const end = new Date(`${year + 1}-01-01`);

  const result = await prisma.$queryRaw<
    { date: string; count: number }[]
  >`
    SELECT 
      DATE(cancellationDate) AS date,
      COUNT(*) AS count
    FROM \`Order\`
    WHERE 
      cancellationDate IS NOT NULL
      AND cancellationDate >= ${start}
      AND cancellationDate < ${end}
    GROUP BY DATE(cancellationDate)
    ORDER BY DATE(cancellationDate)
  `;

  res.json(result);
}




export async function cancellationReasons(req: Request, res: Response) {
  const data = await prisma.order.groupBy({
    by: ["cancellationReason"],
    where: {
      cancellationDate: { not: null },
      cancellationReason: { not: null },
    },
    _count: {
      cancellationReason: true,
    },
    orderBy: {
      _count: {
        cancellationReason: "desc",
      },
    },
  });

  const formatted = data.map((row) => ({
    reason: row.cancellationReason || "Unknown",
    count: row._count.cancellationReason,
  }));

  res.json(formatted);
}




/* -------------------------------------------------------------------------- */
/* STAFF PERFORMANCE                                                           */
/* -------------------------------------------------------------------------- */
export const staffPerformance = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    const data = await prisma.order.groupBy({
      by: ["staffId"],
      where: {
        createdAt: { gte: from, lte: to },
        ...branchWhere(auth),
        staffId: { not: null },
      },
      _count: { _all: true },
    });

    const staff = await prisma.user.findMany({
      where: { id: { in: data.map(d => d.staffId!) } },
      select: { id: true, name: true },
    });

    res.json(
      data.map(d => ({
        staffName: staff.find(s => s.id === d.staffId)?.name || "Unknown",
        orders: d._count._all,
      }))
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Staff performance failed" });
  }
};

export const customerAnalytics = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    type CustomerRow = {
      customerId: bigint;
      name: string;
      orders: bigint;
      revenue: number;
    };

    const data = await prisma.$queryRawUnsafe<CustomerRow[]>(`
      SELECT 
        c.id AS customerId,
        c.name AS name,
        COUNT(o.id) AS orders,
        SUM(o.total) AS revenue
      FROM Customer c
      JOIN \`Order\` o ON o.customerId = c.id
      WHERE o.createdAt BETWEEN '${from.toISOString()}' AND '${to.toISOString()}'
      AND ${auth.branchId
        ? `o.branchId=${auth.branchId}`
        : `o.branchId IN (SELECT id FROM Branch WHERE storeId=${auth.storeId})`}
      GROUP BY c.id
      ORDER BY revenue DESC
      LIMIT 10
    `);

    res.json(
      data.map(d => ({
        customerId: d.customerId,
        name: d.name,
        orders: Number(d.orders),
        revenue: Number(d.revenue),
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Customer analytics failed" });
  }
};


export const complaintAnalytics = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    const data = await prisma.complaint.groupBy({
      by: ["status"],
      where: {
        createdAt: { gte: from, lte: to },
        ...(auth.branchId
          ? { branchId: auth.branchId }
          : { storeId: auth.storeId }),
      },
      _count: true,
    });

    res.json(
      data.map(d => ({
        status: d.status,
        count: d._count,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Complaint analytics failed" });
  }
};


export const branchComparison = async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth;
    if (auth.role !== "superadmin") {
      return res.status(403).json({ error: "Access denied" });
    }

    const { month, year } = req.query as any;
    const { from, to } = getMonthYearRange(Number(month), Number(year));

    type Row = { branch: string; orders: bigint; revenue: number };

    const data = await prisma.$queryRawUnsafe<Row[]>(`
      SELECT 
        b.name AS branch,
        COUNT(o.id) AS orders,
        COALESCE(SUM(o.total), 0) AS revenue
      FROM Branch b
      LEFT JOIN \`Order\` o
        ON o.branchId = b.id
        AND o.createdAt BETWEEN '${from.toISOString()}'
        AND '${to.toISOString()}'
      WHERE b.storeId = ${auth.storeId}
      GROUP BY b.id
      ORDER BY revenue DESC
    `);

    res.json(
      data.map(d => ({
        branch: d.branch,
        orders: Number(d.orders),
        revenue: Number(d.revenue),
      }))
    );
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Branch comparison failed" });
  }
};



