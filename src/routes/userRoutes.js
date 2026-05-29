const express = require('express');
const { retrieveAuthenticatedUserProfile } = require('../controllers/userController');
const { verifyUserAuthenticationToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Fully protected profile endpoint. Only requests with valid Bearer JWT tokens can proceed.
router.get('/profile', verifyUserAuthenticationToken, retrieveAuthenticatedUserProfile);

module.exports = router;
