import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Eye, Download } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DatePicker } from "antd";
import type { Dayjs } from "dayjs";
import {useTax} from "../../hooks/useTax";
import {useCurrency} from "../../hooks/useCurrency";




export default function OrderList() {
  const navigate = useNavigate();
 

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";
  let decoded: any = null;

  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;
  const { data: taxData } = useTax(branchId, token);
  const { data: currency } = useCurrency(branchId, token);


  const [search, setSearch] = useState("");
  const [exportMode, setExportMode] = useState(false);
  const [loadingExport, setLoadingExport] = useState(false);
  const [exportDates, setExportDates] =
    useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10); 
  const [goToPage, setGoToPage] = useState("");



  // -----------------------------
  // Fetch Orders
  // -----------------------------
const { data: orders = [], isLoading } = useQuery({
  queryKey: ["ordersList", branchId],
  queryFn: async () => {
    const res = await api.get(`/admin/orders?branchId=${branchId}`);
    return addTotalsToOrders(res.data || [], taxData);
  },
  enabled: !!branchId,
});


const currencySymbol = currency?.currencySymbol || "₹";
// Format helper → always returns number with 2 decimals
function to2(n: number) {
  return Number(n.toFixed(2));
}

useEffect(() => {
  setPage(1);
}, [search]);


// -----------------------------
// LOCAL HELPER: Calculate totals (2-decimal precision)
// -----------------------------
function calculateOrderTotals(items: any[] = [], tax: any = {}) {
  const subtotalRaw = items.reduce((sum, item) => {
    const price = Number(item.price) || 0;
    const qty = Number(item.qty) || 0;
    return sum + price * qty;
  }, 0);

  const subtotal = to2(subtotalRaw);

  const cgstRaw = (tax?.cgstPercent ?? 0) * subtotal / 100;
  const sgstRaw = (tax?.sgstPercent ?? 0) * subtotal / 100;

  const cgst = to2(cgstRaw);
  const sgst = to2(sgstRaw);

  const grandTotal = to2(subtotal + cgst + sgst);

  return { subtotal, cgst, sgst, grandTotal };
}

// -----------------------------
// LOCAL HELPER: Normalize orders
// -----------------------------
function addTotalsToOrders(raw: any, tax: any) {
  // Always normalize to array
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.orders)
    ? raw.orders
    : Array.isArray(raw?.data)
    ? raw.data
    : [];

  return list.map((o: any) => {
    const totals = calculateOrderTotals(o.items || [], tax);
    return {
      ...o,
      subtotal: totals.subtotal,
      cgst: totals.cgst,
      sgst: totals.sgst,
      grandTotal: totals.grandTotal,
    };
  });
}

function handleGoToPage() {
  const p = Number(goToPage);

  if (!Number.isInteger(p)) return;

  if (p < 1) {
    setPage(1);
  } else if (p > totalPages) {
    setPage(totalPages);
  } else {
    setPage(p);
  }

  setGoToPage("");
}


const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function isWithinLast7Days(date?: string | Date | null) {
  if (!date) return false;
  const d = new Date(date).getTime();
  return Date.now() - d <= SEVEN_DAYS_MS;
}





const filtered = orders.filter((o: any) => {
 
  if (o.status === "cancelled") {
  
    if (!isWithinLast7Days(o.cancellationDate)) {
      return false;
    }
  }

  if (o.status === "delivered") {
    if (!isWithinLast7Days(o.updatedAt)) {
      return false;
    }
  }

  //  Search filter
  if (!search) return true;

  const q = search.toLowerCase();

  return (
    o.orderCode?.toString().includes(q) ||
    o.customer?.name?.toLowerCase().includes(q) ||
    o.customer?.phone?.includes(q) ||
    o.status?.toLowerCase().includes(q) ||
    o.paymentStatus?.toLowerCase().includes(q) ||
    o.complaints?.some((c: any) =>
      c.complaintCode?.toLowerCase().includes(q)
    )
  );
});




  const totalRecords = filtered.length;
  const totalPages = Math.ceil(totalRecords / pageSize);

  const paginatedOrders = filtered.slice(
    (page - 1) * pageSize,
    page * pageSize
  );


  const statusColor: Record<string, string> = {
    pending: "bg-yellow-200 text-yellow-800",
    PENDING: "bg-yellow-200 text-yellow-800",
    in_process: "bg-blue-200 text-blue-800",
    completed: "bg-green-200 text-green-800",
    cancelled: "bg-red-200 text-red-800",
    unpaid: "bg-yellow-200 text-yellow-800",
    SUCCESS: "bg-green-200 text-green-800",
    FAILED: "bg-red-200 text-red-800",
    delivered: "bg-green-200 text-green-800",
  };

  
