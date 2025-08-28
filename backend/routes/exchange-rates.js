const express = require('express');
const knex = require('knex');
const knexfile = require('../knexfile');
const exchangeRateService = require('../services/exchange-rates');

const router = express.Router();
const db = knex(knexfile.development);

// Get all exchange rates (with live data refresh option)
router.get('/', async (req, res) => {
  try {
    const { refresh = 'false' } = req.query;
    
    if (refresh === 'true') {
      // Fetch live rates and update database
      console.log('🔄 Refreshing live exchange rates...');
      await exchangeRateService.fetchAllLiveRates();
    }
    
    // Get current rates from database
    const rates = await exchangeRateService.getCurrentRates();

    res.json({
      success: true,
      data: rates,
      timestamp: new Date().toISOString(),
      live: refresh === 'true'
    });
  } catch (error) {
    console.error('Exchange rates error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exchange rates'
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

// Update exchange rates (admin only - for now, we'll add auth later)
router.post('/update', async (req, res) => {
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
    res.status(500).json({
      success: false,
      message: 'Failed to fetch live exchange rates'
    });
  }
});

module.exports = router;
