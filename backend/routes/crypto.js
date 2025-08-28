const express = require('express');
const router = express.Router();

// Get crypto rates
router.get('/rates', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Crypto rates endpoint - to be implemented' 
  });
});

module.exports = router;
