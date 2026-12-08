import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";
import LoginPage from "./pages/admin/LoginPage";
import Dashboard from "./pages/admin/Dashboard";
import StaffManagement from "./pages/admin/StaffManagement";
import StaffDashboard from "./pages/staff/Dashboard";
import SuperAdminDashboard from "./pages/superadmin/Dashboard";
import ServiceManagement from "./pages/admin/ServiceManagement";
import OrderManagement from "./pages/admin/OrderManagement";
import OrderCreate from "./pages/admin/OrderCreate";
import OrderView from "./pages/admin/OrderView";
import OrderAssign from "./pages/admin/OrderAssign";
import Billing from "./pages/admin/Billing";
import AdminLayout from "./layouts/AdminLayout";
import StaffLayout from "./layouts/StaffLayout";
import { parseJwt } from "./auth/token";
import AddStaff from "./pages/admin/AddStaff";
import GeneralSettings from "./pages/admin/settings/GeneralSettings";
import StoreSettings from "./pages/admin/settings/StoreSettings";
import ServiceMaster from "./pages/admin/ServiceMaster";
import VariantMaster from "./pages/admin/VariantMaster";
import OrderStatusBoard from "./pages/admin/OrderStatusBoard";
import InvoicePage from "./pages/admin/InvoicePage";
import OrderComplaintCreate from "./pages/admin/OrderComplaintCreate";
import ComplaintStatusBoard from "./pages/admin/complaintManagement";
import PaymentsPage from "./pages/admin/Payments";
import AnalyticsDashboard from "./pages/admin/AnalyticsDashboard";
import ReportsDashboard from "./pages/admin/ReportsDashboard";
import SuperAdminLayout from "./layouts/SuperAdminLayout";
import Stores from "./pages/superadmin/Stores";
import StoreDetails from "./pages/superadmin/StoreDetails";
import SubscriptionPlans from "./pages/superadmin/SubscriptionPlans";
import BranchSubscriptionPage from "./pages/superadmin/BranchSubscription";
import { SubscriptionBlockedModal } from "./components/subscriptionExpiry";
import { SessionExpiredModal } from "./components/SessionExpiredModal";
import BranchDetailsPage from "./pages/superadmin/BranchDetailsPage";


function useAuthToken(): string | null {
  return localStorage.getItem("authToken");
}


function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthToken();

  if (!token) {
    return <Navigate to="/store/login" replace />;
  }

  const claims = parseJwt(token);
  if (!claims) {
    localStorage.removeItem("authToken");
    return <Navigate to="/store/login" replace />;
  }

  return <>{children}</>;
}


function RequireRole({ role, children }: { role: string; children: React.ReactNode }) {
  const token = useAuthToken();
  if (!token) return <Navigate to="/store/login" replace />;
  const claims = parseJwt(token);
  if (!claims || claims.role !== role) return <Navigate to="/store/login" replace />;
  return <>{children}</>;
}

function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const token = useAuthToken();
  const location = useLocation();
  if (location.pathname === "/store/login" && token) {
    const claims = parseJwt(token);
    if (claims) {
      if (claims.role === "admin") return <Navigate to="/admin/dashboard" replace />;
      if (claims.role === "staff") return <Navigate to="/staff/dashboard" replace />;
      if (claims.role === "superadmin") return <Navigate to="/superadmin/stores" replace />;
    }
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
     <SubscriptionBlockedModal />
      <SessionExpiredModal />
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Navigate to="/store/login" replace />} />

          {/* Login */}
          <Route
            path="/store/login"
            element={
              <RedirectIfAuthed>
                <LoginPage />
              </RedirectIfAuthed>
            }
          />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <RequireRole role="admin">
                  <AdminLayout />
                </RequireRole>
              </ProtectedRoute>
            }
          >
            {/* Dashboard */}
            <Route index path="dashboard" element={<Dashboard />} />

            {/* Staff */}
            <Route path="staff" element={<StaffManagement />} />
            <Route path="AddStaff" element={<AddStaff />} />

            {/* Service Management */}
            <Route path="service" element={<ServiceManagement />} />
            <Route path="service/serviceMaster" element={<ServiceMaster />} />
            <Route path="service/variantMaster" element={<VariantMaster />} />

            {/* Orders + Billing */}
            <Route path="orders" element={<OrderManagement />} />
            <Route path="orders/complaint-management" element={<ComplaintStatusBoard />} />
            <Route path="orders/create" element={<OrderCreate />} />
            <Route path="orders/:id" element={<OrderView />} />
            <Route path="orders/:id/assign" element={<OrderAssign />} />
            <Route path="orders/status" element={<OrderStatusBoard />} />
            <Route path="orders/:id/complaint" element={<OrderComplaintCreate />} />
            <Route path="orders/payments" element={<PaymentsPage />} />

            <Route path="billing" element={<Billing />} />
            <Route path="billing/:id/invoice" element={<InvoicePage />} />

            <Route path="analytics" element={<AnalyticsDashboard />} />
            <Route path="reports" element={<ReportsDashboard />} />

            <Route path="settings/:branchId/general" element={<GeneralSettings />} />
            <Route path="settings/:branchId/store" element={<StoreSettings />} />
            

         </Route>

        {/* Super Admin */}
          <Route
            path="/superadmin"
            element={
              <ProtectedRoute>
                <RequireRole role="superadmin">
                  <SuperAdminLayout />
                </RequireRole>
              </ProtectedRoute>
            }
          >
            {/* Dashboard */}
            <Route path="dashboard" element={<SuperAdminDashboard />} />

            {/* Store */}
            <Route path="stores" element={<Stores />} />
            <Route path="stores/:storeId" element={<StoreDetails />} />
            <Route path="branches/:branchId" element={<BranchDetailsPage />} />

            {/* plans */}
            <Route path="plans" element={<SubscriptionPlans />} />
            <Route path="subscriptions" element={<BranchSubscriptionPage />} />

         </Route>


          {/* Staff */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute>
                <RequireRole role="staff">
                  <StaffLayout />
                </RequireRole>
              </ProtectedRoute>
            }
          >
          {/* Dashboard */}
            <Route path="dashboard" element={<StaffDashboard />} />
        
            {/* Orders + Billing */}
          
            <Route path="orders" element={<OrderManagement />} />
            <Route path="orders/complaint-management" element={<ComplaintStatusBoard />} />
            <Route path="orders/create" element={<OrderCreate />} />
            <Route path="orders/:id" element={<OrderView />} />
            <Route path="orders/:id/assign" element={<OrderAssign />} />
            <Route path="orders/status" element={<OrderStatusBoard />} />
            <Route path="orders/:id/complaint" element={<OrderComplaintCreate />} />
            <Route path="orders/payments" element={<PaymentsPage />} />

            <Route path="billing" element={<Billing />} />
            <Route path="billing/:id/invoice" element={<InvoicePage />} />
            </Route> 

          {/* Catch-all */}
          <Route path="*" element={<div style={{ padding: 24 }}>Not Found</div>} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
