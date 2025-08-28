const express = require('express');
const router = express.Router();

// Get user wallets
router.get('/', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Wallets endpoint - to be implemented' 
  });
});

module.exports = router;
