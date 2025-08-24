const express = require('express');
const router = express.Router();

router.get('/profile', (req, res) => {
  res.json({ success: true, user: { id: 1, email: 'test@example.com' } });
});

module.exports = router;
