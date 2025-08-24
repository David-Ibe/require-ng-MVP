const express = require('express');
const router = express.Router();

// Mock authentication routes
router.post('/login', (req, res) => {
  res.json({ success: true, token: 'mock-jwt-token' });
});

router.post('/register', (req, res) => {
  res.json({ success: true, message: 'User registered successfully' });
});

module.exports = router;
