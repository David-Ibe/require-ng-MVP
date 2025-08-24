const express = require('express');
const router = express.Router();

router.post('/resolve-account', (req, res) => {
  res.json({ 
    success: true, 
    data: {
      account_number: req.body.account_number,
      account_name: 'Test Account Holder',
      bank_id: 1,
      bank_code: req.body.bank_code
    }
  });
});

module.exports = router;
