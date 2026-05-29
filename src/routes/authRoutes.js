const express = require("express");
const {
  registerNewVaultPassUserAccount,
  authenticateVaultPassUserSession,
} = require("../controllers/authController");

const router = express.Router();

// Public routes for user onboarding and session management
router.post("/register", registerNewVaultPassUserAccount);
router.post("/login", authenticateVaultPassUserSession);

module.exports = router;
