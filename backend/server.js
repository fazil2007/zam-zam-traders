const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");
const { RequestError } = require("./transaction");
const rateLimit = require("./middleware/rateLimit");
const productRoutes = require("./routes/products");
const categoryRoutes = require("./routes/categories");
const orderRoutes = require("./routes/orders");
const inventoryRoutes = require("./routes/inventory");
const analyticsRoutes = require("./routes/analytics");
const authRoutes = require("./routes/auth");
const quotationRoutes = require("./routes/quotations");
const invoiceRoutes = require("./routes/invoices");
const customerRoutes = require("./routes/customers");
const paymentRoutes = require("./routes/payments");
const financialReportRoutes = require("./routes/financialReports");

const app = express();
app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header include server-to-server and local health checks.
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
}));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  next();
});
app.use(express.json({ limit: "1mb", strict: true }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

app.get("/", (_req, res) => res.json({ service: "Zam Zam Traders API", status: "running" }));
app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
app.get("/health/ready", (_req, res) => {
  db.query("SELECT 1 AS ready", (error) => {
    if (error) return res.status(503).json({ status: "not_ready", database: "unavailable" });
    return res.json({ status: "ready", database: "connected" });
  });
});

app.post("/api/auth/login", rateLimit({ max: 8, message: "Too many login attempts. Wait 15 minutes before trying again." }));
app.post("/api/orders/track", rateLimit({ max: 25 }));
app.post("/api/orders", rateLimit({ max: 20 }));
app.post("/api/quotations", rateLimit({ max: 20 }));

app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/quotations", quotationRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/financial-reports", financialReportRoutes);

app.use((req, res) => res.status(404).json({ message: "API route not found" }));
app.use((error, _req, res, _next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ message: error.message });
  if (error.message === "Origin is not allowed by CORS.") return res.status(403).json({ message: error.message });
  if (error.type === "entity.too.large") return res.status(413).json({ message: "Request body is too large." });
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) return res.status(400).json({ message: "Request body must contain valid JSON." });
  console.error("API error:", error.code || error.name);
  return res.status(500).json({ message: "An unexpected server error occurred." });
});

const PORT = Number(process.env.PORT) || 5000;
if (!require("./authConfig").secret) {
  console.warn("WARNING: Set JWT_SECRET to a random secret of at least 32 characters before production use.");
}
if (process.env.NODE_ENV === "production" && !allowedOrigins.length) {
  console.warn("WARNING: Set CORS_ORIGINS to the exact deployed frontend origin(s) in production.");
}

if (require.main === module) {
  app.listen(PORT, () => console.log(`Zam Zam Traders API listening on port ${PORT}`));
}

module.exports = app;
