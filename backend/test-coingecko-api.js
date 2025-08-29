const axios = require('axios');

const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

async function testCoinGeckoAPI() {
  console.log('🧪 Testing CoinGecko API Integration\n');

  try {
    // Test 1: Check API status
    console.log('1. Testing API Status...');
    const statusResponse = await axios.get(`${COINGECKO_BASE_URL}/ping`);
    console.log('✅ API Status:', statusResponse.data);

    // Test 2: Test crypto rates
    console.log('\n2. Testing Crypto Rates...');
    const cryptoIds = [
      'bitcoin', 'ethereum', 'tether', 'binancecoin', 'tron'
    ];
    
    const response = await axios.get(`${COINGECKO_BASE_URL}/simple/price`, {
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
      console.log('✅ Crypto rates received:');
      Object.entries(response.data).forEach(([cryptoId, data]) => {
        console.log(`  ${cryptoId.toUpperCase()}:`, {
          USD: data.usd,
          NGN: data.ngn,
          '24h_change': data.usd_24h_change,
          '24h_volume': data.usd_24h_vol,
          'market_cap': data.usd_market_cap
        });
      });
    } else {
      console.log('❌ No data received');
    }

    // Test 3: Test USD to NGN rate calculation
    console.log('\n3. Testing USD to NGN Rate Calculation...');
    if (response.data && response.data.bitcoin) {
      const btcData = response.data.bitcoin;
      const usdToNgnRate = btcData.ngn / btcData.usd;
      console.log('✅ USD to NGN rate:', usdToNgnRate);
    }

    // Test 4: Test market data
    console.log('\n4. Testing Market Data...');
    const marketResponse = await axios.get(`${COINGECKO_BASE_URL}/coins/markets`, {
      params: {
        vs_currency: 'usd',
        ids: 'bitcoin,ethereum',
        order: 'market_cap_desc',
        per_page: 2,
        page: 1,
        sparkline: false
      },
      timeout: 15000
    });
    
    if (marketResponse.data && marketResponse.data.length > 0) {
      console.log('✅ Market data received:');
      marketResponse.data.forEach(coin => {
        console.log(`  ${coin.symbol.toUpperCase()}:`, {
          price: coin.current_price,
          '24h_change': coin.price_change_percentage_24h,
          'market_cap': coin.market_cap,
          'volume': coin.total_volume
        });
      });
    }

    console.log('\n🎉 All CoinGecko API tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log('- CoinGecko API is working correctly');
    console.log('- Real-time crypto data is available');
    console.log('- 24h changes, volume, and market cap data included');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testCoinGeckoAPI();
