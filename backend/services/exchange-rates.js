const axios = require('axios');
const { supabaseAdmin } = require('../config/supabase');
const enhancedCaching = require('./enhancedCachingService');

class ExchangeRateService {
  constructor() {
    this.apis = {
      coingecko: 'https://api.coingecko.com/api/v3',
      exchangerate: 'https://api.exchangerate-api.com/v4/latest',
      fixer: 'https://api.fixer.io/latest'
    };

    // Standardized cache with uniform TTL for all rate types
    this.cache = {
      fiat: { data: null, expiresAt: 0 },
      crypto: { data: null, expiresAt: 0 },
      combined: { data: null, expiresAt: 0 },
      ttlMs: 5 * 60 * 1000 // 5 minutes for uniform fresh rates across app
    };
  }

  // Enhanced fiat rates fetching with ExchangeRate API as primary source
  async fetchFiatRates(baseCurrency = 'USD') {
    try {
      console.log(`🔄 Fetching live fiat rates for ${baseCurrency} using ExchangeRate API...`);
      
      // Primary: ExchangeRate API for comprehensive fiat rates
      const response = await axios.get(`${this.apis.exchangerate}/USD`, { timeout: 8000 });
      
      if (response.data && response.data.rates) {
        const rates = {
          USD: 1,
          NGN: response.data.rates.NGN || 1600,
          EUR: response.data.rates.EUR || 0.85,
          GBP: response.data.rates.GBP || 0.75,
          JPY: response.data.rates.JPY || 150,
          CAD: response.data.rates.CAD || 1.35,
          AUD: response.data.rates.AUD || 1.50,
          CHF: response.data.rates.CHF || 0.90,
          CNY: response.data.rates.CNY || 7.20,
          INR: response.data.rates.INR || 83,
          BRL: response.data.rates.BRL || 5.00
        };
        
        const timestamp = new Date();
        try {
          await this.updateRatesInDatabase(rates, baseCurrency, 'exchangerate', timestamp);
        } catch (dbError) {
          console.warn('⚠️ Skipping DB write for fiat rates (live):', dbError.message);
        }
        
        console.log(`✅ Live fiat rates updated via ExchangeRate API: ${Object.keys(rates).length} currencies`);
        return rates;
      }
      
      throw new Error('No data received from ExchangeRate API');
      
    } catch (error) {
      console.error('❌ Error fetching fiat rates from ExchangeRate API:', error.message);
      
      // NO FALLBACK - Try database only
      try {
        const dbRates = await this.getCurrentRates();
        if (dbRates && dbRates.length > 0) {
          console.log('✅ Using database rates');
          // Transform db rates into same format as API response
          const formattedRates = {};
          dbRates.forEach(rate => {
            formattedRates[rate.to_currency] = parseFloat(rate.rate);
          });
          return formattedRates;
        }
      } catch (dbError) {
        console.error('❌ Database also failed:', dbError.message);
      }
      
      // NO MOCK DATA - Throw error
      throw new Error('Failed to fetch fiat rates from API and database');
    }
  }

