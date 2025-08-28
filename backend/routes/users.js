const express = require('express');
const router = express.Router();

// Get user profile
router.get('/profile', (req, res) => {
  res.json({ 
    success: true, 
    message: 'User profile endpoint - to be implemented' 
  });
});

module.exports = router;
