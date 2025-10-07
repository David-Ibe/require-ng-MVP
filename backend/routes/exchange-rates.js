const express = require('express');
const knex = require('knex');
const knexfile = require('../knexfile');
const exchangeRateService = require('../services/exchange-rates');
const enhancedCaching = require('../services/enhancedCachingService');

const router = express.Router();
const db = knex(knexfile.development);

// Get all exchange rates (with live data refresh option, cached)
router.get('/', async (req, res) => {
  try {
    const { refresh = 'false' } = req.query;

    // Use enhanced caching with circuit breaker protection
    const combined = await enhancedCaching.getExchangeRates(refresh === 'true');

    // Try to get DB snapshot, but don't fail if database is unavailable
    let dbRates = [];
    try {
      dbRates = await exchangeRateService.getCurrentRates();
    } catch (dbError) {
      console.warn('Database not available for exchange rates, using live data only:', dbError.message);
    }

    res.json({
      success: true,
      data: {
        live: combined,
        db: dbRates
      },
      timestamp: new Date().toISOString(),
      cached: combined.fromCache === true,
      circuitBreakerActive: combined.circuitBreakerActive === true,
      isFallback: combined.isFallback === true
    });
  } catch (error) {
    console.error('Exchange rates error:', error);
    
    // Return fallback data instead of 500 error
    res.json({
      success: true,
      data: {
        live: {
          fiat: { USD: 1, NGN: 1600 },
          crypto: { USDT_USD: 1.0, USDT_NGN: 1600 },
          timestamp: new Date(),
          fallback: true
        },
        db: []
      },
      timestamp: new Date().toISOString(),
      cached: false,
      fallback: true
    });
  }
});

const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Get real-time currency rates with USD and NGN focus
router.get('/live/currency', async (req, res) => {
  try {
    console.log('🔄 Fetching live currency rates...');
    
    const { refresh = 'false' } = req.query;
    const forceRefresh = refresh === 'true';
    
    // Get live rates with caching
    const liveRates = await exchangeRateService.getRatesCached(forceRefresh);
    
    // Debug: Log what we received
    console.log('🔍 Route received liveRates:', {
      fiatCount: Object.keys(liveRates.fiat || {}).length,
      cryptoCount: Object.keys(liveRates.crypto || {}).length,
      hasFallback: liveRates.fallback || false,
      sampleCrypto: liveRates.crypto?.BTC,
      sampleFiat: liveRates.fiat?.NGN
    });
    
    // Format response with focus on USD and NGN
    const formattedRates = {
      fiat: {
        USD: liveRates.fiat.USD || 1,
        NGN: liveRates.fiat.NGN || 1600,
        EUR: liveRates.fiat.EUR || 0.85,
        GBP: liveRates.fiat.GBP || 0.75,
        JPY: liveRates.fiat.JPY || 150,
        CAD: liveRates.fiat.CAD || 1.35,
        AUD: liveRates.fiat.AUD || 1.50,
        CHF: liveRates.fiat.CHF || 0.90,
        CNY: liveRates.fiat.CNY || 7.20,
        INR: liveRates.fiat.INR || 83,
        BRL: liveRates.fiat.BRL || 5.00
      },
      crypto: {
        // Major cryptocurrencies with USD and NGN rates
        BTC: {
          USD: liveRates.crypto.BTC?.USD || 85000,
          NGN: liveRates.crypto.BTC?.NGN || 85000 * 1600,
          change_24h: liveRates.crypto.BTC?.change_24h || 0
        },
        ETH: {
          USD: liveRates.crypto.ETH?.USD || 2800,
          NGN: liveRates.crypto.ETH?.NGN || 2800 * 1600,
          change_24h: liveRates.crypto.ETH?.change_24h || 0
        },
        USDT: {
          USD: liveRates.crypto.USDT?.USD || 1.0,
          NGN: liveRates.crypto.USDT?.NGN || 1600,
          change_24h: liveRates.crypto.USDT?.change_24h || 0
        },
        BNB: {
          USD: liveRates.crypto.BNB?.USD || 300,
          NGN: liveRates.crypto.BNB?.NGN || 300 * 1600,
          change_24h: liveRates.crypto.BNB?.change_24h || 0
        },
        TRX: {
          USD: liveRates.crypto.TRX?.USD || 0.08,
          NGN: liveRates.crypto.TRX?.NGN || 0.08 * 1600,
          change_24h: liveRates.crypto.TRX?.change_24h || 0
        }
      },
      conversion: {
        USD_TO_NGN: liveRates.fiat.NGN || 1600,
        NGN_TO_USD: 1 / (liveRates.fiat.NGN || 1600),
        last_updated: new Date().toISOString()
      },
      metadata: {
        timestamp: liveRates.timestamp,
        cached: liveRates.cached || false,
        fallback: liveRates.fallback || false,
        cache_ttl_seconds: 120 // 2 minutes
      }
    };
    
    res.json({
      success: true,
      data: formattedRates
    });
  } catch (error) {
    console.error('Live currency rates error:', error);
    // Return zeros instead of hardcoded fallback rates
    const fallback = {
      fiat: {
        USD: 1,
        NGN: 0, // Return 0 instead of hardcoded 1600
        EUR: 0,
        GBP: 0,
        JPY: 0,
        CAD: 0,
        AUD: 0,
        CHF: 0,
        CNY: 0,
        INR: 0,
        BRL: 0
      },
      crypto: {
        BTC: { USD: 0, NGN: 0, change_24h: 0 },
        ETH: { USD: 0, NGN: 0, change_24h: 0 },
        USDT: { USD: 0, NGN: 0, change_24h: 0 },
        BNB: { USD: 0, NGN: 0, change_24h: 0 },
        TRX: { USD: 0, NGN: 0, change_24h: 0 }
      },
      conversion: {
        USD_TO_NGN: 0,
        NGN_TO_USD: 0,
        last_updated: new Date().toISOString()
      },
      metadata: {
        timestamp: new Date().toISOString(),
        cached: false,
        fallback: true,
        cache_ttl_seconds: 120
      }
    };
    res.json({ success: true, data: fallback, fallback: true });
  }
});