  // Enhanced crypto rates fetching with CoinGecko (free and reliable)
  async fetchCryptoRates() {
    try {
      console.log('🔄 Fetching live crypto rates using CoinGecko...');
      
      // Check if CoinGecko is circuit breaker open
      if (enhancedCaching.isCircuitBreakerOpen('coingecko')) {
        console.log('⚠️ CoinGecko circuit breaker is OPEN, using cached data');
        const cached = await enhancedCaching.getCachedExchangeRates();
        if (cached && cached.crypto) {
          return cached.crypto;
        }
      }
      
      // CoinGecko crypto IDs
      const cryptoIds = [
        'bitcoin', 'ethereum', 'tether', 'usd-coin', 'binancecoin',
        'cardano', 'solana', 'polkadot', 'chainlink', 'litecoin',
        'tron', 'stellar', 'ripple', 'dogecoin', 'matic-network'
      ];
      
      const response = await axios.get(`${this.apis.coingecko}/simple/price`, {
        params: {
          ids: cryptoIds.join(','),
          vs_currencies: 'usd,ngn',
          include_24hr_change: true,
          include_24hr_vol: true,
          include_market_cap: true
        },
        timeout: 8000
      });
      
      if (response.data) {
        const cryptoRates = {};
        const usdToNgnRate = response.data.bitcoin?.ngn / response.data.bitcoin?.usd || 1600;
        
        Object.entries(response.data).forEach(([cryptoId, data]) => {
          const symbol = this.getCryptoSymbolFromCoinGecko(cryptoId);
          if (symbol) {
            cryptoRates[symbol] = {
              USD: data.usd || 0,
              NGN: data.ngn || (data.usd * usdToNgnRate),
              change_24h: data.usd_24h_change || 0,
              volume_24h: data.usd_24h_vol || 0,
              market_cap: data.usd_market_cap || 0
            };
          }
        });
        
        const timestamp = new Date();
        try {
          await this.updateCryptoRatesInDatabase(cryptoRates, 'coingecko', timestamp);
        } catch (dbError) {
          console.warn('⚠️ Skipping DB write for crypto rates (live):', dbError.message);
        }
        
        // Record success for circuit breaker
        enhancedCaching.recordApiSuccess('coingecko');
        
        console.log(`✅ Live crypto rates updated via CoinGecko: ${Object.keys(cryptoRates).length} cryptocurrencies`);
        return cryptoRates;
      }
      
      throw new Error('No data received from CoinGecko');
      
    } catch (error) {
      console.error('❌ Error fetching crypto rates from CoinGecko:', error.message);
      
      // Record failure for circuit breaker
      if (error.response?.status === 429 || error.message.includes('429')) {
        enhancedCaching.recordApiFailure('coingecko');
      }
      
      // NO FALLBACK - Throw error
      throw new Error('Failed to fetch crypto rates from CoinGecko API');
    }
  }

  // Get crypto symbol from CoinGecko ID
  getCryptoSymbolFromCoinGecko(coinGeckoId) {
    const mapping = {
      'bitcoin': 'BTC',
      'ethereum': 'ETH',
      'tether': 'USDT',
      'binancecoin': 'BNB',
      'cardano': 'ADA',
      'solana': 'SOL',
      'polkadot': 'DOT',
      'chainlink': 'LINK',
      'litecoin': 'LTC',
      'tron': 'TRX',
      'stellar': 'XLM',
      'ripple': 'XRP',
      'dogecoin': 'DOGE',
      'matic-network': 'MATIC'
    };
    return mapping[coinGeckoId];
  }

  // Convert crypto amount to USD using CoinGecko
  async convertToUSD(cryptoId, amount) {
    try {
      const response = await axios.get(`${this.apis.coingecko}/simple/price`, {
        params: {
          ids: cryptoId,
          vs_currencies: 'usd'
        },
        timeout: 10000
      });

      if (response.data && response.data[cryptoId] && response.data[cryptoId].usd) {
        const price = response.data[cryptoId].usd;
        return amount * price;
      }
      return 0;
    } catch (error) {
      console.error(`Error converting ${cryptoId} to USD via CoinGecko:`, error.message);
      return 0;
    }
  }

  // Convert crypto amount to NGN using Polygon.io
  async convertToNGN(cryptoId, amount) {
    try {
      const usdValue = await this.convertToUSD(cryptoId, amount);
      const usdToNgnRate = await this.getUSDToNGNRate();
      return usdValue * usdToNgnRate;
    } catch (error) {
      console.error(`Error converting ${cryptoId} to NGN:`, error.message);
      return 0;
    }
  }

  // Get USD to NGN rate using CoinGecko
  async getUSDToNGNRate() {
    try {
      const response = await axios.get(`${this.apis.coingecko}/simple/price`, {
        params: {
          ids: 'bitcoin',
          vs_currencies: 'usd,ngn'
        },
        timeout: 10000
      });

      if (response.data && response.data.bitcoin) {
        const btcData = response.data.bitcoin;
        return btcData.ngn / btcData.usd;
      }
      throw new Error('No USD to NGN rate available from API');
    } catch (error) {
      console.error('Error getting USD to NGN rate from CoinGecko:', error.message);
      throw error;
    }
  }



