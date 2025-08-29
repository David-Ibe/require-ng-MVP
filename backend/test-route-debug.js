const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function testRouteDebug() {
  console.log('🔍 Debugging Route Response\n');

  try {
    // Test 1: Get the raw response
    console.log('1. Testing route with force refresh...');
    const response = await axios.get(`${BASE_URL}/api/exchange-rates/live/currency?refresh=true`);
    
    console.log('✅ Response status:', response.status);
    console.log('✅ Response data structure:', {
      success: response.data.success,
      hasData: !!response.data.data,
      hasFiat: !!response.data.data?.fiat,
      hasCrypto: !!response.data.data?.crypto,
      fiatCount: Object.keys(response.data.data?.fiat || {}).length,
      cryptoCount: Object.keys(response.data.data?.crypto || {}).length
    });

    // Test 2: Check crypto data specifically
    console.log('\n2. Checking crypto data...');
    const crypto = response.data.data?.crypto;
    if (crypto) {
      Object.entries(crypto).forEach(([symbol, data]) => {
        console.log(`  ${symbol}:`, {
          USD: data.USD,
          NGN: data.NGN,
          change_24h: data.change_24h
        });
      });
    }

    // Test 3: Check if we're getting real-time vs fallback data
    console.log('\n3. Checking data source...');
    const metadata = response.data.data?.metadata;
    if (metadata) {
      console.log('  Metadata:', {
        cached: metadata.cached,
        fallback: metadata.fallback,
        timestamp: metadata.timestamp
      });
    }

    // Test 4: Compare with expected real-time values
    console.log('\n4. Comparing with expected real-time values...');
    const btcData = crypto?.BTC;
    if (btcData) {
      const isRealTime = btcData.USD > 100000; // Real BTC should be > $100k
      console.log(`  BTC price: $${btcData.USD} - ${isRealTime ? '✅ Real-time' : '❌ Fallback'}`);
      console.log(`  BTC 24h change: ${btcData.change_24h}% - ${btcData.change_24h !== 0 ? '✅ Real-time' : '❌ Fallback'}`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testRouteDebug();
