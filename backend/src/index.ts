import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import adminAuthRoutes from "./routes/adminAuth";
import serviceRoutes from "./routes/ServiceRoutes";
import adminOrderRoutes from "./routes/adminorderRoutes";
import adminDashboardRoutes from "./routes/adminDashboardRoutes";
import staffRoutes from "./routes/staffManagementRoutes";
import billingRoutes from "./routes/billingRoutes";
import uploadRoutes from "./routes/uploadRoutes";
import path from "path";
import settingsRoutes from "./routes/settingsRoutes";
import serviceMasterRoutes from "./routes/serviceMasterRoutes";
import variantRoutes from "./routes/variantRoutes";
import customerRoutes from "./routes/customerRoutes";
import createOrderRoutes from "./routes/createOrder";
import printRouter from "./routes/printRouter";
import complaintRoutes from "./routes/complaintRoutes";
import bodyParser from "body-parser";
import paymentsRoutes from "./routes/paymentsRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import reportRoutes from "./routes/reportRoutes";
import storeRoutes from "./routes/storeRoutes";
import branchRoutes from "./routes/branchRoutes";
import superadminSubscriptionRoutes from "./routes/superadminSubscriptionRoutes";
import adminSubscriptionRoutes from "./routes/adminSubscriptionRoutes";


dotenv.config();

const app = express();

//  Middleware
app.use(cors());
app.use(express.json({ limit: "20mb" }));

//  BigInt-safe JSON output
app.use((req, res, next) => {
  const originalJson = res.json;
  res.json = (data) => {
    const safeData = JSON.parse(
      JSON.stringify(data, (_, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
    );
    return originalJson.call(res, safeData);
  };
  next();
});

app.use(bodyParser.json({ limit: "20mb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "20mb" }));

//  Routes
           
app.use("/admin/auth", adminAuthRoutes);    // Admin/staff signup/login
app.use("/services", serviceRoutes);        // Services management
app.use("/admin/orders", adminOrderRoutes); // Admin order actions
app.use("/admin/orders-create", createOrderRoutes); //order creation
app.use("/admin/dashboard", adminDashboardRoutes);  // Admin dashboard
app.use("/admin/staffManagement", staffRoutes);   //Staff management
app.use("/admin/billing", billingRoutes);   //billing
app.use("/upload", uploadRoutes);   //uploads
app.use("/uploads", express.static(path.join(__dirname, "../uploads"))); // uploads
app.use("/admin/settings", settingsRoutes);   //settings
app.use("/admin/service-master", serviceMasterRoutes);    //service master
app.use("/admin/variant-master", variantRoutes);    //variant master
app.use("/customers", customerRoutes);    //customer
app.use("/print",printRouter);    //printer
app.use("/admin/complaints",complaintRoutes);   //complaints
app.use("/admin/payments", paymentsRoutes);   //payments
app.use("/admin/analytics", analyticsRoutes);   //analytics
app.use("/admin/reports", reportRoutes);    //reports
app.use("/superadmin/stores", storeRoutes);   //store creation - super admin
app.use("/superadmin/branches", branchRoutes);    //branch creation -super admin
app.use("/superadmin/plans", superadminSubscriptionRoutes);   //subscriptions plan - super admin
app.use("/admin/plans", adminSubscriptionRoutes);   //admin subscription







//  Server start
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));

export default app;