// Get USD to NGN rate specifically
router.get('/usd-ngn', async (req, res) => {
  try {
    const { refresh = 'false' } = req.query;
    const forceRefresh = refresh === 'true';
    
    const liveRates = await exchangeRateService.getRatesCached(forceRefresh);
    const usdToNgnRate = liveRates.fiat.NGN || 1600;
    
    res.json({
      success: true,
      data: {
        USD_TO_NGN: usdToNgnRate,
        NGN_TO_USD: 1 / usdToNgnRate,
        timestamp: new Date().toISOString(),
        cached: liveRates.cached || false
      }
    });
  } catch (error) {
    console.error('USD to NGN rate error:', error);
    res.json({
      success: true,
      data: {
        USD_TO_NGN: 1600,
        NGN_TO_USD: 1 / 1600,
        timestamp: new Date().toISOString(),
        cached: false,
        fallback: true
      },
      fallback: true
    });
  }
});

// Get specific currency pair rate
router.get('/:from/:to', async (req, res) => {
  try {
    const { from, to } = req.params;
    
    const rate = await db('exchange_rates')
      .select('*')
      .where({
        from_currency: from.toUpperCase(),
        to_currency: to.toUpperCase(),
        is_active: true
      })
      .orderBy('created_at', 'desc')
      .first();

    if (!rate) {
      return res.status(404).json({
        success: false,
        message: `Exchange rate not found for ${from.toUpperCase()}/${to.toUpperCase()}`
      });
    }

    res.json({
      success: true,
      data: rate,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Exchange rate error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exchange rate'
    });
  }
});

// Update exchange rates (admin only)
router.post('/update', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { from_currency, to_currency, rate, source } = req.body;

    if (!from_currency || !to_currency || !rate || !source) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: from_currency, to_currency, rate, source'
      });
    }

    // Deactivate old rates for this pair
    await db('exchange_rates')
      .where({
        from_currency: from_currency.toUpperCase(),
        to_currency: to_currency.toUpperCase(),
        source: source
      })
      .update({ is_active: false });

    // Insert new rate
    const [newRate] = await db('exchange_rates').insert({
      from_currency: from_currency.toUpperCase(),
      to_currency: to_currency.toUpperCase(),
      rate: parseFloat(rate),
      source: source,
      is_active: true
    }).returning('*');

    res.json({
      success: true,
      message: 'Exchange rate updated successfully',
      data: newRate
    });
  } catch (error) {
    console.error('Update exchange rate error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update exchange rate'
    });
  }
});

// Fetch live rates directly
router.get('/live', async (req, res) => {
  try {
    console.log('🔄 Fetching live exchange rates...');
    
    const liveRates = await exchangeRateService.fetchAllLiveRates();
    
    res.json({
      success: true,
      data: liveRates,
      timestamp: new Date().toISOString(),
      live: true
    });
  } catch (error) {
    console.error('Live exchange rates error:', error);
    // Return a graceful fallback instead of 500 to keep the UI working
    const fallback = {
      fiat: { USD: 1, NGN: 1600 },
      crypto: {
        BTC: { USD: 85000, NGN: 85000 * 1600, change_24h: 0 },
        ETH: { USD: 2800, NGN: 2800 * 1600, change_24h: 0 },
        USDT: { USD: 1.0, NGN: 1600, change_24h: 0 }
      },
      timestamp: new Date(),
      fallback: true
    };
    res.json({
      success: true,
      data: fallback,
      timestamp: new Date().toISOString(),
      live: false,
      fallback: true
    });
  }
});

module.exports = router;
