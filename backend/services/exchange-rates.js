const axios = require('axios');
const knex = require('knex');
const knexfile = require('../knexfile');

const db = knex(knexfile.development);

class ExchangeRateService {
  constructor() {
    this.apis = {
      polygon: 'https://api.polygon.io',
      coingecko: 'https://api.coingecko.com/api/v3',
      exchangerate: 'https://api.exchangerate-api.com/v4/latest',
      fixer: 'https://api.fixer.io/latest'
    };

    // Polygon.io API key
    this.polygonApiKey = 'I1lASC5DWjVksxuJLB7rrGgRtsHRwo3s';

    // Enhanced cache with separate caches for different data types
    this.cache = {
      fiat: { data: null, expiresAt: 0 },
      crypto: { data: null, expiresAt: 0 },
      combined: { data: null, expiresAt: 0 },
      ttlMs: 10 * 60 * 1000 // 10 minutes to conserve CoinGecko API quota
    };
  }

  // Enhanced fiat rates fetching with Polygon.io as primary source
  async fetchFiatRates(baseCurrency = 'USD') {
    try {
      console.log(`🔄 Fetching live fiat rates for ${baseCurrency} using Polygon.io...`);
      
      // Primary: Polygon.io for comprehensive fiat rates
      const fiatPairs = [
        'USD/NGN', 'USD/EUR', 'USD/GBP', 'USD/JPY', 'USD/CAD', 
        'USD/AUD', 'USD/CHF', 'USD/CNY', 'USD/INR', 'USD/BRL'
      ];
      
      const rates = { USD: 1 }; // Base currency
      
      // Fetch rates from Polygon.io
      for (const pair of fiatPairs) {
        try {
          const response = await axios.get(
            `${this.apis.polygon}/v1/conversion/${pair}`,
            {
              params: { apikey: this.polygonApiKey },
              timeout: 10000
            }
          );
          
          if (response.data && response.data.converted) {
            const currency = pair.split('/')[1];
            rates[currency] = response.data.converted;
          }
        } catch (pairError) {
          console.warn(`Failed to fetch ${pair} from Polygon.io:`, pairError.message);
        }
      }
      
      // Fallback rates if Polygon.io fails for some pairs
      const fallbackRates = {
        NGN: 1600, EUR: 0.85, GBP: 0.75, JPY: 150, CAD: 1.35,
        AUD: 1.50, CHF: 0.90, CNY: 7.20, INR: 83, BRL: 5.00
      };
      
      // Use fallback for any missing rates
      Object.keys(fallbackRates).forEach(currency => {
        if (!rates[currency]) {
          rates[currency] = fallbackRates[currency];
        }
      });
      
      const timestamp = new Date();
      await this.updateRatesInDatabase(rates, baseCurrency, 'polygon', timestamp);
      
      console.log(`✅ Live fiat rates updated via Polygon.io: ${Object.keys(rates).length} currencies`);
      return rates;
      
    } catch (error) {
      console.error('❌ Error fetching fiat rates from Polygon.io:', error.message);
      
      // Fallback 1: ExchangeRate API
      try {
        const fallbackResponse = await axios.get(`${this.apis.exchangerate}/USD`, { timeout: 8000 });
        if (fallbackResponse.data && fallbackResponse.data.rates) {
          const rates = {
            USD: 1,
            NGN: fallbackResponse.data.rates.NGN || 1600,
            EUR: fallbackResponse.data.rates.EUR || 0.85,
            GBP: fallbackResponse.data.rates.GBP || 0.75,
            JPY: fallbackResponse.data.rates.JPY || 150,
            CAD: fallbackResponse.data.rates.CAD || 1.35,
            AUD: fallbackResponse.data.rates.AUD || 1.50,
            CHF: fallbackResponse.data.rates.CHF || 0.90,
            CNY: fallbackResponse.data.rates.CNY || 7.20,
            INR: fallbackResponse.data.rates.INR || 83,
            BRL: fallbackResponse.data.rates.BRL || 5.00
          };
          
          console.log(`✅ Fallback fiat rates from ExchangeRate API: ${Object.keys(rates).length} currencies`);
          return rates;
        }
      } catch (fallbackError) {
        console.error('❌ Fallback ExchangeRate API failed:', fallbackError.message);
      }
      
      // Fallback 2: Static rates
      const staticRates = {
        USD: 1,
        NGN: 1600,
        EUR: 0.85,
        GBP: 0.75,
        JPY: 150,
        CAD: 1.35,
        AUD: 1.50,
        CHF: 0.90,
        CNY: 7.20,
        INR: 83,
        BRL: 5.00
      };
      console.warn('⚠️ Using static fallback fiat rates:', staticRates);
      return staticRates;
    }
  }

