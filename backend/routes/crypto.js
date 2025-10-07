const express = require('express');
const axios = require('axios');
const router = express.Router();
const { authenticateToken, requireVerification } = require('../middleware/auth');
const SwapService = require('../services/swapService');
const logger = require('../utils/logger');
const swapService = new SwapService();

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
        usd: 0,
        ngn: 0,
        usd_24h_change: 0,
        usd_market_cap: 0,
        usd_24h_vol: 0
      },
      ethereum: {
        usd: 0,
        ngn: 0,
        usd_24h_change: 0,
        usd_market_cap: 0,
        usd_24h_vol: 0
      },
      tether: {
        usd: 0,
        ngn: 0,
        usd_24h_change: 0,
        usd_market_cap: 0,
        usd_24h_vol: 0
      },
      'usd-coin': {
        usd: 0,
        ngn: 0,
        usd_24h_change: 0,
        usd_market_cap: 0,
        usd_24h_vol: 0
      },
      binancecoin: {
        usd: 0,
        ngn: 0,
        usd_24h_change: 0,
        usd_market_cap: 0,
        usd_24h_vol: 0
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
      { id: 'litecoin', symbol: 'ltc', name: 'Litecoin' },
      { id: 'stellar', symbol: 'xlm', name: 'Stellar' },
      { id: 'ripple', symbol: 'xrp', name: 'Ripple' },
      { id: 'bitcoin-cash', symbol: 'bch', name: 'Bitcoin Cash' },
      { id: 'eos', symbol: 'eos', name: 'EOS' }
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

// Buy crypto (minimal MVP-compatible route to match frontend)
router.post('/buy', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { currency, amount, paymentMethod } = req.body;
    const userId = req.user.id;

    if (!currency || !amount || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'currency, amount, and paymentMethod are required' });
    }

    const numericAmount = parseFloat(amount);
    if (!isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be a positive number' });
    }

    // Simple pricing model: Convert NGN to target crypto using CoinGecko price if available
    const vs = 'ngn';
    const idMap = { BTC: 'bitcoin', ETH: 'ethereum', USDT: 'tether', USDC: 'usd-coin', BNB: 'binancecoin' };
    const id = idMap[currency?.toUpperCase()] || currency?.toLowerCase();

    let priceNgn = 0;
    try {
      const params = new URLSearchParams({ ids: id, vs_currencies: vs });
      const coingecko = await axios.get(`${COINGECKO_API_URL}/simple/price?${params}`, { timeout: 8000 });
      priceNgn = coingecko.data?.[id]?.[vs] || 0;
    } catch (_) {
      priceNgn = 0;
    }

    const fallbackUsdToNgn = 1600;
    const fallbackUsdPrice = 0; // unknown → produce zero in extreme fallback
    const effectivePriceNgn = priceNgn || fallbackUsdPrice * fallbackUsdToNgn;

    let cryptoAmount = 0;
    if (effectivePriceNgn > 0) {
      cryptoAmount = numericAmount / effectivePriceNgn;
    }

    const feeRate = paymentMethod === 'wallet' ? 0.005 : paymentMethod === 'card' ? 0.0399 : 0.0149;
    const platformFee = +(numericAmount * feeRate).toFixed(2);
    const totalNgnDebit = +(numericAmount + platformFee).toFixed(2);

    logger.info(`Crypto buy simulated for user ${userId}: ₦${numericAmount} -> ~${cryptoAmount} ${currency} (fee ₦${platformFee})`);

    return res.json({
      success: true,
      transaction: {
        cryptoAmount,
        totalNgnDebit,
        platformFee,
      },
    });
  } catch (error) {
    logger.error('Error in /crypto/buy:', error);
    return res.status(500).json({ success: false, message: 'Failed to process buy request' });
  }
});

// Execute swap via legacy path to align with frontend calling /api/crypto/swap
router.post('/swap', authenticateToken, requireVerification, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    const userId = req.user.id;

    if (!fromCurrency || !toCurrency || !amount) {
      return res.status(400).json({
        success: false,
        message: 'From currency, to currency, and amount are required'
      });
    }

    logger.info(`Executing swap (legacy path) for user ${userId}: ${amount} ${fromCurrency} -> ${toCurrency}`);

    const result = await swapService.executeSwap(userId, fromCurrency, toCurrency, amount);

    res.json({ success: true, data: result });
  } catch (error) {
    logger.error('Error executing swap (legacy path):', error);
    res.status(400).json({ 
      success: false, 
      message: error.message || 'Failed to execute swap',
      error: error.message
    });
  }
});

module.exports = router;
