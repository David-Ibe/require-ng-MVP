const express = require('express');
const axios = require('axios');
const router = express.Router();

// CoinGecko API configuration
const COINGECKO_API_URL = 'https://api.coingecko.com/api/v3';

// Rate limiting for CoinGecko API
const rateLimit = {
  maxRequests: 50,
  windowMs: 60 * 1000, // 1 minute
  requests: 0,
  resetTime: Date.now() + 60 * 1000
};

// Check rate limit
function checkRateLimit() {
  const now = Date.now();
  if (now > rateLimit.resetTime) {
    rateLimit.requests = 0;
    rateLimit.resetTime = now + rateLimit.windowMs;
  }
  
  if (rateLimit.requests >= rateLimit.maxRequests) {
    throw new Error(`Rate limit exceeded: ${rateLimit.maxRequests} requests per minute`);
  }
  
  rateLimit.requests++;
}

// Get crypto prices from CoinGecko
router.get('/prices', async (req, res) => {
  try {
    const { ids, vs_currencies, include_24hr_change, include_market_cap, include_24hr_vol } = req.query;
    
    // Validate required parameters
    if (!ids) {
      return res.status(400).json({
        success: false,
        message: 'Missing required parameter: ids'
      });
    }
    
    // Check rate limit
    try {
      checkRateLimit();
    } catch (error) {
      return res.status(429).json({
        success: false,
        message: error.message
      });
    }
    
    // Build CoinGecko API URL
    const params = new URLSearchParams({
      ids: ids,
      vs_currencies: vs_currencies || 'usd,ngn',
      include_24hr_change: include_24hr_change || 'true',
      include_market_cap: include_market_cap || 'true',
      include_24hr_vol: include_24hr_vol || 'true'
    });
    
    const url = `${COINGECKO_API_URL}/simple/price?${params}`;
    
    console.log('🔄 Fetching crypto prices from CoinGecko:', url);
    
    // Make request to CoinGecko
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'RequireNG/1.0 (https://require.ng)',
        'Accept': 'application/json'
      }
    });
    
    if (response.data) {
      console.log('✅ Crypto prices fetched successfully:', Object.keys(response.data).length, 'cryptocurrencies');
      
      return res.json({
        success: true,
        data: response.data,
        timestamp: new Date().toISOString(),
        source: 'coingecko'
      });
    } else {
      throw new Error('Invalid response from CoinGecko API');
    }
    
  } catch (error) {
    console.error('❌ Error fetching crypto prices:', error.message);
    
    // Return fallback data if API fails
    const fallbackData = {
      bitcoin: {
        usd: 67500,
        ngn: 67500 * 1600,
        usd_24h_change: 1.5,
        usd_market_cap: 1300000000000,
        usd_24h_vol: 25000000000
      },
      ethereum: {
        usd: 3800,
        ngn: 3800 * 1600,
        usd_24h_change: 2.1,
        usd_market_cap: 450000000000,
        usd_24h_vol: 15000000000
      },
      tether: {
        usd: 1.00,
        ngn: 1600,
        usd_24h_change: 0.01,
        usd_market_cap: 95000000000,
        usd_24h_vol: 50000000000
      },
      'usd-coin': {
        usd: 1.00,
        ngn: 1600,
        usd_24h_change: 0.02,
        usd_market_cap: 45000000000,
        usd_24h_vol: 3000000000
      },
      binancecoin: {
        usd: 645,
        ngn: 645 * 1600,
        usd_24h_change: -0.8,
        usd_market_cap: 95000000000,
        usd_24h_vol: 2000000000
      }
    };
    
    return res.json({
      success: true,
      data: fallbackData,
      timestamp: new Date().toISOString(),
      source: 'fallback',
      warning: 'Using fallback data due to API error'
    });
  }
});

// Get specific cryptocurrency price
router.get('/price/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { vs_currencies } = req.query;
    
    // Check rate limit
    try {
      checkRateLimit();
    } catch (error) {
      return res.status(429).json({
        success: false,
        message: error.message
      });
    }
    
    const params = new URLSearchParams({
      ids: id,
      vs_currencies: vs_currencies || 'usd,ngn',
      include_24hr_change: 'true',
      include_market_cap: 'true',
      include_24hr_vol: 'true'
    });
    
    const url = `${COINGECKO_API_URL}/simple/price?${params}`;
    
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'RequireNG/1.0 (https://require.ng)',
        'Accept': 'application/json'
      }
    });
    
    if (response.data && response.data[id]) {
      return res.json({
        success: true,
        data: response.data[id],
        timestamp: new Date().toISOString(),
        source: 'coingecko'
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'Cryptocurrency not found'
      });
    }
    
  } catch (error) {
    console.error('❌ Error fetching crypto price:', error.message);
    
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch cryptocurrency price'
    });
  }
});

// Get supported cryptocurrencies list
router.get('/list', async (req, res) => {
  try {
    // Check rate limit
    try {
      checkRateLimit();
    } catch (error) {
      return res.status(429).json({
        success: false,
        message: error.message
      });
    }
    
    const url = `${COINGECKO_API_URL}/coins/list`;
    
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'RequireNG/1.0 (https://require.ng)',
        'Accept': 'application/json'
      }
    });
    
    if (response.data) {
      return res.json({
        success: true,
        data: response.data,
        timestamp: new Date().toISOString(),
        source: 'coingecko'
      });
    } else {
      throw new Error('Invalid response from CoinGecko API');
    }
    
  } catch (error) {
    console.error('❌ Error fetching crypto list:', error.message);
    
    // Return fallback list
    const fallbackList = [
      { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin' },
      { id: 'ethereum', symbol: 'eth', name: 'Ethereum' },
      { id: 'tether', symbol: 'usdt', name: 'Tether' },
      { id: 'usd-coin', symbol: 'usdc', name: 'USD Coin' },
      { id: 'binancecoin', symbol: 'bnb', name: 'BNB' },
      { id: 'cardano', symbol: 'ada', name: 'Cardano' },
      { id: 'solana', symbol: 'sol', name: 'Solana' },
      { id: 'polkadot', symbol: 'dot', name: 'Polkadot' },
      { id: 'chainlink', symbol: 'link', name: 'Chainlink' },
      { id: 'litecoin', symbol: 'ltc', name: 'Litecoin' }
    ];
    
    return res.json({
      success: true,
      data: fallbackList,
      timestamp: new Date().toISOString(),
      source: 'fallback',
      warning: 'Using fallback data due to API error'
    });
  }
});

module.exports = router;
