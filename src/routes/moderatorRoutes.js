const express = require('express');
const { retrieveSecurityIncidentReports } = require('../controllers/moderatorController');
const { verifyUserAuthenticationToken, restrictAccessToRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// Access-restricted route. Only active moderators or admins can request these reports.
router.get(
  '/reports', 
  verifyUserAuthenticationToken, 
  restrictAccessToRoles('moderator', 'admin'), 
  retrieveSecurityIncidentReports
);

module.exports = router;
