const express = require('express');
const router = express.Router();

router.get('/rates', (req, res) => {
  res.json({ 
    success: true, 
    rates: {
      'BTC_NGN': 75000000,
      'ETH_NGN': 4500000,
      'USDT_NGN': 1500
    }
  });
});

module.exports = router;
