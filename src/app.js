const express = require("express");
const dotenv = require("dotenv");
const morgan = require("morgan");

const establishSecureMongoDBConnection = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const publicRoutes = require("./routes/publicRoutes");
const userRoutes = require("./routes/userRoutes");
const moderatorRoutes = require("./routes/moderatorRoutes");
const adminRoutes = require("./routes/adminRoutes");

const {
  handleGlobalErrorsAndExposeNoDetailsInProduction,
  VaultPassAPIError,
} = require("./middleware/errorMiddleware");

// Ensure dotenv parses variables into process.env before initializing database or server configs
dotenv.config();

// Establish safe, pooled link to the MongoDB database
establishSecureMongoDBConnection();

const app = express();

// Request logging middleware (Morgan integration is required by assignment rules)
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  // Use a more structured, higher-detail format for production deployments
  app.use(morgan("combined"));
}

// Body parser to allow Express to read incoming JSON requests
app.use(express.json());

// API root welcome status check
app.get("/", function respondWithRootApiWelcome(req, res) {
  res.status(200).json({
    status: "success",
    message: "Welcome to the VaultPass Secure API Portal.",
    documentation:
      "Refer to VaultPass.postman_collection.json for instructions.",
    version: "1.0.0",
  });
});

// Register core backend route tiers
app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/user", userRoutes);
app.use("/api/moderator", moderatorRoutes);
app.use("/api/admin", adminRoutes);

// Fallback catch-all for any URL path that wasn't explicitly registered above.
// Express v5 + path-to-regexp can throw for some wildcard patterns; use an explicit regex instead.
app.all(/.*/, function handleUnrecognizedRoute(req, res, next) {
  next(
    new VaultPassAPIError(
      `Requested endpoint "${req.method} ${req.originalUrl}" does not exist on this server.`,
      404,
    ),
  );
});

// Centralized error interception middleware (must be registered last so it catches all upstream errors)
app.use(handleGlobalErrorsAndExposeNoDetailsInProduction);

// Determine active port and boot up the server
const SERVER_PORT = process.env.PORT || 5000;

app.listen(SERVER_PORT, function reportServerBootSuccess() {
  console.log(
    `[Startup Success] VaultPass application is fully operational in "${
      process.env.NODE_ENV || "development"
    }" mode.`,
  );
  console.log(
    `[Listening] Accepting incoming connections on port: ${SERVER_PORT}`,
  );
});

module.exports = app; // Exported for automated integration test runners
