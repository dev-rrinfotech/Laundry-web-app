import OrdersStatusPie from "../../components/dashboard/OrdersStatusPie";
import ComplaintsStatusPie from "../../components/dashboard/ComplaintsStatusPie";
import RevenueTrendLine from "../../components/dashboard/RevenueTrendLine";
import OrderTrendLine from "../../components/dashboard/OrdersTrendLine";
import PaymentMethodDonut from "../../components/analytics/PaymentMethodDonut";
import RevenueByServiceBar from "../../components/analytics/RevenueByServiceBar";
import PeakHoursChart from "../../components/analytics/PeakHoursChart";
import CustomerRetentionPie from "../../components/analytics/CustomerRetentionPie";
import StaffPerformanceBar from "../../components/analytics/StaffPerformanceBar";
import BranchComparisonChart from "../../components/analytics/BranchComparisonChart";
import { BarChart3 } from "lucide-react";
import CancellationsTrendLine from "../../components/analytics/CancellationsTrendLine";
import CancellationReasonBarChart from "../../components/analytics/CancellationReasonBarChart";

/* -------------------------------------------------------------------------- */
/* AUTH HELPER                                                                 */
/* -------------------------------------------------------------------------- */
function useAuth() {
  const token = localStorage.getItem("authToken");
  if (!token) return null;
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* DASHBOARD                                                                   */
/* -------------------------------------------------------------------------- */
export default function AnalyticsDashboard() {
  const auth = useAuth();

  const isHeadAdmin =
    auth?.role === "superadmin";


  return (
    <div className="p-6 space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* HEADER                                                             */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-semibold">
            Analytics Dashboard
          </h1>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* TRENDS                                                             */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 auto-rows-[380px]">
        <OrderTrendLine/>
        <RevenueTrendLine />
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* STATUS & PAYMENTS                                                   */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4 auto-rows-[360px]">
        <OrdersStatusPie/>
        <ComplaintsStatusPie/>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* REVENUE & OPERATIONS                                                */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 auto-rows-[380px]">
        <CancellationsTrendLine />
        <CancellationReasonBarChart  />
      </div>



      {/* ------------------------------------------------------------------ */}
      {/* REVENUE & OPERATIONS                                                */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 auto-rows-[380px]">
        <RevenueByServiceBar />
        <PeakHoursChart  />
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* PEOPLE                                                             */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 auto-rows-[360px]">
        <CustomerRetentionPie />
        <PaymentMethodDonut />
  
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* ADMIN ONLY                                                         */}
      {/* ------------------------------------------------------------------ */}
      {isHeadAdmin && (
        <div className="grid grid-cols-1 auto-rows-[380px]">
          <StaffPerformanceBar />
          <BranchComparisonChart/>
        </div>
      )}
    </div>
  );
}
