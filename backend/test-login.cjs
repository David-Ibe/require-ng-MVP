const axios = require('axios');

async function testLogin() {
  try {
    console.log('🧪 Testing login endpoint...');
    
    // Test login
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'test@example.com',
      password: 'password'
    }, {
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (loginResponse.data.success) {
      console.log('✅ Login successful!');
      console.log('Token:', loginResponse.data.token);
      console.log('User:', loginResponse.data.user);
      
      // Test wallets endpoint
      const walletsResponse = await axios.get('http://localhost:5000/api/wallets/me', {
        headers: {
          'Authorization': `Bearer ${loginResponse.data.token}`
        },
        timeout: 10000
      });
      
      if (walletsResponse.data.success) {
        console.log('✅ Wallets endpoint successful!');
        console.log('Wallets:', walletsResponse.data.data.wallets.length);
        console.log('Total USD:', walletsResponse.data.data.totalUSD);
        console.log('Total NGN:', walletsResponse.data.data.totalNGN);
        
        // Show BNB wallet specifically
        const bnbWallet = walletsResponse.data.data.wallets.find(w => w.cryptoType === 'BNB');
        if (bnbWallet) {
          console.log('💰 BNB Wallet:');
          console.log('  Balance:', bnbWallet.balance);
          console.log('  USD Value:', bnbWallet.usdValue);
          console.log('  NGN Value:', bnbWallet.ngnValue);
        }
      } else {
        console.log('❌ Wallets endpoint failed:', walletsResponse.data);
      }
      
    } else {
      console.log('❌ Login failed:', loginResponse.data);
    }
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

testLogin();
