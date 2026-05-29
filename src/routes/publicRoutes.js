const express = require('express');

const router = express.Router();

/**
 * Public route that is open to any internet client without token authentication headers.
 * We use this to test connection status or general health of the API without restrictions.
 */
router.get('/message', function respondWithPublicWelcomeMessage(req, res) {
  res.status(200).json({ 
    message: 'This route is public' 
  });
});

module.exports = router;