const handleCreateOrder = () => {
  if (!decoded?.role) return;

  // admin & superadmin → admin console
  if (["admin", "superadmin"].includes(decoded.role)) {
    navigate("/admin/orders/create");
    return;
  }

  // staff → staff console
  if (decoded.role === "staff") {
    navigate("/staff/orders/create");
    return;
  }

  // fallback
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




  // -----------------------------
  // Export CSV
  // -----------------------------
  const handleExport = async () => {
    if (!branchId) return alert("Missing branchId");
    if (!exportDates?.[0] || !exportDates?.[1])
      return alert("Select date range");

    setLoadingExport(true);
    try {
      const start = exportDates[0].startOf("day").toISOString();
      const end = exportDates[1].endOf("day").toISOString();

      const res = await api.get(
        `/admin/orders/export/${branchId}?startDate=${start}&endDate=${end}`,
        { responseType: "blob" }
      );

      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `orders_${branchId}_${Date.now()}.csv`;
      link.click();
    } finally {
      setLoadingExport(false);
    }
  };

  function formatName(name: string) {
    return name
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/^\w/, (c) => c.toUpperCase());
  }


    function formatStatus(status: string) {
    return status
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/^\w/, (c) => c.toUpperCase());
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Orders Management</h1>

        <div className="flex gap-3">
          <Button size="sm" onClick={handleCreateOrder}>
            + Create Order
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExportMode((p) => !p)}
          >
            {exportMode ? "Close Export" : "Export"}
          </Button>
        </div>
      </div>

      {/* Export Panel */}
      {exportMode && (
        <Card className="p-5 shadow-md border border-gray-200">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Download className="w-4 h-4" /> Export Orders
          </h3>

          <div className="flex flex-wrap items-center gap-4">
            <DatePicker.RangePicker
              value={exportDates}
              onChange={(v) =>
                setExportDates(v as [Dayjs | null, Dayjs | null] | null)
              }
            />

            <Button size="sm" disabled={loadingExport} onClick={handleExport}>
              {loadingExport ? "Exporting..." : "Export CSV"}
            </Button>
          </div>
        </Card>
      )}

      {/* Search bar */}
      <Input
        placeholder="Search by Order ID / Name / Phone / Status / Created at / payment status / Complaint ID"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-lvh"
      />

      {/* Table */}
      <Card className="p-4 overflow-x-auto shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-gray-600">
              <th className="p-3 text-left">Order ID</th>
              <th className="p-3 text-left">Complaint ID</th>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Created</th>
               <th className="p-3 text-left">Total</th>
              <th className="p-3 text-left">Payment</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={6} className="text-center py-6">
                  Loading...
                </td>
              </tr>
            )}

            {!isLoading && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="text-center py-6 text-gray-500"
                >
                  No orders found
                </td>
              </tr>
            )}

            {paginatedOrders.map((o: any) => (
              <tr
                key={o.id}
                className="border-b hover:bg-gray-50 transition-all"
              >
                <td className="p-3 font-medium">{o.orderCode}</td>
                <td className="p-3">
                  {o.complaints?.length ? (
                    <div className="flex flex-wrap gap-1">
                      {o.complaints.map((c: any) => (
                        <span
                          key={c.id}
                          className={`px-2 py-0.5 text-xs rounded font-medium
                            ${
                              c.status === "RESOLVED"
                                ? "bg-green-100 text-green-700"
                                : c.status === "REJECTED"
                                ? "bg-gray-200 text-gray-700"
                                : "bg-red-100 text-red-700"
                            }
                          `}
                        >
                          {c.complaintCode}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400 text-xs">—</span>
                  )}
              </td>

                <td className="p-3">{formatName(o.customer?.name || "-")}</td>


                <td className="p-3">
                  <span
                    className={`px-2 py-1 text-xs rounded-full capitalize 
                    ${statusColor[o.status] || "bg-gray-200"}`}
                  >
                    {formatStatus(o.status)}
                  </span>
                </td>

                <td className="p-3">
                  {new Date(o.createdAt).toLocaleString()}
                </td>

                <td>{currencySymbol}{o.grandTotal}</td>

                <td className="p-3">
                  <span
                    className={`px-2 py-1 text-right text-xs rounded-full capitalize 
                    ${statusColor[o.paymentStatus] || "bg-gray-200"}`}
                  >
                    {formatStatus(o.paymentStatus)}
                  </span>
                </td>

                <td className="p-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOrderView(o.id)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
              
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-4 mt-4">

          {/* Records per page */}
          <div className="flex items-center gap-2 text-sm">
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border rounded px-2 py-1"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>records</span>
          </div>

          {/* Page info */}
          <div className="text-sm text-gray-600">
            Showing{" "}
            <b>{Math.min((page - 1) * pageSize + 1, totalRecords)}</b>–
            <b>{Math.min(page * pageSize, totalRecords)}</b> of{" "}
            <b>{totalRecords}</b>
          </div>

          {/* Go to page */}
          <div className="flex items-center gap-2 text-sm">
            <span>Go to</span>
            <Input
              type="number"
              min={1}
              max={totalPages}
              value={goToPage}
              onChange={(e) => setGoToPage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleGoToPage();
              }}
              className="w-20 text-center"
              placeholder="Page"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleGoToPage}
              disabled={!goToPage}
            >
              Go
            </Button>
          </div>

          {/* Page buttons */}
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </Button>

            {Array.from({ length: totalPages }).map((_, i) => {
              const p = i + 1;
              return (
                <Button
                  key={p}
                  size="sm"
                  variant={p === page ? "default" : "outline"}
                  onClick={() => setPage(p)}
                >
                  {p}
                </Button>
              );
            })}

            <Button
              size="sm"
              variant="outline"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
