// src/layouts/SuperAdminLayout.tsx

import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import {
  LayoutDashboard,
  Store,
  CreditCard,
  LogOut,
  Layers,
} from "lucide-react";

export default function SuperAdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isCollapsed, setIsCollapsed] = useState(true);

  const logout = () => {
    localStorage.removeItem("authToken");
    navigate("/store/login", { replace: true });
  };

  const isActive = (path: string) => location.pathname.startsWith(path);

  const SidebarLink = ({ name, path, icon: Icon }: any) => (
    <motion.div whileHover={{ x: isCollapsed ? 0 : 6 }}>
      <Link
        to={path}
        className={`flex items-center gap-3 px-4 py-3 rounded-md border
        dark:border-gray-800 transition-all
        ${
          isActive(path)
            ? "bg-gray-200 dark:bg-gray-800 font-medium"
            : "hover:bg-gray-100 dark:hover:bg-gray-800"
        }`}
      >
        <Icon className="w-5 h-5" />
        <span className={isCollapsed ? "hidden" : "inline"}>{name}</span>
      </Link>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex">

      {/* ================= SIDEBAR ================= */}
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
        onMouseLeave={() => setIsCollapsed(true)}
      >

        {/* BRAND */}
        <div className="h-20 flex items-center justify-center border-b dark:border-gray-800">
          <AnimatePresence mode="wait">
            {isCollapsed ? (
              <motion.img
                key="collapsed"
                src="/logo.png"
                className="w-10 h-10"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
              />
            ) : (
              <motion.div
                key="expanded"
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <img src="/logo.png" className="w-10 h-10" />
                <div>
                  <div className="text-xl font-semibold text-blue-600">
                    Laundry Hive
                  </div>
                  <div className="text-xs text-gray-500">
                    Super Admin
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* MENU */}
        <nav className="flex-1 px-2 py-4 space-y-2 text-sm">

          {/*<SidebarLink
            name="Dashboard"
            path="/superadmin/dashboard"
            icon={LayoutDashboard}
          />*/}

          <SidebarLink
            name="Stores"
            path="/superadmin/stores"
            icon={Store}
          />


          <SidebarLink
            name="Subscription Plans"
            path="/superadmin/plans"
            icon={Layers}
          />

          <SidebarLink
            name="Branch Subscriptions"
            path="/superadmin/subscriptions"
            icon={CreditCard}
          />

        </nav>

        {/* LOGOUT */}
        <div className="p-4 border-t dark:border-gray-800">
          <motion.button
            onClick={() => {
              if (confirm("Logout from Super Admin?")) logout();
            }}
            whileHover={{ scale: 1.05, x: isCollapsed ? 0 : 4 }}
            whileTap={{ scale: 0.95 }}
            className="w-full flex items-center gap-2 px-4 py-3
            border border-gray-400 dark:border-gray-600
            rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <LogOut className="w-5 h-5" />
            <span className={isCollapsed ? "hidden" : "inline"}>Logout</span>
          </motion.button>
        </div>
      </aside>

      {/* ================= MAIN ================= */}
      <main
        className={`flex-1 ${isCollapsed ? "ml-20" : "ml-64"} transition-all duration-300`}
      >
        <div className="min-h-screen p-6 bg-white dark:bg-gray-950">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
