const express = require('express');
const router = express.Router();

// Simulated user storage
let users = [];

// Register user
router.post('/register', (req, res) => {
  const { email, password, firstName, lastName } = req.body;
  
  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: 'All fields required' });
  }
  
  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ error: 'User already exists' });
  }
  
  const user = {
    id: Date.now().toString(),
    email,
    password, // In real app, hash this
    firstName,
    lastName,
    kycStatus: 'pending',
    createdAt: new Date()
  };
  
  users.push(user);
  
  res.status(201).json({
    message: 'User registered successfully',
    userId: user.id
  });
});

// Login user
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  // Generate simple token (use JWT in production)
  const token = `token_${user.id}_${Date.now()}`;
  
  res.json({
    message: 'Login successful',
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      kycStatus: user.kycStatus
    }
  });
});

// KYC verification
router.post('/kyc/verify', (req, res) => {
  const { userId, idNumber, idType } = req.body;
  
  const user = users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  
  // Simulate KYC verification
  user.kycStatus = 'verified';
  user.kycVerifiedAt = new Date();
  
  res.json({
    message: 'KYC verification successful',
    kycStatus: 'verified'
  });
});

module.exports = router;
