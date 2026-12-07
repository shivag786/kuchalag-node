const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const cors = require("cors");
const hpp = require("hpp");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const morgan = require("morgan");
const path = require("path");

// const validateRequestBody = require("./middleware/validateRequestBody");
const errorHandler = require("./middleware/globalErrorHandler");

const adminRoutes = require("./routes/adminRoutes/index");
const userRoutes = require("./routes/userRoutes/index");

const envSecrets = require("./config/index");
const { UPLOAD_DIR } = require("./config/uploads");

const app = express();

/* ---------------------------------------------------
   BASIC APP CONFIG
--------------------------------------------------- */
// app.set("trust proxy", 1);
// app.disable("x-powered-by");

/* ---------------------------------------------------
   SECURITY HEADERS (FIXED CSP)
--------------------------------------------------- */
// app.use(
//   helmet({
//     contentSecurityPolicy: {
//       directives: {
//         defaultSrc: ["'self'"],
//         scriptSrc: [
//           "'self'",
//           "'unsafe-inline'",
//           "https://cdnjs.cloudflare.com",
//           "https://code.jquery.com",
//         ],
//         styleSrc: [
//           "'self'",
//           "'unsafe-inline'",
//           "https://fonts.googleapis.com",
//           "https://cdnjs.cloudflare.com",
//         ],
//         fontSrc: [
//           "'self'",
//           "https://fonts.gstatic.com",
//           "https://cdnjs.cloudflare.com",
//         ],
//         imgSrc: ["'self'", "data:", "https:"],
//         connectSrc: ["'self'", "http:", "https:"],
//       },
//     },
//     frameguard: { action: "deny" },
//     referrerPolicy: { policy: "no-referrer" },
//     hsts: envSecrets.ENABLE_HSTS
//       ? {
//           maxAge: 15552000,
//           includeSubDomains: true,
//           preload: true,
//         }
//       : false,
//   })
// );

/* ---------------------------------------------------
   HTTPS REDIRECT (ONLY IF ENABLED)
--------------------------------------------------- */
// if (envSecrets.NODE_ENV === "production" && envSecrets.ENFORCE_HTTPS) {
//   app.use((req, res, next) => {
//     if (req.secure || req.headers["x-forwarded-proto"] === "https") {
//       return next();
//     }
//     res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
//   });
// }

/* ---------------------------------------------------
   CORS CONFIG
--------------------------------------------------- */
// Tolerate values pasted with quotes, spaces or a trailing slash,
// e.g. "https://a.com/, https://b.com"
const normalizeOrigin = (o) =>
  o.trim().replace(/^["']+|["']+$/g, "").trim().replace(/\/+$/, "").toLowerCase();

const allowedOrigins = envSecrets.CORS_ORIGIN.split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

console.log(`CORS allowed origins (NODE_ENV=${envSecrets.NODE_ENV}):`, allowedOrigins);

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(normalizeOrigin(origin)) ||
        envSecrets.NODE_ENV === "development"
      ) {
        callback(null, true);
      } else {
        console.warn(`CORS blocked origin: ${origin}`);
        callback(new Error("CORS not allowed"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  }),
);

/* ---------------------------------------------------
   COMMON MIDDLEWARE
--------------------------------------------------- */
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
// app.use(validateRequestBody);
// app.use(hpp());
// app.use(compression());
// app.use(morgan(envSecrets.NODE_ENV === "production" ? "combined" : "dev"));

/* ---------------------------------------------------
   UPLOADED IMAGES AND VIDEOS
--------------------------------------------------- */
// File names are unique and never overwritten, so they can be cached for a year
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    maxAge: "365d",
    immutable: true,
    fallthrough: false,
    setHeaders: (res) => res.set("Cross-Origin-Resource-Policy", "cross-origin"),
  }),
);

/* ---------------------------------------------------
   API ROUTES
--------------------------------------------------- */
app.use("/api/v1", adminRoutes);
app.use("/api/v1", userRoutes);

/* ---------------------------------------------------
   ADMIN FRONTEND
--------------------------------------------------- */
app.use("/admin", express.static(path.join(__dirname, "admin")));
app.get("/admin/*", (req, res) => {
  res.sendFile(path.join(__dirname, "admin", "index.html"));
});

/* ---------------------------------------------------
   MAIN FRONTEND
--------------------------------------------------- */
app.use("/", express.static(path.join(__dirname, "build")));
app.get("/*", (req, res) => {
  res.sendFile(path.join(__dirname, "build", "index.html"));
});

/* ---------------------------------------------------
   API FALLBACK
--------------------------------------------------- */
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
    path: req.originalUrl,
  });
});

/* ---------------------------------------------------
   ERROR HANDLER
--------------------------------------------------- */
app.use(errorHandler);

/* ---------------------------------------------------
   SERVER START
--------------------------------------------------- */
const connectServer = function () {
  try {
    const PORT = envSecrets.PORT || process.env.PORT || 5000;
    const server = app.listen(PORT, () => {
      console.log(`🚀 Server running on port: ${PORT}`);
    });

    process.on("SIGINT", () => {
      console.log("SIGINT received: shutting down");
      server.close(() => {
        mongoose
          .disconnect()
          .then(() => console.log("MongoDB disconnected"))
          .finally(() => process.exit(0));
      });
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
  }
};

module.exports = connectServer;
