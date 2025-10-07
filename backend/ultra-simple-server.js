const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5000;
const JWT_SECRET = 'simple-jwt-secret';

// Middleware
app.use(cors());
app.use(express.json());

// Simple authentication
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const user = jwt.verify(token, JWT_SECRET);
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Routes
app.get('/api/exchange-rates/live', (req, res) => {
  console.log('📊 Exchange rates requested');
  res.json({
    success: true,
    data: {
      live: {
        fiat: { USD: 1, NGN: 1488.64 },
        crypto: {
          BTC: { usd: 45000, ngn: 45000 * 1488.64 },
          ETH: { usd: 3000, ngn: 3000 * 1488.64 },
          BNB: { usd: 500, ngn: 500 * 1488.64 },
          USDT: { usd: 1, ngn: 1 * 1488.64 }
        }
      }
    }
  });
});

app.post('/api/auth/login', (req, res) => {
  console.log('🔐 Login requested');
  const { email, password } = req.body;
  
  if (email === 'test@example.com' && password === 'password') {
    const user = { id: 3, email: 'test@example.com', name: 'Test User' };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
      success: true,
      token: token,
      user: user
    });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

app.get('/api/wallets/me', authenticateToken, (req, res) => {
  console.log('💼 Wallets requested');
  
  const wallets = [
    {
      id: '1',
      cryptoType: 'BNB',
      address: '0x6392a19bd84df',
      network: 'bsc',
      balance: '0.0002',
      displayName: 'Binance Coin (BNB)',
      icon: 'B',
      color: 'bg-yellow-100 text-yellow-800',
      usdValue: 0.1,
      ngnValue: 148.86,
      lastUpdated: new Date().toISOString()
    }
  ];
  
  res.json({
    success: true,
    data: {
      userId: req.user.id,
      wallets: wallets,
      totalUSD: 0.1,
      totalNGN: 148.86,
      lastUpdated: new Date().toISOString()
    }
  });
});

app.post('/api/wallets/create-defaults', authenticateToken, (req, res) => {
  console.log('🔧 Create defaults requested');
  res.json({ success: true, message: 'Default wallets created' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', message: 'Ultra simple server running' });
});

app.listen(PORT, () => {
  console.log(`🚀 Ultra simple server running on port ${PORT}`);
  console.log(`🔗 Health: http://localhost:${PORT}/health`);
  console.log(`📊 Exchange rates: http://localhost:${PORT}/api/exchange-rates/live`);
  console.log(`🔐 Login: http://localhost:${PORT}/api/auth/login`);
  console.log(`💼 Wallets: http://localhost:${PORT}/api/wallets/me`);
});
