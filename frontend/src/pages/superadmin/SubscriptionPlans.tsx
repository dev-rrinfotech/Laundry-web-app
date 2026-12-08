import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/index";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Switch } from "../../components/ui/switch";

type PlanFeatures = {
  pos: boolean;
  reports: boolean;
  analytics: boolean;
  multiBranch: boolean;
};

type Plan = {
  id: number;
  name: string;
  priceMonthly: number;
  priceYearly: number | null;
  maxUsers: number;
  maxOrders: number | null;
  features: PlanFeatures;
  isActive: boolean;
};

function PlanModal({
  plan,
  onClose,
}: {
  plan: Plan | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = Boolean(plan?.id);

  const [form, setForm] = useState({
    name: plan?.name ?? "",
    priceMonthly: plan?.priceMonthly ?? 0,
    priceYearly: plan?.priceYearly ?? null,
    maxUsers: plan?.maxUsers ?? 1,
    maxOrders: plan?.maxOrders ?? null,
    features: plan?.features ?? {
      pos: true,
      reports: true,
      analytics: false,
      multiBranch: false,
    },
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      isEdit
        ? api.put(`/superadmin/plans/subscription-plans/${plan!.id}`, form)
        : api.post(`/superadmin/plans/subscription-plans`, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subscription-plans"] });
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white p-5 rounded w-[420px] space-y-4">
        <h2 className="text-lg font-semibold">
          {isEdit ? "Edit Plan" : "Create Plan"}
        </h2>

        <input
          className="input"
          placeholder="Plan Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <input
          type="number"
          className="input"
          placeholder="Monthly Price"
          value={form.priceMonthly}
          onChange={(e) =>
            setForm({ ...form, priceMonthly: Number(e.target.value) })
          }
        />

        <input
          type="number"
          className="input"
          placeholder="Yearly Price (optional)"
          value={form.priceYearly ?? ""}
          onChange={(e) =>
            setForm({
              ...form,
              priceYearly: e.target.value
                ? Number(e.target.value)
                : null,
            })
          }
        />

        <input
          type="number"
          className="input"
          placeholder="Max Users"
          value={form.maxUsers}
          onChange={(e) =>
            setForm({ ...form, maxUsers: Number(e.target.value) })
          }
        />

        <input
          type="number"
          className="input"
          placeholder="Max Orders (blank = unlimited)"
          value={form.maxOrders ?? ""}
          onChange={(e) =>
            setForm({
              ...form,
              maxOrders: e.target.value
                ? Number(e.target.value)
                : null,
            })
          }
        />

        {/* FEATURES */}
        <div className="space-y-2">
          {Object.entries(form.features).map(([key, value]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={value}
                onChange={() =>
                  setForm({
                    ...form,
                    features: {
                      ...form.features,
                      [key]: !value,
                    },
                  })
                }
              />
              <span className="capitalize">{key}</span>
            </label>
          ))}
        </div>

        <div className="flex gap-2 pt-3">
          <Button
            className="w-full"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? "Saving..." : "Save"}
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={onClose}
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}


export default function SubscriptionPlans() {
  const qc = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  const { data: plans = [] } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: async () => {
      const res = await api.get("/superadmin/plans/subscription-plans");
      return res.data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) =>
      api.patch(`/superadmin/plans/subscription-plans/${id}/toggle`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["subscription-plans"] }),
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">Subscription Plans</h1>
        <Button onClick={() => setSelectedPlan({} as Plan)}>
          + Create Plan
        </Button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan: Plan) => (
          <Card key={plan.id} className="p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">{plan.name}</h2>
              <Switch
                checked={plan.isActive}
                onCheckedChange={() => toggleMutation.mutate(plan.id)}
              />
            </div>

            <div className="text-sm text-gray-600">
              <p>₹{plan.priceMonthly} / month</p>
              {plan.priceYearly && <p>₹{plan.priceYearly} / year</p>}
            </div>

            <div className="text-sm">
              <p>👥 Max Users: {plan.maxUsers}</p>
              <p>
                📦 Max Orders:{" "}
                {plan.maxOrders ? plan.maxOrders : "Unlimited"}
              </p>
            </div>

            <div className="border-t pt-2 space-y-1 text-sm">
              {Object.entries(plan.features).map(([key, enabled]) => (
                <div key={key} className="flex items-center gap-2">
                  <span>{enabled ? "✔" : "✖"}</span>
                  <span className="capitalize">{key}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-3">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setSelectedPlan(plan)}
              >
                Edit
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {selectedPlan && (
        <PlanModal
          plan={selectedPlan}
          onClose={() => setSelectedPlan(null)}
        />
      )}
    </div>
  );
}


