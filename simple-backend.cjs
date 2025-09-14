const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Mock exchange rates data
const mockRates = {
  success: true,
  data: {
    live: {
      USD: { ngn: 1600, timestamp: new Date().toISOString() },
      EUR: { ngn: 1750, timestamp: new Date().toISOString() },
      GBP: { ngn: 2000, timestamp: new Date().toISOString() },
      JPY: { ngn: 11, timestamp: new Date().toISOString() },
      CAD: { ngn: 1200, timestamp: new Date().toISOString() },
      AUD: { ngn: 1100, timestamp: new Date().toISOString() },
      CHF: { ngn: 1800, timestamp: new Date().toISOString() },
      CNY: { ngn: 220, timestamp: new Date().toISOString() },
      BTC: { ngn: 65000000, timestamp: new Date().toISOString() },
      ETH: { ngn: 4200000, timestamp: new Date().toISOString() },
      BNB: { ngn: 800000, timestamp: new Date().toISOString() },
      ADA: { ngn: 600, timestamp: new Date().toISOString() },
      SOL: { ngn: 180000, timestamp: new Date().toISOString() },
      DOT: { ngn: 8000, timestamp: new Date().toISOString() },
      MATIC: { ngn: 1200, timestamp: new Date().toISOString() }
    }
  },
  timestamp: new Date().toISOString()
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Require.ng Backend is running',
    timestamp: new Date().toISOString()
  });
});

// Exchange rates endpoint
app.get('/api/exchange-rates/live', (req, res) => {
  console.log('🔄 Fetching live exchange rates...');
  
  // Add some randomness to make it feel live
  const rates = { ...mockRates };
  Object.keys(rates.data.live).forEach(currency => {
    const baseRate = rates.data.live[currency].ngn;
    const variation = baseRate * 0.02; // 2% variation
    const randomChange = (Math.random() - 0.5) * variation;
    rates.data.live[currency].ngn = Math.round(baseRate + randomChange);
    rates.data.live[currency].timestamp = new Date().toISOString();
  });
  
  rates.timestamp = new Date().toISOString();
  
  console.log('✅ Live exchange rates sent');
  res.json(rates);
});

// Auth endpoints (mock)
app.post('/api/auth/login', (req, res) => {
  res.json({
    success: true,
    message: 'Login successful',
    user: {
      id: 1,
      firstName: 'Demo',
      lastName: 'User',
      email: 'demo@require.ng'
    },
    token: 'mock-jwt-token'
  });
});

app.post('/api/auth/register', (req, res) => {
  res.json({
    success: true,
    message: 'Registration successful',
    user: {
      id: 1,
      firstName: req.body.firstName || 'Demo',
      lastName: req.body.lastName || 'User',
      email: req.body.email || 'demo@require.ng'
    },
    token: 'mock-jwt-token'
  });
});

// Catch all other API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not implemented yet`,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log('🚀 Simple Backend Server Started');
  console.log(`📍 Server running on: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`💱 Exchange rates: http://localhost:${PORT}/api/exchange-rates/live`);
  console.log(`🔐 Auth endpoints: /api/auth/login, /api/auth/register`);
  console.log('✅ Ready to serve requests!');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});
