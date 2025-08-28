const express = require('express');
const router = express.Router();

// Get user transactions
router.get('/', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Transactions endpoint - to be implemented' 
  });
});

module.exports = router;