  // Enhanced crypto rates fetching with CoinGecko (free and reliable)
  async fetchCryptoRates() {
    try {
      console.log('🔄 Fetching live crypto rates using CoinGecko...');
      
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
        timeout: 15000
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
        await this.updateCryptoRatesInDatabase(cryptoRates, 'coingecko', timestamp);
        
        console.log(`✅ Live crypto rates updated via CoinGecko: ${Object.keys(cryptoRates).length} cryptocurrencies`);
        return cryptoRates;
      }
      
      throw new Error('No data received from CoinGecko');
      
    } catch (error) {
      console.error('❌ Error fetching crypto rates from CoinGecko:', error.message);
      
      // Enhanced fallback with static rates
      const fallback = {
        BTC: {
          USD: 85000,
          NGN: 85000 * 1600,
          change_24h: 0,
          volume_24h: 0,
          market_cap: 0
        },
        ETH: {
          USD: 2800,
          NGN: 2800 * 1600,
          change_24h: 0,
          volume_24h: 0,
          market_cap: 0
        },
        USDT: {
          USD: 1.0,
          NGN: 1600,
          change_24h: 0,
          volume_24h: 0,
          market_cap: 0
        },
        BNB: {
          USD: 300,
          NGN: 300 * 1600,
          change_24h: 0,
          volume_24h: 0,
          market_cap: 0
        },
        TRX: {
          USD: 0.08,
          NGN: 0.08 * 1600,
          change_24h: 0,
          volume_24h: 0,
          market_cap: 0
        }
      };
      console.warn('⚠️ Using enhanced fallback crypto rates');
      return fallback;
    }
  }

  // Get crypto symbol from CoinGecko ID
  getCryptoSymbolFromCoinGecko(coinGeckoId) {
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
      'litecoin': 'LTC',
      'tron': 'TRX',
      'stellar': 'XLM',
      'ripple': 'XRP',
      'dogecoin': 'DOGE',
      'matic-network': 'MATIC'
    };
    return mapping[coinGeckoId];
  }

  // Convert crypto amount to USD using Polygon.io
  async convertToUSD(cryptoId, amount) {
    try {
      const polygonSymbol = this.getPolygonSymbol(cryptoId);
      if (!polygonSymbol) return 0;

      const response = await axios.get(
        `${this.apis.polygon}/v2/snapshot/locale/global/markets/crypto/tickers/${polygonSymbol}`,
        {
          params: { apikey: this.polygonApiKey },
          timeout: 10000
        }
      );

      if (response.data && response.data.results && response.data.results.last) {
        const price = response.data.results.last.p;
        return amount * price;
      }
      return 0;
    } catch (error) {
      console.error(`Error converting ${cryptoId} to USD via Polygon.io:`, error.message);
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

  // Get USD to NGN rate using Polygon.io
  async getUSDToNGNRate() {
    try {
      const response = await axios.get(
        `${this.apis.polygon}/v1/conversion/USD/NGN`,
        {
          params: { apikey: this.polygonApiKey },
          timeout: 10000
        }
      );

      if (response.data && response.data.converted) {
        return response.data.converted;
      }
      return 1600; // Fallback rate
    } catch (error) {
      console.error('Error getting USD to NGN rate from Polygon.io:', error.message);
      return 1600; // Fallback rate
    }
  }

  // Get Polygon.io symbol from crypto ID
  getPolygonSymbol(cryptoId) {
    const mapping = {
      'bitcoin': 'X:BTCUSD',
      'ethereum': 'X:ETHUSD',
      'tether': 'X:USDTUSD',
      'usd-coin': 'X:USDCUSD',
      'binancecoin': 'X:BNBUSD',
      'cardano': 'X:ADAUSD',
      'solana': 'X:SOLUSD',
      'polkadot': 'X:DOTUSD',
      'chainlink': 'X:LINKUSD',
      'litecoin': 'X:LTCUSD',
      'tron': 'X:TRXUSD',
      'stellar': 'X:XLMUSD',
      'ripple': 'X:XRPUSD',
      'dogecoin': 'X:DOGEUSD',
      'matic-network': 'X:MATICUSD'
    };
    return mapping[cryptoId];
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

  // Get crypto ID mapping for API calls
  getCryptoIdMapping() {
    return {
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'USDT': 'tether',
      'USDC': 'usd-coin',
      'BNB': 'binancecoin',
      'ADA': 'cardano',
      'SOL': 'solana',
      'DOT': 'polkadot',
      'LINK': 'chainlink',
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
      // Compose from individual fallbacks
      const combined = {
        fiat: { USD: 1, NGN: 1600 },
        crypto: { BTC: { USD: 85000, NGN: 85000 * 1600 }, ETH: { USD: 2800, NGN: 2800 * 1600 }, USDT: { USD: 1.0, NGN: 1600 } },
        timestamp: new Date(),
        fallback: true
      };
      console.warn('⚠️ Returning combined fallback rates.');
      return combined;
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
      return 1600; // Fallback rate
    } catch (error) {
      console.error('Error getting USD to NGN rate from CoinGecko:', error.message);
      return 1600; // Fallback rate
    }
  }
}

module.exports = new ExchangeRateService();
