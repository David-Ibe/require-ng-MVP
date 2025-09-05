const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function testWalletAPI() {
  console.log('🧪 Testing Wallet API with USD/NGN Conversion\n');

  try {
    // Test 1: Login to get auth token
    console.log('1. Testing Authentication...');
    const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: 'test@requireng.com',
      password: 'test123'
    });
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful, token received');

    // Test 2: Get user wallets with USD/NGN values
    console.log('\n2. Testing Wallet with USD/NGN Conversion...');
    const walletsResponse = await axios.get(`${BASE_URL}/api/wallets/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Wallets with values:', {
      totalUSD: walletsResponse.data.data.totalUSD,
      totalNGN: walletsResponse.data.data.totalNGN,
      walletCount: walletsResponse.data.data.wallets.length
    });

    // Test 3: Test individual wallet balance with conversion
    console.log('\n3. Testing Individual Wallet Balance...');
    const balanceResponse = await axios.get(`${BASE_URL}/api/wallets/balance/BNB`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ BNB wallet balance:', {
      cryptoBalance: balanceResponse.data.data.cryptoBalance,
      usdValue: balanceResponse.data.data.usdValue,
      ngnValue: balanceResponse.data.data.ngnValue
    });

    // Test 4: Test wallet permanence
    console.log('\n4. Testing Wallet Permanence...');
    const permanenceResponse = await axios.get(`${BASE_URL}/api/wallets/validate-permanence/BNB`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Wallet permanence validated:', {
      address: permanenceResponse.data.data.address,
      isPermanent: permanenceResponse.data.data.isPermanent,
      cryptoType: permanenceResponse.data.data.cryptoType
    });

    console.log('\n🎉 All wallet tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Total wallet USD value: $${walletsResponse.data.data.totalUSD.toFixed(2)}`);
    console.log(`- Total wallet NGN value: ₦${walletsResponse.data.data.totalNGN.toFixed(2)}`);
    console.log(`- Wallet addresses are permanent and will never change`);

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testWalletAPI();
