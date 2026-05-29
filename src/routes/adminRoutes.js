const express = require("express");
const {
  deleteUserAccountAndEnforceSelfDeletionProtection,
  promoteUserAccountAndPreventAdminPromotion,
} = require("../controllers/adminController");
const {
  verifyUserAuthenticationToken,
  restrictAccessToRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Apply administrative restrictions globally across all endpoints in this router
router.use(verifyUserAuthenticationToken);
router.use(restrictAccessToRoles("admin"));

// Route for deleting users (protects against self-deletion)
router.delete("/user/:id", deleteUserAccountAndEnforceSelfDeletionProtection);

// Route for promoting users (protects against promoting/modifying other admins)
router.post("/promote/:id", promoteUserAccountAndPreventAdminPromotion);

module.exports = router;
