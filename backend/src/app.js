import express from "express";
import cors from "cors";

// Routes
import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import branchRoutes from "./routes/branch.route.js";
import namePhoneOwnerRoutes from "./routes/namePhoneOwner.route.js";
import phoneNumberRoutes from "./routes/phoneNumber.route.js";
import voucherRoutes from "./routes/voucher.route.js";
import voucherRuntimeRoutes from "./routes/voucherRuntime.route.js";
import roleRoutes from "./routes/role.route.js";
import pricingRoutes from "./routes/pricing.route.js";
import packageRoutes from "./routes/package.route.js";
import topUpRoutes from "./routes/topUp.route.js";
import dashboardRoutes from "./routes/dashboard.route.js";
import reportRoutes from "./routes/report.route.js";

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://zavas.deltagrup.id",
];

const corsOptions = {
  origin: function (origin, callback) {
    // allow request tanpa origin (Postman/curl)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) return callback(null, true);

    return callback(new Error("Not allowed by CORS: " + origin));
  },
  credentials: true,
};

app.use(cors(corsOptions));

// ✅ preflight handler (AMAN, tidak bikin crash)
app.options(/.*/, cors(corsOptions));

app.use(express.json());

/**
 * ========================
 * HEALTH CHECK
 * ========================
 */
app.get("/", (req, res) => {
  res.json({ status: "OK", message: "Backend API is running" });
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

/**
 * ========================
 * API ROUTES
 * ========================
 */
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/name-phone-owners", namePhoneOwnerRoutes);
app.use("/api/phone-numbers", phoneNumberRoutes);

/**
 * ✅ Voucher CRUD for Web
 */
app.use("/api/vouchers", voucherRoutes);

/**
 * ✅ Voucher Runtime for Android legacy endpoints
 * POST /api/read/voucher
 * POST /api/use/voucher
 * POST /api/stop/voucher
 */
app.use("/api", voucherRuntimeRoutes);

app.use("/api/roles", roleRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/pricings", pricingRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/top-ups", topUpRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

/**
 * ========================
 * 404 HANDLER
 * ========================
 */
app.use((req, res) => {
  res.status(404).json({
    message: "Endpoint tidak ditemukan",
    path: req.originalUrl,
    method: req.method,
  });
});

/**
 * ========================
 * GLOBAL ERROR HANDLER
 * ========================
 */
app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err);
  res.status(err.status || 500).json({
    message: err.message || "Terjadi kesalahan server",
  });
});

export default app;