const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 5000;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Cache for rates to avoid hitting APIs too frequently
let ratesCache = null;
let lastFetch = null;
const CACHE_DURATION = 60000; // 1 minute cache

// Function to fetch real fiat exchange rates
async function fetchFiatRates() {
  try {
    console.log('🔄 Fetching live fiat rates from ExchangeRate-API...');
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD');
    const rates = response.data.rates;
    
    // Convert to our format with NGN rates
    const fiatRates = {};
    const usdToNgn = rates.NGN || 1600; // Fallback if NGN not available
    
    // Major fiat currencies
    const fiatCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY'];
    
    fiatCurrencies.forEach(currency => {
      if (currency === 'USD') {
        fiatRates[currency] = { ngn: Math.round(usdToNgn), timestamp: new Date().toISOString() };
      } else if (rates[currency]) {
        // Convert other currencies to NGN via USD
        const currencyToUsd = 1 / rates[currency];
        const currencyToNgn = currencyToUsd * usdToNgn;
        fiatRates[currency] = { ngn: Math.round(currencyToNgn), timestamp: new Date().toISOString() };
      }
    });
    
    console.log('✅ Live fiat rates fetched successfully');
    return fiatRates;
  } catch (error) {
    console.error('❌ Error fetching fiat rates:', error.message);
    return null;
  }
}

// Function to fetch real crypto rates
async function fetchCryptoRates() {
  try {
    console.log('🔄 Fetching live crypto rates from CoinGecko...');
    const cryptoIds = [
      'bitcoin', 'ethereum', 'binancecoin', 'cardano', 'solana', 
      'polkadot', 'polygon', 'chainlink', 'litecoin'
    ];
    
    const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
      params: {
        ids: cryptoIds.join(','),
        vs_currencies: 'ngn',
        include_last_updated_at: true
      }
    });
    
    const data = response.data;
    const cryptoRates = {};
    
    // Map CoinGecko IDs to our currency codes
    const cryptoMapping = {
      'bitcoin': 'BTC',
      'ethereum': 'ETH', 
      'binancecoin': 'BNB',
      'cardano': 'ADA',
      'solana': 'SOL',
      'polkadot': 'DOT',
      'polygon': 'MATIC',
      'chainlink': 'LINK',
      'litecoin': 'LTC'
    };
    
    Object.entries(data).forEach(([coinId, priceData]) => {
      const symbol = cryptoMapping[coinId];
      if (symbol && priceData.ngn) {
        cryptoRates[symbol] = {
          ngn: Math.round(priceData.ngn),
          timestamp: new Date(priceData.last_updated_at * 1000).toISOString()
        };
      }
    });
    
    console.log('✅ Live crypto rates fetched successfully');
    return cryptoRates;
  } catch (error) {
    console.error('❌ Error fetching crypto rates:', error.message);
    return null;
  }
}

// Function to get combined live rates
async function getLiveRates() {
  const now = Date.now();
  
  // Return cached data if still fresh
  if (ratesCache && lastFetch && (now - lastFetch) < CACHE_DURATION) {
    console.log('📦 Returning cached rates');
    return ratesCache;
  }
  
  console.log('🚀 Fetching fresh live rates...');
  
  // Fetch both fiat and crypto rates in parallel
  const [fiatRates, cryptoRates] = await Promise.all([
    fetchFiatRates(),
    fetchCryptoRates()
  ]);
  
  // Combine the rates in the format expected by frontend
  const combinedRates = {
    success: true,
    data: {
      fiat: fiatRates || {},
      crypto: cryptoRates || {},
      live: {
        ...fiatRates,
        ...cryptoRates
      }
    },
    timestamp: new Date().toISOString(),
    source: 'live_apis'
  };
  
  // Update cache
  ratesCache = combinedRates;
  lastFetch = now;
  
  return combinedRates;
}

// Mock exchange rates data (fallback)
const mockFiatRates = {
  USD: { ngn: 1600, timestamp: new Date().toISOString() },
  EUR: { ngn: 1750, timestamp: new Date().toISOString() },
  GBP: { ngn: 2000, timestamp: new Date().toISOString() },
  JPY: { ngn: 11, timestamp: new Date().toISOString() },
  CAD: { ngn: 1200, timestamp: new Date().toISOString() },
  AUD: { ngn: 1100, timestamp: new Date().toISOString() },
  CHF: { ngn: 1800, timestamp: new Date().toISOString() },
  CNY: { ngn: 220, timestamp: new Date().toISOString() }
};

const mockCryptoRates = {
  BTC: { ngn: 65000000, timestamp: new Date().toISOString() },
  ETH: { ngn: 4200000, timestamp: new Date().toISOString() },
  BNB: { ngn: 800000, timestamp: new Date().toISOString() },
  ADA: { ngn: 600, timestamp: new Date().toISOString() },
  SOL: { ngn: 180000, timestamp: new Date().toISOString() },
  DOT: { ngn: 8000, timestamp: new Date().toISOString() },
  MATIC: { ngn: 1200, timestamp: new Date().toISOString() }
};

const mockRates = {
  success: true,
  data: {
    fiat: mockFiatRates,
    crypto: mockCryptoRates,
    live: {
      ...mockFiatRates,
      ...mockCryptoRates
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
app.get('/api/exchange-rates/live', async (req, res) => {
  console.log('🔄 Fetching live exchange rates...');
  
  try {
    // Try to get real live rates first
    const liveRates = await getLiveRates();
    
    if (liveRates && liveRates.data && liveRates.data.live && Object.keys(liveRates.data.live).length > 0) {
      console.log('✅ Live exchange rates sent from APIs');
      res.json(liveRates);
    } else {
      // Fallback to mock data if APIs fail
      console.log('⚠️ Using fallback mock data');
      const rates = { ...mockRates };
      rates.timestamp = new Date().toISOString();
      rates.source = 'fallback_mock';
      res.json(rates);
    }
  } catch (error) {
    console.error('❌ Error in exchange rates endpoint:', error.message);
    
    // Fallback to mock data on error
    const rates = { ...mockRates };
    rates.timestamp = new Date().toISOString();
    rates.source = 'error_fallback';
    res.json(rates);
  }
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
