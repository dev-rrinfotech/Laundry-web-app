import { Request, Response } from "express";
import { autoExpireBranchSubscriptions } from "../utils/subscriptionExpiry";

export const runAutoExpireSubscriptions = async (
  _req: Request,
  res: Response
) => {
  const result = await autoExpireBranchSubscriptions();

  res.json({
    message: "Subscription auto-expiry executed",
    expiredCount: result.expiredCount,
    executedAt: result.executedAt,
  });
};
