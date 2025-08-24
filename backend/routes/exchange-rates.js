const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ 
    success: true, 
    rates: {
      'USD_NGN': 1500,
      'EUR_NGN': 1650,
      'GBP_NGN': 1900
    }
  });
});

module.exports = router;
