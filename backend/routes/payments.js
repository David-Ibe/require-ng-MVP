const express = require('express');
const router = express.Router();

// Process payment
router.post('/process', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Payments endpoint - to be implemented' 
  });
});

module.exports = router;
