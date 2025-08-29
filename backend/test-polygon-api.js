const axios = require('axios');

const POLYGON_API_KEY = 'I1lASC5DWjVksxuJLB7rrGgRtsHRwo3s';
const POLYGON_BASE_URL = 'https://api.polygon.io';

async function testPolygonAPI() {
  console.log('🧪 Testing Polygon.io API Integration\n');

  try {
    // Test 1: Check API key validity
    console.log('1. Testing API Key Validity...');
    const testResponse = await axios.get(`${POLYGON_BASE_URL}/v2/snapshot/locale/global/markets/crypto/tickers/X:BTCUSD`, {
      params: { apikey: POLYGON_API_KEY },
      timeout: 10000
    });
    console.log('✅ API Key is valid');
    console.log('Response status:', testResponse.status);

    // Test 2: Test crypto rates
    console.log('\n2. Testing Crypto Rates...');
    const cryptoPairs = [
      'X:BTCUSD', 'X:ETHUSD', 'X:USDTUSD', 'X:BNBUSD', 'X:TRXUSD'
    ];
    
    for (const pair of cryptoPairs) {
      try {
        const response = await axios.get(`${POLYGON_BASE_URL}/v2/snapshot/locale/global/markets/crypto/tickers/${pair}`, {
          params: { apikey: POLYGON_API_KEY },
          timeout: 10000
        });
        
        if (response.data && response.data.results) {
          const result = response.data.results;
          console.log(`✅ ${pair}:`, {
            price: result.last?.p,
            change: result.last?.p - result.prevDay?.p,
            volume: result.last?.v
          });
        } else {
          console.log(`❌ ${pair}: No data in response`);
        }
      } catch (error) {
        console.log(`❌ ${pair}: ${error.response?.status} - ${error.response?.data?.error || error.message}`);
      }
    }

    // Test 3: Test fiat conversion
    console.log('\n3. Testing Fiat Conversion...');
    try {
      const fiatResponse = await axios.get(`${POLYGON_BASE_URL}/v1/conversion/USD/NGN`, {
        params: { apikey: POLYGON_API_KEY },
        timeout: 10000
      });
      
      if (fiatResponse.data) {
        console.log('✅ USD/NGN conversion:', fiatResponse.data);
      } else {
        console.log('❌ USD/NGN: No data in response');
      }
    } catch (error) {
      console.log(`❌ USD/NGN conversion: ${error.response?.status} - ${error.response?.data?.error || error.message}`);
    }

    // Test 4: Check API limits
    console.log('\n4. Checking API Limits...');
    try {
      const limitsResponse = await axios.get(`${POLYGON_BASE_URL}/v1/meta/status`, {
        params: { apikey: POLYGON_API_KEY },
        timeout: 10000
      });
      console.log('✅ API Status:', limitsResponse.data);
    } catch (error) {
      console.log(`❌ API Status: ${error.response?.status} - ${error.response?.data?.error || error.message}`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testPolygonAPI();
