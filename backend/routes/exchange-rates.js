const express = require('express');
const { supabaseAdmin } = require('../config/supabase');
const exchangeRateService = require('../services/exchange-rates');
const enhancedCaching = require('../services/enhancedCachingService');

const router = express.Router();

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
    
    // Return error - NO MOCK DATA
    res.status(500).json({
      success: false,
      message: 'Failed to fetch live exchange rates. Please try again.',
      error: error.message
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
      fiat: liveRates.fiat,
      crypto: {
        // REAL-TIME cryptocurrencies with USD and NGN rates (NO MOCK DATA)
        BTC: liveRates.crypto.BTC || null,
        ETH: liveRates.crypto.ETH || null,
        USDT: liveRates.crypto.USDT || null,
        BNB: liveRates.crypto.BNB || null,
        TRX: liveRates.crypto.TRX || null
      },
      conversion: {
        USD_TO_NGN: liveRates.fiat.NGN,
        NGN_TO_USD: liveRates.fiat.NGN ? 1 / liveRates.fiat.NGN : null,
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
    // NO FALLBACK - Return error only
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch live exchange rates from API',
      error: error.message
    });
  }
});

// Get USD to NGN rate specifically
router.get('/usd-ngn', async (req, res) => {
  try {
    const { refresh = 'false' } = req.query;
    const forceRefresh = refresh === 'true';
    
    const liveRates = await exchangeRateService.getRatesCached(forceRefresh);
    const usdToNgnRate = liveRates.fiat.NGN;
    
    if (!usdToNgnRate) {
      return res.status(503).json({
        success: false,
        message: 'USD to NGN rate not available from API'
      });
    }
    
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
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch USD to NGN rate',
      error: error.message
    });
  }
});

// Get specific currency pair rate
router.get('/:from/:to', async (req, res) => {
  try {
    const { from, to } = req.params;
    
    if (!supabaseAdmin) {
      return res.status(503).json({
        success: false,
        message: 'Database not configured'
      });
    }
    
    const { data: rate } = await supabaseAdmin
      .from('exchange_rates')
      .select('*')
      .eq('from_currency', from.toUpperCase())
      .eq('to_currency', to.toUpperCase())
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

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

    if (!supabaseAdmin) {
      return res.status(503).json({
        success: false,
        message: 'Database not configured'
      });
    }

    // Deactivate old rates for this pair
    await supabaseAdmin
      .from('exchange_rates')
      .update({ is_active: false })
      .eq('from_currency', from_currency.toUpperCase())
      .eq('to_currency', to_currency.toUpperCase())
      .eq('source', source);

    // Insert new rate
    const { data: newRateArray } = await supabaseAdmin
      .from('exchange_rates')
      .insert({
        from_currency: from_currency.toUpperCase(),
        to_currency: to_currency.toUpperCase(),
        rate: parseFloat(rate),
        source: source,
        is_active: true,
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    
    const newRate = newRateArray;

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
    // NO FALLBACK - Return error only
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch live exchange rates',
      error: error.message
    });
  }
});

module.exports = router;
