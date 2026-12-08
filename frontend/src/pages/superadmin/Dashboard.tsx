import { KpiCards } from "../../components/dashboard/KpiCards";
import OrdersStatusPie from "../../components/dashboard/OrdersStatusPie";
import ComplaintsStatusPie  from "../../components/dashboard/ComplaintsStatusPie";
import OrdersTrendLine from "../../components/dashboard/OrdersTrendLine";
import { RecentOrdersTable } from "../../components/dashboard/RecentOrdersTable";
import RevenueTrendLine from "../../components/dashboard/RevenueTrendLine";

export default function SuperAdminDashboard() {
  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="space-y-6">
        {/* Row 1 */}
        <KpiCards />

        {/* Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* LEFT: Recent Orders (full height) */}
          <div className="h-full">
            <RecentOrdersTable />
          </div>

          {/* RIGHT: Two Pie Charts (equal height) */}
          <div className="grid grid-rows-2 gap-6 h-full">
            <div className="h-full">
              <OrdersStatusPie />
            </div>
            <div className="h-full">
              <ComplaintsStatusPie />
            </div>
          </div>
        </div>

        {/* Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OrdersTrendLine />
        <RevenueTrendLine />
      </div>
      </div>
    </div>
  );
}

