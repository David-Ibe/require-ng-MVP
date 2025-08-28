const axios = require('axios');
const knex = require('knex');
const knexfile = require('../knexfile');

const db = knex(knexfile.development);

class ExchangeRateService {
  constructor() {
    this.apis = {
      exchangerate: 'https://api.exchangerate-api.com/v4/latest',
      coingecko: 'https://api.coingecko.com/api/v3',
      fixer: 'https://api.fixer.io/latest'
    };
  }

  // Fetch live fiat exchange rates
  async fetchFiatRates(baseCurrency = 'USD') {
    try {
      console.log(`🔄 Fetching live fiat rates for ${baseCurrency}...`);
      
      const response = await axios.get(`${this.apis.exchangerate}/${baseCurrency}`);
      
      if (response.data && response.data.rates) {
        const rates = response.data.rates;
        const timestamp = new Date();
        
        // Update our database with live rates
        await this.updateRatesInDatabase(rates, baseCurrency, 'exchangerate-api', timestamp);
        
        console.log(`✅ Live fiat rates updated: ${Object.keys(rates).length} currencies`);
        return rates;
      }
    } catch (error) {
      console.error('❌ Error fetching fiat rates:', error.message);
      throw error;
    }
  }

  // Fetch live crypto rates
  async fetchCryptoRates() {
    try {
      console.log('🔄 Fetching live crypto rates...');
      
      const cryptoIds = [
        'bitcoin', 'ethereum', 'tether', 'usd-coin', 'binancecoin',
        'cardano', 'solana', 'polkadot', 'chainlink', 'litecoin'
      ].join(',');
      
      const response = await axios.get(
        `${this.apis.coingecko}/simple/price?ids=${cryptoIds}&vs_currencies=usd,ngn&include_24hr_change=true`
      );
      
      if (response.data) {
        const cryptoRates = {};
        const timestamp = new Date();
        
        // Convert crypto rates to our format
        Object.entries(response.data).forEach(([cryptoId, rates]) => {
          const symbol = this.getCryptoSymbol(cryptoId);
          if (symbol && rates.usd) {
            cryptoRates[`${symbol}_USD`] = rates.usd;
            cryptoRates[`${symbol}_NGN`] = rates.ngn || (rates.usd * 1600); // Fallback NGN rate
          }
        });
        
        // Update database with crypto rates
        await this.updateCryptoRatesInDatabase(cryptoRates, 'coingecko', timestamp);
        
        console.log(`✅ Live crypto rates updated: ${Object.keys(cryptoRates).length} pairs`);
        return cryptoRates;
      }
    } catch (error) {
      console.error('❌ Error fetching crypto rates:', error.message);
      throw error;
    }
  }

  // Update rates in database
  async updateRatesInDatabase(rates, baseCurrency, source, timestamp) {
    try {
      // Deactivate old rates for this source
      await db('exchange_rates')
        .where('source', source)
        .update({ is_active: false });

      // Insert new rates with conflict resolution
      const rateEntries = Object.entries(rates).map(([currency, rate]) => ({
        from_currency: baseCurrency,
        to_currency: currency,
        rate: parseFloat(rate),
        source: source,
        is_active: true,
        created_at: timestamp
      }));

      // Use upsert to handle duplicates
      for (const entry of rateEntries) {
        await db('exchange_rates')
          .insert(entry)
          .onConflict(['from_currency', 'to_currency', 'source'])
          .merge(['rate', 'is_active', 'created_at']);
      }
      
      console.log(`✅ Database updated with ${rateEntries.length} new rates`);
    } catch (error) {
      console.error('❌ Error updating database:', error.message);
      throw error;
    }
  }

  // Update crypto rates in database
  async updateCryptoRatesInDatabase(rates, source, timestamp) {
    try {
      // Deactivate old crypto rates for this source
      await db('exchange_rates')
        .where('source', source)
        .whereIn('from_currency', ['BTC', 'ETH', 'USDT', 'USDC', 'BNB', 'ADA', 'SOL', 'DOT', 'LINK', 'LTC'])
        .update({ is_active: false });

      // Insert new crypto rates with conflict resolution
      const rateEntries = Object.entries(rates).map(([pair, rate]) => {
        const [from, to] = pair.split('_');
        return {
          from_currency: from,
          to_currency: to,
          rate: parseFloat(rate),
          source: source,
          is_active: true,
          created_at: timestamp
        };
      });

      // Use upsert to handle duplicates
      for (const entry of rateEntries) {
        await db('exchange_rates')
          .insert(entry)
          .onConflict(['from_currency', 'to_currency', 'source'])
          .merge(['rate', 'is_active', 'created_at']);
      }
      
      console.log(`✅ Database updated with ${rateEntries.length} new crypto rates`);
    } catch (error) {
      console.error('❌ Error updating crypto rates in database:', error.message);
      throw error;
    }
  }

  // Get crypto symbol from API ID
  getCryptoSymbol(apiId) {
    const mapping = {
      'bitcoin': 'BTC',
      'ethereum': 'ETH',
      'tether': 'USDT',
      'usd-coin': 'USDC',
      'binancecoin': 'BNB',
      'cardano': 'ADA',
      'solana': 'SOL',
      'polkadot': 'DOT',
      'chainlink': 'LINK',
      'litecoin': 'LTC'
    };
    return mapping[apiId];
  }

  // Fetch all live rates (fiat + crypto)
  async fetchAllLiveRates() {
    try {
      console.log('🚀 Fetching all live exchange rates...');
      
      const [fiatRates, cryptoRates] = await Promise.all([
        this.fetchFiatRates('USD'),
        this.fetchCryptoRates()
      ]);
      
      return {
        fiat: fiatRates,
        crypto: cryptoRates,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('❌ Error fetching all live rates:', error.message);
      throw error;
    }
  }

  // Get current rates from database
  async getCurrentRates() {
    try {
      const rates = await db('exchange_rates')
        .select('*')
        .where('is_active', true)
        .orderBy('created_at', 'desc');
      
      return rates;
    } catch (error) {
      console.error('❌ Error getting current rates:', error.message);
      throw error;
    }
  }
}

module.exports = new ExchangeRateService();
