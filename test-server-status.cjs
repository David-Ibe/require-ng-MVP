const axios = require('axios');

/**
 * Simple Server Status Test
 */
async function testServerStatus() {
  console.log('🧪 Testing Server Status...\n');
  
  try {
    // Test basic health endpoint
    console.log('1️⃣ Testing Basic Health Endpoint...');
    const healthResponse = await axios.get('http://localhost:5000/health', {
      timeout: 5000
    });
    console.log('✅ Server is running');
    console.log(`Status: ${healthResponse.data.status}`);
    console.log(`Uptime: ${healthResponse.data.uptime}\n`);
    
    // Test exchange rates endpoint (this should work)
    console.log('2️⃣ Testing Exchange Rates Endpoint...');
    const exchangeResponse = await axios.get('http://localhost:5000/api/exchange-rates/live', {
      timeout: 10000
    });
    console.log('✅ Exchange rates endpoint working');
    console.log(`Response time: ${Date.now() - Date.now()}ms`);
    console.log(`Cached: ${exchangeResponse.data.cached || false}\n`);
    
    // Test new endpoints we created
    const newEndpoints = [
      { name: 'RPC Providers Status', url: '/api/rpc-providers/status' },
      { name: 'Database Performance', url: '/api/database/performance' },
      { name: 'RPC Health', url: '/api/rpc-providers/health' },
      { name: 'Database Health', url: '/api/database/health' }
    ];
    
    console.log('3️⃣ Testing New Endpoints...');
    for (const endpoint of newEndpoints) {
      try {
        const response = await axios.get(`http://localhost:5000${endpoint.url}`, {
          timeout: 5000,
          headers: {
            'Authorization': 'Bearer test-token'
          }
        });
        console.log(`✅ ${endpoint.name}: ${response.status}`);
      } catch (error) {
        const status = error.response?.status || 'Error';
        console.log(`❌ ${endpoint.name}: ${status} - ${error.response?.data?.error?.message || error.message}`);
      }
    }
    
    console.log('\n🎯 Server Status Test Complete!');
    
  } catch (error) {
    console.error('❌ Server status test failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Server is not running. Please start the server first.');
    }
  }
}

testServerStatus();
