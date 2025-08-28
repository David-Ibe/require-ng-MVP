const express = require('express');
const router = express.Router();

// Submit KYC
router.post('/submit', (req, res) => {
  res.json({ 
    success: true, 
    message: 'KYC endpoint - to be implemented' 
  });
});

module.exports = router;
