import prisma from "../prisma";

export async function autoExpireBranchSubscriptions() {
  const now = new Date();

  const result = await prisma.branchSubscription.updateMany({
    where: {
      status: "ACTIVE",
      endDate: {
        lt: now,
      },
    },
    data: {
      status: "EXPIRED",
    },
  });

  return {
    expiredCount: result.count,
    executedAt: now,
  };
}
