const exchangeRateService = require('./services/exchange-rates');

async function debugService() {
  console.log('🔍 Debugging Exchange Rate Service\n');

  try {
    // Test 1: Clear cache and force refresh
    console.log('1. Clearing cache and forcing refresh...');
    exchangeRateService.cache.combined = null;
    exchangeRateService.cache.expiresAt = 0;

    // Test 2: Test crypto rates directly
    console.log('\n2. Testing crypto rates directly...');
    try {
      const cryptoRates = await exchangeRateService.fetchCryptoRates();
      console.log('✅ Crypto rates result:', {
        count: Object.keys(cryptoRates).length,
        symbols: Object.keys(cryptoRates),
        sample: cryptoRates.BTC
      });
    } catch (error) {
      console.error('❌ Crypto rates error:', error.message);
    }

    // Test 3: Test fiat rates directly
    console.log('\n3. Testing fiat rates directly...');
    try {
      const fiatRates = await exchangeRateService.fetchFiatRates();
      console.log('✅ Fiat rates result:', {
        count: Object.keys(fiatRates).length,
        currencies: Object.keys(fiatRates),
        usdToNgn: fiatRates.NGN
      });
    } catch (error) {
      console.error('❌ Fiat rates error:', error.message);
    }

    // Test 4: Test combined rates
    console.log('\n4. Testing combined rates...');
    try {
      const combinedRates = await exchangeRateService.fetchAllLiveRates();
      console.log('✅ Combined rates result:', {
        fiatCount: Object.keys(combinedRates.fiat).length,
        cryptoCount: Object.keys(combinedRates.crypto).length,
        hasFallback: combinedRates.fallback || false,
        sampleCrypto: combinedRates.crypto.BTC
      });
    } catch (error) {
      console.error('❌ Combined rates error:', error.message);
    }

    // Test 5: Test cached rates
    console.log('\n5. Testing cached rates with force refresh...');
    try {
      const cachedRates = await exchangeRateService.getRatesCached(true);
      console.log('✅ Cached rates result:', {
        fiatCount: Object.keys(cachedRates.fiat).length,
        cryptoCount: Object.keys(cachedRates.crypto).length,
        isCached: cachedRates.cached || false,
        hasFallback: cachedRates.fallback || false,
        sampleCrypto: cachedRates.crypto.BTC
      });
    } catch (error) {
      console.error('❌ Cached rates error:', error.message);
    }

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }
}

// Run the debug
debugService();
