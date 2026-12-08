import { useState } from "react";
import {
  FileText,
  FileBarChart,
  Receipt,
  CreditCard,
  Users,
  ClipboardList,
  Ban,
  Layers,
} from "lucide-react";

import { Card } from "../../components/ui/card";
import { ReportModal } from "../../components/ReportModal";
import { api } from "../../api"; 

/* -------------------------------------------------------------------------- */
/* REPORT DEFINITIONS                                                         */
/* -------------------------------------------------------------------------- */
const REPORTS = [
  { key: "sales", title: "Sales Report", icon: FileBarChart },
  { key: "tax", title: "GST / Tax Report", icon: Receipt },
  { key: "payments", title: "Payment Report", icon: CreditCard },
  //{ key: "orders", title: "Order Report", icon: ClipboardList },
  { key: "orders-all", title: "All Orders Report", icon: Layers },
  { key: "customers", title: "Customer Report", icon: Users },
 // { key: "customers-purchased", title: "Customer Purchase Report", icon: Users },
  { key: "cancellations", title: "Order Cancellation Report", icon: Ban },
  { key: "credit-payments", title: "Credit Payment Report", icon: CreditCard },
];

export default function ReportsDashboard() {
  const [active, setActive] = useState<any>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchReport() {
    if (!active) return;

    setLoading(true);
    try {
      const res = await api.get(`/admin/reports/${active.key}`, {
        params: { from: fromDate, to: toDate },
      });
      setData(res.data || []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* HEADER */}
      <div className="flex items-center gap-2">
        <FileText className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-semibold">Reports</h1>
      </div>

      {/* REPORT GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORTS.map((r) => (
          <Card
            key={r.key}
            onClick={() => {
              setActive(r);
              setData([]);
            }}
            className="
              p-5 cursor-pointer
              hover:shadow-xl hover:-translate-y-1
              transition-all duration-300
            "
          >
            <div className="flex items-start gap-4">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <r.icon className="w-5 h-5" />
              </div>

              <div>
                <h3 className="text-sm font-semibold">{r.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Click to view & export
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* REPORT MODAL */}
      <ReportModal
        open={!!active}
        title={active?.title}
        reportKey={active?.key}
        data={data}
        fromDate={fromDate}
        toDate={toDate}
        setFromDate={setFromDate}
        setToDate={setToDate}
        onFetch={fetchReport}
        onClose={() => setActive(null)}
        loading={loading}
      />
    </div>
  );
}
