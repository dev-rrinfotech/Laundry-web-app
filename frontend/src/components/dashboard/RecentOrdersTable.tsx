// components/dashboard/RecentOrdersTable.tsx
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";

  function formatStatus(status: string) {
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function RecentOrdersTable() {
  const navigate = useNavigate();
  
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const { data = [] } = useQuery({
    queryKey: ["recent-orders", 13],
    queryFn: () =>
      api
        .get("/admin/dashboard/recent-orders?limit=13")
        .then((r) => r.data),
  });

const handleOrderList = () => {
  if (!decoded?.role) return;

  if (["admin", "superadmin"].includes(decoded.role)) {
    navigate(`/admin/orders`);
    return;
  }

  if (decoded.role === "staff") {
    navigate(`/staff/orders`);
    return;
  }

  navigate("/");
};

const handleOrderView = (orderId: number) => {
  if (!decoded?.role) return;

  if (["admin", "superadmin"].includes(decoded.role)) {
    navigate(`/admin/orders/${orderId}`);
    return;
  }

  if (decoded.role === "staff") {
    navigate(`/staff/orders/${orderId}`);
    return;
  }

  navigate("/");
};


  return (
    <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">Recent Orders</h3>
        <button
          onClick={handleOrderList}
          className="text-sm text-blue-600 hover:underline"
        >
          View all
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-muted-foreground border-b">
              <th className="py-3 px-2 font-medium">Order</th>
              <th className="py-3 px-2 font-medium">Customer</th>
              <th className="py-3 px-2 font-medium">Status</th>
              <th className="py-3 px-2 font-medium text-right">
                Action
              </th>
            </tr>
          </thead>

          <tbody>
            {data.map((o: any) => (
              <tr
                key={o.id}
                className="border-b last:border-none hover:bg-muted/40 transition"
              >
                {/* Order Code */}
                <td className="py-3 px-2 font-medium">
                  {o.orderCode}
                </td>

                {/* Customer */}
                <td className="py-3 px-2">
                  {o.customer?.name || "—"}
                </td>

                {/* Status */}
                <td className="py-3 px-2">
                  <StatusBadge status={o.status} />
                </td>

                {/* Action */}
                <td className="py-3 px-2 text-right">
                  <button
                  onClick={() => handleOrderView(o.id)}
                    className="text-blue-600 hover:underline text-sm"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}

            {!data.length && (
              <tr>
                <td
                  colSpan={4}
                  className="py-6 text-center text-muted-foreground"
                >
                  No recent orders
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------------
   Status Badge (Reusable)
------------------------------------ */
function StatusBadge({ status }: { status: string }) {
  const base =
    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium";

  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    in_process: "bg-blue-100 text-blue-800",
    ready_for_delivery: "bg-indigo-100 text-indigo-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  return (
    <span className={`${base} ${colors[status] || "bg-gray-100 text-gray-800"}`}>
      {formatStatus(status)}
    </span>
  );
}

