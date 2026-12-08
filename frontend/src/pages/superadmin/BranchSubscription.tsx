import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";


/* ---------------- TYPES ---------------- */

type Plan = {
  id: number;
  name: string;
  priceMonthly: number;
  priceYearly: number | null;
  maxUsers: number;
  maxOrders: number | null;
};

type BranchRow = {
  id: number;
  name: string;
  store: { name: string };
  subscription?: {
    plan?: { name: string };
    endDate?: string;
    status?: string;
  } | null;
};

type BranchSubscription = {
  plan: Plan;
  startDate: string;
  endDate: string;
  status: "ACTIVE" | "EXPIRED" | "SUSPENDED";
};

/* ---------------- UTILS ---------------- */

function getExpiryMeta(endDate?: string) {
  if (!endDate) return { label: "—", className: "" };

  const days = Math.ceil(
    (new Date(endDate).getTime() - Date.now()) /
      (1000 * 60 * 60 * 24)
  );

  if (days < 0)
    return { label: "Expired", className: "bg-red-50 text-red-600" };

  if (days <= 7)
    return {
      label: `${days} days`,
      className: "bg-orange-50 text-orange-600",
    };

  return { label: `${days} days`, className: "" };
}

/* ---------------- PAGE ---------------- */

export default function BranchSubscriptionPage() {
  const qc = useQueryClient();

  /* ---------- Decode token ---------- */
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken")
      : null;

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const role = decoded?.role ?? null;
  const tokenBranchId = decoded?.branchId ?? null;

  /* ---------- State ---------- */
  const [branchId, setBranchId] = useState<number | null>(
    role === "admin" ? tokenBranchId : null
  );
  const [search, setSearch] = useState("");
  const [billing, setBilling] = useState<"MONTHLY" | "YEARLY">("YEARLY");
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "CARD" | "UPI" 
  >("CASH");

  /* ---------- Branch list (superadmin) ---------- */
  const { data: branches = [] } = useQuery<BranchRow[]>({
    queryKey: ["branches-with-subscriptions"],
    enabled: role === "superadmin",
    queryFn: async () => {
      const res = await api.get("/superadmin/branches/subscriptions");
      return res.data;
    },
  });

  const filteredBranches = useMemo(() => {
    return branches.filter(
      (b) =>
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.store.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [branches, search]);

  /* ---------- Current subscription ---------- */
  const { data: subscription } = useQuery<BranchSubscription | null>({
    queryKey: ["branch-subscription", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const res = await api.get(
        `/admin/plans/branches/${branchId}/subscription`
      );
      return res.data;
    },
  });

  // ------------------------------------------------
// SELECTED BRANCH DETAILS
// ------------------------------------------------
const { data: branchDetails } = useQuery<{
  name: string;
  code?: string | null;
  phone?: string | null;
  address?: string | null;
}>({
  queryKey: ["branch-details", branchId],
  enabled: !!branchId,
  queryFn: async () => {
    const res = await api.get(`/superadmin/branches/${branchId}`);
    return res.data;
  },
});


  /* ---------- Plans ---------- */
  const { data: plans = [] } = useQuery<Plan[]>({
    queryKey: ["active-plans"],
    enabled: !!branchId,
    queryFn: async () => {
      const res = await api.get("/admin/plans/subscription-plans");
      return res.data;
    },
  });

  /* ---------- Subscribe ---------- */
  const subscribeMutation = useMutation({
    mutationFn: (planId: number) =>
      api.post(`/admin/plans/branches/${branchId}/subscribe`, {
        planId,
        durationMonths: billing === "YEARLY" ? 12 : 1,
        paymentMethod,
        paymentStatus: "PAID",
      }),
    onSuccess: () => {
      toast.success("Subscription updated successfully");
      qc.invalidateQueries({ queryKey: ["branch-subscription", branchId] });
    },
  });

  const deactivateMutation = useMutation({
  mutationFn: () =>
    api.patch(`/superadmin/plans/branches/${branchId}/deactivate`),
  onSuccess: () => {
    toast.success("Subscription deactivated");
    qc.invalidateQueries({
      queryKey: ["branch-subscription", branchId],
    });
  },
  onError: (err: any) => {
    toast.error(err.response?.data?.error || "Failed to deactivate");
  },
});

const activateMutation = useMutation({
  mutationFn: () =>
    api.patch(`/superadmin/plans/branches/${branchId}/activate`),
  onSuccess: () => {
    toast.success("Subscription activated");
    qc.invalidateQueries({
      queryKey: ["branch-subscription", branchId],
    });
  },
  onError: (err: any) => {
    toast.error(err.response?.data?.error || "Failed to activate");
  },
});



  /* ---------- Guards ---------- */
  if (!token) return <div className="p-6">Unauthorized</div>;

  /* ---------- SUPERADMIN: Branch table ---------- */
  if (role === "superadmin" && !branchId) {
    return (
      <div className="p-6 max-w-6xl space-y-4">
        <h1 className="text-xl font-semibold">Select Branch</h1>

        <input
          className="border rounded px-3 py-2 w-full"
          placeholder="Search store or branch..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <Card className="p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Store</th>
                <th className="p-2 text-left">Branch</th>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Expiry</th>
              </tr>
            </thead>
            <tbody>
              {filteredBranches.map((b) => {
                const exp = getExpiryMeta(b.subscription?.endDate);
                return (
                  <tr
                    key={b.id}
                    className={`cursor-pointer hover:bg-gray-50 ${exp.className}`}
                    onClick={() => setBranchId(b.id)}
                  >
                    <td className="p-2">{b.store.name}</td>
                    <td className="p-2 font-medium">{b.name}</td>
                    <td className="p-2">
                      {b.subscription?.plan?.name ?? "—"}
                    </td>
                    <td className="p-2">{exp.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  /* ---------- MAIN SUBSCRIPTION VIEW ---------- */
  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={() => {
            if (role === "superadmin") {
                setBranchId(null); // back to branch table
            } else {
                window.history.back(); // admin → previous page
            }
            }}
        >
            <ArrowLeft size={24} />
        </Button>

        <h1 className="text-2xl font-semibold">
            Branch Subscription
        </h1>
        </div>



        {/* Current */}
        <Card className="p-4 space-y-2">
        {/* BRANCH HEADER */}
        {branchDetails && (
            <div className="border-b pb-2 mb-2">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">
                {branchDetails.name}
                {branchDetails.code && (
                    <span className="text-sm text-gray-500">
                    {" "}
                    ({branchDetails.code})
                    </span>
                )}
                </h2>
            </div>

            {branchDetails.phone && (
                <p className="text-sm text-gray-600">
                📞 {branchDetails.phone}
                </p>
            )}

            {branchDetails.address && (
                <p className="text-sm text-gray-600">
                📍 {branchDetails.address}
                </p>
            )}
            </div>
        )}

        {/* SUBSCRIPTION INFO */}
        {subscription ? (
        <>
            <div className="flex justify-between items-center font-semibold">
            <span>
                Current Plan: {subscription.plan.name}
            </span>

            <span
                className={
                subscription.status === "ACTIVE"
                    ? "text-green-600"
                    : "text-red-600"
                }
            >
                {subscription.status}
            </span>
            </div>

            <p className="text-sm text-gray-600">
            {new Date(subscription.startDate).toDateString()} →{" "}
            {new Date(subscription.endDate).toDateString()}
            </p>

            {/* ACTIONS */}
            <div className="pt-3">
            {subscription.status === "ACTIVE" && (
                <Button
                variant="destructive"
                disabled={deactivateMutation.isPending}
                onClick={() => {
                    if (
                    confirm(
                        "Are you sure you want to deactivate this subscription?"
                    )
                    ) {
                    deactivateMutation.mutate();
                    }
                }}
                >
                Deactivate Plan
                </Button>
            )}

            {subscription.status !== "ACTIVE" && (
                <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                disabled={activateMutation.isPending}
                onClick={() => {
                    if (
                    confirm(
                        "Are you sure you want to activate this subscription?"
                    )
                    ) {
                    activateMutation.mutate();
                    }
                }}
                >
                Activate Plan
                </Button>
            )}
            </div>

        </>
        ) : (
        <p className="text-sm text-gray-500">No active subscription</p>
        )}

        </Card>


      {/* Billing & Payment */}
      <Card className="p-4 space-y-3">
        <div className="flex gap-4">
          <select
            className="border rounded p-2"
            value={billing}
            onChange={(e) => setBilling(e.target.value as any)}
          >
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
          </select>

          <select
            className="border rounded p-2"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as any)}
          >
            <option value="ONLINE">Online</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="CASH">Cash</option>
          </select>
        </div>
      </Card>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isCurrent = subscription?.plan.id === plan.id;
          const price =
            billing === "YEARLY"
              ? plan.priceYearly ?? plan.priceMonthly * 12
              : plan.priceMonthly;

          return (
            <Card key={plan.id} className="p-4 space-y-2">
              <h3 className="font-bold">{plan.name}</h3>
              <p className="text-sm">₹{price}</p>

              <Button
                disabled={isCurrent || subscribeMutation.isPending}
                onClick={() => subscribeMutation.mutate(plan.id)}
                className="w-full"
              >
                {isCurrent ? "Current Plan" : "Subscribe"}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
