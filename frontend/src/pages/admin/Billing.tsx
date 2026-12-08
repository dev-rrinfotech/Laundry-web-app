import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Eye, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Billing() {
  const navigate = useNavigate();

  // ----------------------------------
  // TOKEN / BRANCH
  // ----------------------------------
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;

  // ----------------------------------
  // COMMON SEARCH
  // ----------------------------------
  const [search, setSearch] = useState("");

  // ----------------------------------
  // READY PAGINATION
  // ----------------------------------
  const [readyPage, setReadyPage] = useState(1);
  const [readyPageSize, setReadyPageSize] = useState(10);
  const [readyGoTo, setReadyGoTo] = useState("");

  // ----------------------------------
  // COMPLETED PAGINATION
  // ----------------------------------
  const [completedPage, setCompletedPage] = useState(1);
  const [completedPageSize, setCompletedPageSize] = useState(5);
  const [completedGoTo, setCompletedGoTo] = useState("");

  // ----------------------------------
  // FETCH ORDERS
  // ----------------------------------
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["billing-orders", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const r = await api.get(`/admin/orders?branchId=${branchId}`);
      return r.data || [];
    },
  });

  // Reset pagination on search
  useEffect(() => {
    setReadyPage(1);
    setCompletedPage(1);
  }, [search]);

  // ----------------------------------
  // FILTER
  // ----------------------------------
  const filtered = orders.filter((o: any) => {
    if (!search) return true;
    return (
      o.orderCode?.toString().includes(search) ||
      o.customer?.name?.toLowerCase().includes(search.toLowerCase())
    );
  });

  // ----------------------------------
  // READY FOR DELIVERY
  // ----------------------------------
  const readyAll = filtered.filter(
    (o: any) => o.status === "ready_for_delivery"
  );

  const readyTotal = readyAll.length;
  const readyTotalPages = Math.ceil(readyTotal / readyPageSize);

  const readyOrders = readyAll.slice(
    (readyPage - 1) * readyPageSize,
    readyPage * readyPageSize
  );

  function handleReadyGoTo() {
    const p = Number(readyGoTo);
    if (!Number.isInteger(p)) return;
    setReadyPage(Math.min(Math.max(p, 1), readyTotalPages));
    setReadyGoTo("");
  }

  // ----------------------------------
  // COMPLETED
  // ----------------------------------
  const completedAll = filtered.filter(
    (o: any) => o.status === "delivered"
  );

  const completedTotal = completedAll.length;
  const completedTotalPages = Math.ceil(
    completedTotal / completedPageSize
  );

  const completedOrders = completedAll.slice(
    (completedPage - 1) * completedPageSize,
    completedPage * completedPageSize
  );

  function handleCompletedGoTo() {
    const p = Number(completedGoTo);
    if (!Number.isInteger(p)) return;
    setCompletedPage(Math.min(Math.max(p, 1), completedTotalPages));
    setCompletedGoTo("");
  }

  const getMakeInvoicePath = (role?: string, orderId?: number) => {
  if (!orderId) return "/";

  // admin & superadmin
  if (["admin", "superadmin"].includes(role || "")) {
    return `/admin/billing/${orderId}/invoice`;
  }

  // staff
  if (role === "staff") {
    return `/staff/billing/${orderId}/invoice`;
  }

  return "/";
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

  // ----------------------------------
  // RENDER
  // ----------------------------------
  return (
    <div className="space-y-4">

      <h1 className="text-2xl font-bold">Billing</h1>

      {/* COMMON SEARCH */}
      
        <Input
          placeholder="Search by Order ID or Customer name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
      

      {/* SPLIT VIEW */}
      <div className="grid grid-cols-12 gap-4">

        {/* LEFT — READY */}
        <Card className="col-span-6 p-4">
          <h2 className="text-lg font-semibold mb-3">
            Ready for Delivery
          </h2>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-gray-600">
                <th className="p-2 text-left">Order</th>
                <th className="p-2 text-center">Customer</th>              
                <th className="p-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={4} className="text-center py-4">Loading…</td>
                </tr>
              )}

              {!isLoading && readyOrders.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-4 text-gray-500">
                    No orders ready for billing
                  </td>
                </tr>
              )}

              {readyOrders.map((o: any) => (
              <tr key={o.id} className="border-b hover:bg-gray-50">
                <td className="p-2 font-medium text-left">
                  #{o.orderCode}
                </td>

                <td className="p-2 text-center">
                  {o.customer?.name}
                </td>

                <td className="p-2 text-right">
                  <Button
                    size="sm"
                    onClick={() => navigate(getMakeInvoicePath(decoded?.role, o.id))}
                  >
                    <FileText className="w-4 h-4 mr-1" />
                    Make Invoice
                  </Button>
                </td>
              </tr>
              ))}
            </tbody>
          </table>

          {/* READY PAGINATION */}
          {readyTotalPages > 1 && (
            <div className="flex items-center justify-between mt-3 text-sm">
              <span>
                {(readyPage - 1) * readyPageSize + 1}–
                {Math.min(readyPage * readyPageSize, readyTotal)} of{" "}
                {readyTotal}
              </span>
              {/* READY PAGE SIZE */}
              <div className="flex items-center gap-2 text-sm mb-2">
                <span>Show</span>
                <select
                  value={readyPageSize}
                  onChange={(e) => {
                    setReadyPageSize(Number(e.target.value));
                    setReadyPage(1);
                  }}
                  className="border rounded px-2 py-1"
                >
                  {[5, 10, 20, 50].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span>records</span>
              </div>


              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={readyPage === 1}
                  onClick={() => setReadyPage(p => p - 1)}
                >
                  Prev
                </Button>

                <Input
                  className="w-16 text-center"
                  placeholder="Page"
                  value={readyGoTo}
                  onChange={(e) => setReadyGoTo(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleReadyGoTo()}
                />

                <Button size="sm" variant="outline" onClick={handleReadyGoTo}>
                  Go
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={readyPage === readyTotalPages}
                  onClick={() => setReadyPage(p => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* RIGHT — COMPLETED */}
        <Card className="col-span-6 p-4">
          <h2 className="text-lg font-semibold mb-3">
            Completed Orders
          </h2>

          <div className="space-y-2">
            {completedOrders.length === 0 && (
              <p className="text-sm text-gray-500">No completed invoices</p>
            )}

            {completedOrders.map((o: any) => (
              <div
                key={o.id}
                className="flex items-center justify-between border rounded p-2 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium text-sm">#{o.orderCode}</p>
                  <p className="text-xs text-gray-500">
                    {o.customer?.name}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOrderView(o.id)}
                >
                  <Eye className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* COMPLETED PAGINATION */}


          {completedTotalPages > 1 && (
            <div className="flex items-center justify-between mt-3 text-sm">
              <span>
                {(completedPage - 1) * completedPageSize + 1}–
                {Math.min(completedPage * completedPageSize, completedTotal)} of{" "}
                {completedTotal}
              </span>

              {/* COMPLETED PAGE SIZE */}
              <div className="flex items-center gap-2 text-sm mb-2">
                <span>Show</span>
                <select
                  value={completedPageSize}
                  onChange={(e) => {
                    setCompletedPageSize(Number(e.target.value));
                    setCompletedPage(1);
                  }}
                  className="border rounded px-2 py-1"
                >
                  {[5, 10, 20].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span>records</span>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={completedPage === 1}
                  onClick={() => setCompletedPage(p => p - 1)}
                >
                  Prev
                </Button>

                <Input
                  className="w-16 text-center"
                  placeholder="Page"
                  value={completedGoTo}
                  onChange={(e) => setCompletedGoTo(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && handleCompletedGoTo()
                  }
                />

                <Button size="sm" variant="outline" onClick={handleCompletedGoTo}>
                  Go
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={completedPage === completedTotalPages}
                  onClick={() => setCompletedPage(p => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
