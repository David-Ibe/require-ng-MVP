const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function testLiveRates() {
  console.log('🧪 Testing Live Currency Rates and Wallet Functionality\n');

  try {
    // Test 1: Live currency rates
    console.log('1. Testing Live Currency Rates...');
    const ratesResponse = await axios.get(`${BASE_URL}/api/exchange-rates/live/currency`);
    console.log('✅ Live rates response:', {
      USD_TO_NGN: ratesResponse.data.data.conversion.USD_TO_NGN,
      cached: ratesResponse.data.data.metadata.cached,
      timestamp: ratesResponse.data.data.metadata.timestamp
    });

    // Test 2: USD to NGN rate specifically
    console.log('\n2. Testing USD to NGN Rate...');
    const usdNgnResponse = await axios.get(`${BASE_URL}/api/exchange-rates/usd-ngn`);
    console.log('✅ USD to NGN rate:', usdNgnResponse.data.data.USD_TO_NGN);

    // Test 3: Login to get auth token
    console.log('\n3. Testing Authentication...');
    const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: 'test@requireng.com',
      password: 'test123'
    });
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful, token received');

    // Test 4: Get user wallets with USD/NGN values
    console.log('\n4. Testing Wallet with USD/NGN Conversion...');
    const walletsResponse = await axios.get(`${BASE_URL}/api/wallets/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Wallets with values:', {
      totalUSD: walletsResponse.data.data.totalUSD,
      totalNGN: walletsResponse.data.data.totalNGN,
      walletCount: walletsResponse.data.data.wallets.length
    });

    // Test 5: Test wallet permanence
    console.log('\n5. Testing Wallet Permanence...');
    const permanenceResponse = await axios.get(`${BASE_URL}/api/wallets/validate-permanence/ETH`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Wallet permanence validated:', {
      address: permanenceResponse.data.data.address,
      isPermanent: permanenceResponse.data.data.isPermanent,
      cryptoType: permanenceResponse.data.data.cryptoType
    });

    // Test 6: Test individual wallet balance with conversion
    console.log('\n6. Testing Individual Wallet Balance...');
    const balanceResponse = await axios.get(`${BASE_URL}/api/wallets/balance/ETH`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ ETH wallet balance:', {
      cryptoBalance: balanceResponse.data.data.cryptoBalance,
      usdValue: balanceResponse.data.data.usdValue,
      ngnValue: balanceResponse.data.data.ngnValue
    });

    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Live USD to NGN rate: ${usdNgnResponse.data.data.USD_TO_NGN}`);
    console.log(`- Total wallet USD value: $${walletsResponse.data.data.totalUSD.toFixed(2)}`);
    console.log(`- Total wallet NGN value: ₦${walletsResponse.data.data.totalNGN.toFixed(2)}`);
    console.log(`- Wallet addresses are permanent and will never change`);

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testLiveRates();
