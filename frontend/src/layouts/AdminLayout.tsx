// src/layouts/AdminLayout.tsx

import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";


import {
  LayoutDashboard,
  Users,
  Layers,
  ClipboardList,
  Receipt,
  BarChart,
  Settings,
  LogOut,
  AlertCircle,
  TrendingUp,
  Cog,
  Store,
  DollarSignIcon,
  ChartAreaIcon,
} from "lucide-react";

import { parseJwt } from "../auth/token";


export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const token = localStorage.getItem("authToken") || "";
  const decoded = token ? parseJwt(token) : null;
  const branchId = decoded?.branchId;

  const [isCollapsed, setIsCollapsed] = useState(true);
  const [serviceMenuOpen, setServiceMenuOpen] = useState(false);
  const [ordersMenuOpen, setOrdersMenuOpen] = useState(false);
  const [reportsMenuOpen, setReportsMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const logout = () => {
    localStorage.removeItem("authToken");
    navigate("/store/login", { replace: true });
  };


  /** UTILITY: Detect active route */
  const isActive = (path: string) => location.pathname.startsWith(path);

  /** COMMON MENU COMPONENT */
  const SidebarLink = ({ item }: any) => {
    const Icon = item.icon;
    return (
      <motion.div whileHover={{ x: isCollapsed ? 0 : 6 }} key={item.name}>
        <Link
          to={item.path}
          className={`flex items-center gap-3 px-4 py-3 rounded-md border 
          dark:border-gray-800 transition-all
          ${isActive(item.path)
              ? "bg-gray-200 dark:bg-gray-800 font-medium"
              : "hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
        >
          <Icon className="w-5 h-5" />

          {/* TEXT HIDDEN WHEN COLLAPSED */}
          <span className={`${isCollapsed ? "hidden" : "inline"}`}>
            {item.name}
          </span>
        </Link>
      </motion.div>
    );
  };

  return (
    
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex">

      {/* ===========================
          SIDEBAR
      ============================ */}
      <aside
        className={`
          hidden md:flex flex-col
          ${isCollapsed ? "w-20" : "w-64"}
          bg-white dark:bg-gray-900 
          border-r border-gray-200 dark:border-gray-800
          fixed top-0 left-0 h-full z-50 
          transition-all duration-300
        `}
        onMouseEnter={() => setIsCollapsed(false)}
        onMouseLeave={() => {
          setIsCollapsed(true);
          setServiceMenuOpen(false);
          setOrdersMenuOpen(false);
          setSettingsOpen(false);
        }}
      >

        {/* BRAND */}
        <div
          className={`
            h-20 flex items-center justify-center 
            border-b border-gray-200 dark:border-gray-800 
            transition-all duration-300
            px-2
          `}
        >
          <AnimatePresence mode="wait">
            {isCollapsed ? (
              /* COLLAPSED → Only Logo */
              <motion.img
                key="logo-collapsed"
                src="/logo.png"
                alt="Logo"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.25 }}
                className="w-10 h-10 object-contain"
              />
            ) : (
              /* EXPANDED → Logo + Text */
              <motion.div
                key="logo-expanded"
                className="flex items-center gap-3"
                initial={{ opacity: 0, scale: 0.95, x: -5 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95, x: -5 }}
                transition={{ duration: 0.25 }}
              >
                {/* Logo */}
                <img
                  src="/logo.png"
                  alt="Logo"
                  className="w-10 h-10 object-contain"
                />

                {/* Text */}
                <div className="flex flex-col leading-tight">
                  <span className="text-xl font-semibold text-blue-600">
                    Laundry Hive
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Admin Panel
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>



        {/* MENU SECTION */}
        <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-2 text-sm">

          {/* 1. DASHBOARD */}
          <SidebarLink
            item={{ name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard }}
          />

          {/* 2. STAFF MANAGEMENT */}
          <SidebarLink
            item={{ name: "Staff Management", path: "/admin/staff", icon: Users }}
          />

          {/* 3. SERVICE MANAGEMENT (Accordion) */}
          <div>
            <motion.button
              whileHover={{ x: isCollapsed ? 0 : 6 }}
              onClick={() => !isCollapsed && setServiceMenuOpen(!serviceMenuOpen)}
              className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-md border
              dark:border-gray-800 transition-all
              ${isActive("/admin/service")
                ? "bg-gray-200 dark:bg-gray-800 font-medium"
                : "hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              <Layers className="w-5 h-5" />
              <span className={`${isCollapsed ? "hidden" : "inline"}`}>
                Service Management
              </span>
            </motion.button>

            <motion.div
              initial={false}
              animate={{
                height: !isCollapsed && serviceMenuOpen ? "auto" : 0,
                opacity: !isCollapsed && serviceMenuOpen ? 1 : 0,
              }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden ml-10 space-y-1"
            >
              <Link to="/admin/service"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
                <ClipboardList className="w-4 h-4" /> Services
              </Link>

              <Link to="/admin/service/serviceMaster"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
                <Layers className="w-4 h-4" /> Service Master
              </Link>

              <Link to="/admin/service/variantMaster"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
                <Cog className="w-4 h-4" /> Variant Master
              </Link>
            </motion.div>
          </div>

          {/* 4. ORDER MANAGEMENT (Accordion) */}
          <div>
            <motion.button
              whileHover={{ x: isCollapsed ? 0 : 6 }}
              onClick={() => !isCollapsed && setOrdersMenuOpen(!ordersMenuOpen)}
              className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-md border
              dark:border-gray-800 transition-all
              ${isActive("/admin/orders")
                ? "bg-gray-200 dark:bg-gray-800 font-medium"
                : "hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              <ClipboardList className="w-5 h-5" />
              <span className={`${isCollapsed ? "hidden" : "inline"}`}>
                Order Management
              </span>
            </motion.button>

            <motion.div
              initial={false}
              animate={{
                height: !isCollapsed && ordersMenuOpen ? "auto" : 0,
                opacity: !isCollapsed && ordersMenuOpen ? 1 : 0,
              }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden ml-10 space-y-1"
            >
              <Link to="/admin/orders"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
                <ClipboardList className="w-4 h-4" /> Orders
              </Link>

              <Link to="/admin/orders/status"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
                <Layers className="w-4 h-4" /> Status Board
              </Link>

              <Link to="/admin/orders/complaint-management"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
              <AlertCircle className="w-4 h-4" /> Complaints
              </Link>

              <Link to="/admin/orders/payments"
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-200 dark:hover:bg-gray-800">
              <DollarSignIcon className="w-4 h-4" /> Payments
              </Link>
            </motion.div>
          </div>

          {/* 5. BILLING */}
          <SidebarLink
            item={{ name: "Billing", path: "/admin/billing", icon: Receipt }}
          />

          {/* 6. REPORTS */}
          
            <motion.button
              whileHover={{ x: isCollapsed ? 0 : 6 }}
              onClick={() => !isCollapsed && setReportsMenuOpen(!reportsMenuOpen)}
              className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-md border
              dark:border-gray-800 transition-all
                ? "bg-gray-200 dark:bg-gray-800 font-medium"
                : "hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              <TrendingUp className="w-5 h-5" />
              <span className={`${isCollapsed ? "hidden" : "inline"}`}>Analytics</span>
            </motion.button>

            <motion.div
              initial={false}
              animate={{
                height: !isCollapsed && reportsMenuOpen ? "auto" : 0,
                opacity: !isCollapsed && reportsMenuOpen ? 1 : 0,
              }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden ml-10 mt-1 space-y-1"
            >
              <Link to={`/admin/analytics`}
                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-800">
                <ChartAreaIcon className="w-4 h-4" /> Dashboard
              </Link>

              <Link to={`/admin/reports`}
                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-800">
                <BarChart className="w-4 h-4" /> Reports
              </Link>
            </motion.div>


          {/* 7. SETTINGS (at bottom) */}
          <div className="pt-4 border-t border-gray-300 dark:border-gray-700">
            <motion.button
              whileHover={{ x: isCollapsed ? 0 : 6 }}
              onClick={() => !isCollapsed && setSettingsOpen(!settingsOpen)}
              className="flex items-center gap-3 w-full text-left px-4 py-3 rounded-md border-y
              border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
            >
              <Settings className="w-5 h-5" />
              <span className={`${isCollapsed ? "hidden" : "inline"}`}>Settings</span>
            </motion.button>

            <motion.div
              initial={false}
              animate={{
                height: !isCollapsed && settingsOpen ? "auto" : 0,
                opacity: !isCollapsed && settingsOpen ? 1 : 0,
              }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden ml-10 mt-1 space-y-1"
            >
              <Link to={`/admin/settings/${branchId}/general`}
                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-800">
                <Cog className="w-4 h-4" /> General Settings
              </Link>

              <Link to={`/admin/settings/${branchId}/store`}
                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-800">
                <Store className="w-4 h-4" /> Store Info
              </Link>
            </motion.div>
          </div>

        </nav>


        {/* LOGOUT BUTTON */}
        <div className="p-4 border-t border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900">
          <motion.button
            onClick={() => {
              if (window.confirm("Are you sure you want to logout?")) {
                logout();
              }
            }}
            whileHover={{ scale: 1.05, x: isCollapsed ? 0 : 4 }}
            whileTap={{ scale: 0.95 }}
            className="w-full flex items-center gap-2 px-4 py-3 
            border border-gray-400 dark:border-gray-600 
            text-gray-700 dark:text-gray-200 rounded-md 
            hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className={`${isCollapsed ? "hidden" : "inline"}`}>Logout</span>
          </motion.button>
        </div>
      </aside>

      {/* ===========================
          MAIN CONTENT
      ============================ */}
      <main className={`flex-1 flex flex-col ${isCollapsed ? "ml-20" : "ml-64"} transition-all duration-300`}>
        <div className="flex-1 overflow-y-auto p-6 bg-white">
          <Outlet />
        </div>
      </main>
      

    </div>
  );
}
