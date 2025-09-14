const express = require('express');
const app = express();
const PORT = 5000;

app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend server is working!', timestamp: new Date().toISOString() });
});

app.get('/api/exchange-rates/live', (req, res) => {
  // Simple mock data for testing
  const mockRates = {
    success: true,
    data: {
      live: {
        USD: { ngn: 1600, timestamp: new Date().toISOString() },
        EUR: { ngn: 1750, timestamp: new Date().toISOString() },
        GBP: { ngn: 2000, timestamp: new Date().toISOString() },
        BTC: { ngn: 65000000, timestamp: new Date().toISOString() },
        ETH: { ngn: 4200000, timestamp: new Date().toISOString() }
      }
    },
    timestamp: new Date().toISOString()
  };
  
  res.json(mockRates);
});

app.listen(PORT, () => {
  console.log(`✅ Test server running on port ${PORT}`);
  console.log(`🔗 Test endpoint: http://localhost:${PORT}/api/test`);
  console.log(`💱 Exchange rates: http://localhost:${PORT}/api/exchange-rates/live`);
});