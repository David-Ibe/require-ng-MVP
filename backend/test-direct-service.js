const exchangeRateService = require('./services/exchange-rates');

async function testDirectService() {
  console.log('🔍 Testing Direct Service Call\n');

  try {
    // Clear cache and force refresh
    exchangeRateService.cache.combined = null;
    exchangeRateService.cache.expiresAt = 0;

    // Get rates directly from service
    console.log('1. Getting rates from service...');
    const liveRates = await exchangeRateService.getRatesCached(true);
    
    console.log('✅ Service returned:', {
      fiatCount: Object.keys(liveRates.fiat || {}).length,
      cryptoCount: Object.keys(liveRates.crypto || {}).length,
      hasFallback: liveRates.fallback || false,
      isCached: liveRates.cached || false
    });

    // Check crypto data structure
    console.log('\n2. Checking crypto data structure...');
    if (liveRates.crypto) {
      Object.entries(liveRates.crypto).forEach(([symbol, data]) => {
        console.log(`  ${symbol}:`, {
          type: typeof data,
          isObject: typeof data === 'object',
          keys: typeof data === 'object' ? Object.keys(data) : 'N/A',
          USD: typeof data === 'object' ? data.USD : data,
          change_24h: typeof data === 'object' ? data.change_24h : 'N/A'
        });
      });
    }

    // Check fiat data
    console.log('\n3. Checking fiat data...');
    if (liveRates.fiat) {
      console.log('  Fiat rates:', liveRates.fiat);
    }

    // Simulate what the route should do
    console.log('\n4. Simulating route formatting...');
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
      }
    };

    console.log('✅ Formatted rates result:');
    Object.entries(formattedRates.crypto).forEach(([symbol, data]) => {
      console.log(`  ${symbol}:`, {
        USD: data.USD,
        NGN: data.NGN,
        change_24h: data.change_24h
      });
    });

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testDirectService();
