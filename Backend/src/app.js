const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");

const db = require("./config/db");
const swaggerDocument = require("./config/swagger");
const authRoutes = require("./routes/auth.routes");
const courseRoutes = require("./routes/course.routes");
const studentRoutes = require("./routes/student.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const notFoundMiddleware = require("./middleware/not-found.middleware");
const errorMiddleware = require("./middleware/error.middleware");

const app = express();
const publicDir = path.resolve(__dirname, "..", "public");

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  helmet({
    contentSecurityPolicy: false, // Allows Swagger UI and bundled assets cleanly
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Serve static frontend build from Backend/public
app.use(express.static(publicDir));

// API Routes
app.get("/api/health", async (req, res, next) => {
  try {
    await db.query("SELECT 1");
    res.json({
      success: true,
      message: "API and PostgreSQL database are healthy",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Return JSON 404 for unmatched API routes
app.use("/api/{*splat}", notFoundMiddleware);

// SPA fallback: serve index.html for client-side React Router routes
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) {
    return next();
  }
  const indexPath = path.join(publicDir, "index.html");
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return res.status(503).json({
    success: false,
    message: "Frontend build not found in Backend/public. Run 'npm run build' to generate it.",
  });
});

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