  // Update rates in database
  async updateRatesInDatabase(rates, baseCurrency, source, timestamp) {
    try {
      // Deactivate old rates for this source
      if (supabaseAdmin) {
        await supabaseAdmin
          .from('exchange_rates')
          .update({ is_active: false })
          .eq('source', source);
      }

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
      if (supabaseAdmin) {
        for (const entry of rateEntries) {
          await supabaseAdmin
            .from('exchange_rates')
            .upsert(entry, { 
              onConflict: 'from_currency,to_currency,source' 
            });
        }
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
      if (supabaseAdmin) {
        await supabaseAdmin
          .from('exchange_rates')
          .update({ is_active: false })
          .eq('source', source)
          .in('from_currency', ['BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'XRP', 'LTC']);
      }

      // Insert new crypto rates with conflict resolution
      const rateEntries = Object.entries(rates).map(([symbol, rate]) => {
        return {
          from_currency: symbol,
          to_currency: 'USD', // All crypto rates are to USD
          rate: parseFloat(rate.USD), // Store USD rate
          source: source,
          is_active: true,
          created_at: timestamp
        };
      });

      // Use upsert to handle duplicates
      if (supabaseAdmin) {
        for (const entry of rateEntries) {
          await supabaseAdmin
            .from('exchange_rates')
            .upsert(entry, { 
              onConflict: 'from_currency,to_currency,source' 
            });
        }
      }
      
      console.log(`✅ Database updated with ${rateEntries.length} new crypto rates`);
    } catch (error) {
      console.error('❌ Error updating crypto rates in database:', error.message);
      throw error;
    }
  }

  // Get crypto ID mapping for API calls - only the 7 desired cryptocurrencies
  getCryptoIdMapping() {
    return {
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'BNB': 'binancecoin',
      'USDT': 'tether',
      'SOL': 'solana',
      'XRP': 'ripple',
      'LTC': 'litecoin'
    };
  }

  // Fetch all live rates (fiat + crypto)
  async fetchAllLiveRates() {
    try {
      console.log('🚀 Fetching all live exchange rates...');
      
      const [fiatRates, cryptoRates] = await Promise.all([
        this.fetchFiatRates('USD'),
        this.fetchCryptoRates()
      ]);
      
      const combined = {
        fiat: fiatRates,
        crypto: cryptoRates,
        timestamp: new Date()
      };

      // Update cache
      this.cache.combined = combined;
      this.cache.expiresAt = Date.now() + this.cache.ttlMs;

      return combined;
    } catch (error) {
      console.error('❌ Error fetching all live rates:', error.message);
      // NO FALLBACK - Throw error
      throw new Error('Failed to fetch all exchange rates');
    }
  }

  // Get rates with caching (optionally force refresh)
  async getRatesCached(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && this.cache.combined && now < this.cache.expiresAt) {
      return { ...this.cache.combined, cached: true };
    }
    const live = await this.fetchAllLiveRates();
    return { ...live, cached: false };
  }

  // Get current rates from database
  async getCurrentRates() {
    try {
      if (!supabaseAdmin) {
        return {};
      }
      
      const { data: rates } = await supabaseAdmin
        .from('exchange_rates')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      
      return rates;
    } catch (error) {
      console.error('❌ Error getting current rates:', error.message);
      throw error;
    }
  }

  // Get multiple crypto prices
  async getMultiplePrices(cryptoIds) {
    try {
      const response = await axios.get(`${this.apis.coingecko}/simple/price`, {
        params: {
          ids: cryptoIds.join(','),
          vs_currencies: 'usd,ngn'
        },
        timeout: 10000
      });

      if (response.data) {
        const prices = { usd: {}, ngn: {} };
        Object.entries(response.data).forEach(([cryptoId, rates]) => {
          prices.usd[cryptoId] = rates.usd || 0;
          prices.ngn[cryptoId] = rates.ngn || 0;
        });
        return prices;
      }
      return { usd: {}, ngn: {} };
    } catch (error) {
      console.error('Error getting multiple prices:', error.message);
      return { usd: {}, ngn: {} };
    }
  }

  // Get USD to NGN rate using CoinGecko
  async getUSDToNGNRate() {
    try {
      const response = await axios.get(`${this.apis.coingecko}/simple/price`, {
        params: {
          ids: 'bitcoin',
          vs_currencies: 'usd,ngn'
        },
        timeout: 10000
      });

      if (response.data && response.data.bitcoin) {
        const btcData = response.data.bitcoin;
        return btcData.ngn / btcData.usd;
      }
      throw new Error('No USD to NGN rate available from API');
    } catch (error) {
      console.error('Error getting USD to NGN rate from CoinGecko:', error.message);
      throw error;
    }
  }

  // Alias for getRatesCached to maintain compatibility
  async getLiveRates(forceRefresh = false) {
    return await this.getRatesCached(forceRefresh);
  }
}

module.exports = new ExchangeRateService();
