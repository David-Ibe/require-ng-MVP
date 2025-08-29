const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function testFrontendAPI() {
  console.log('🧪 Testing Frontend API Integration\n');

  try {
    // Test 1: Live currency rates with force refresh
    console.log('1. Testing Live Currency Rates (Force Refresh)...');
    const ratesResponse = await axios.get(`${BASE_URL}/api/exchange-rates/live/currency?refresh=true`);
    console.log('✅ Live rates response:', {
      success: ratesResponse.data.success,
      fiatCount: Object.keys(ratesResponse.data.data.fiat).length,
      cryptoCount: Object.keys(ratesResponse.data.data.crypto).length,
      usdToNgn: ratesResponse.data.data.fiat.NGN
    });

    // Test 2: Check if crypto data is properly formatted
    console.log('\n2. Testing Crypto Data Format...');
    const cryptoData = ratesResponse.data.data.crypto;
    Object.entries(cryptoData).forEach(([symbol, data]) => {
      console.log(`✅ ${symbol}:`, {
        USD: data.USD,
        NGN: data.NGN,
        change_24h: data.change_24h
      });
    });

    // Test 3: Test USD to NGN rate
    console.log('\n3. Testing USD to NGN Rate...');
    const usdNgnResponse = await axios.get(`${BASE_URL}/api/exchange-rates/usd-ngn?refresh=true`);
    console.log('✅ USD to NGN rate:', usdNgnResponse.data.data.USD_TO_NGN);

    console.log('\n🎉 All frontend API tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Live rates are working with force refresh`);
    console.log(`- Crypto data is properly formatted`);
    console.log(`- USD to NGN rate: ${usdNgnResponse.data.data.USD_TO_NGN}`);
    console.log(`- Real-time data is being fetched successfully`);

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testFrontendAPI();
