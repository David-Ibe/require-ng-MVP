const axios = require('axios');

/**
 * Test RPC Provider Failover System
 */
async function testRPCFailoverSystem() {
  console.log('🧪 Testing RPC Provider Failover System...\n');
  
  try {
    // Test 1: RPC Provider Status
    console.log('1️⃣ Testing RPC Provider Status...');
    
    const statusResponse = await axios.get('http://localhost:5000/api/rpc-providers/status', {
      headers: {
        'Authorization': 'Bearer test-token' // This will be handled by auth middleware
      },
      timeout: 10000
    });
    
    console.log('✅ RPC Provider Status Retrieved');
    console.log(`📊 Networks configured: ${Object.keys(statusResponse.data.data).length}`);
    
    // Display status for each network
    for (const [network, networkStatus] of Object.entries(statusResponse.data.data)) {
      console.log(`🔗 ${network.toUpperCase()}: ${networkStatus.healthyProviders}/${networkStatus.totalProviders} providers healthy`);
      
      // Show provider details
      networkStatus.providers.forEach(provider => {
        const status = provider.isHealthy ? '✅' : '❌';
        const circuitState = provider.circuitBreakerState;
        console.log(`   ${status} Provider ${provider.index} (${provider.provider}): ${circuitState}`);
      });
    }
    console.log('');
    
    // Test 2: RPC Provider Health
    console.log('2️⃣ Testing RPC Provider Health...');
    
    const healthResponse = await axios.get('http://localhost:5000/api/rpc-providers/health', {
      timeout: 10000
    });
    
    console.log('✅ RPC Provider Health Retrieved');
    console.log(`🏥 Overall Status: ${healthResponse.data.data.status.toUpperCase()}`);
    console.log(`📊 Health Percentage: ${healthResponse.data.data.healthPercentage}%`);
    console.log(`🔢 Total Providers: ${healthResponse.data.data.totalProviders}`);
    console.log(`✅ Healthy Providers: ${healthResponse.data.data.healthyProviders}`);
    
    if (healthResponse.data.data.issues.length > 0) {
      console.log('⚠️ Issues found:');
      healthResponse.data.data.issues.forEach(issue => console.log(`   - ${issue}`));
    }
    
    if (healthResponse.data.data.warnings.length > 0) {
      console.log('⚠️ Warnings:');
      healthResponse.data.data.warnings.forEach(warning => console.log(`   - ${warning}`));
    }
    console.log('');
    
    // Test 3: Test specific provider
    console.log('3️⃣ Testing Specific Provider...');
    
    const testResponse = await axios.post('http://localhost:5000/api/rpc-providers/test', {
      network: 'ethereum',
      providerIndex: 0
    }, {
      headers: {
        'Authorization': 'Bearer test-token'
      },
      timeout: 15000
    });
    
    console.log('✅ Provider Test Completed');
    console.log(`🔗 Network: ${testResponse.data.data.network}`);
    console.log(`🏢 Provider: ${testResponse.data.data.provider}`);
    console.log(`📦 Block Number: ${testResponse.data.data.blockNumber}`);
    console.log(`⚡ Response Time: ${testResponse.data.data.responseTime}`);
    console.log(`✅ Healthy: ${testResponse.data.data.isHealthy}\n`);
    
    return {
      success: true,
      overallHealth: healthResponse.data.data.status,
      healthPercentage: healthResponse.data.data.healthPercentage,
      totalProviders: healthResponse.data.data.totalProviders,
      healthyProviders: healthResponse.data.data.healthyProviders,
      testResponseTime: testResponse.data.data.responseTime
    };
    
  } catch (error) {
    console.error('❌ RPC failover system test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = { testRPCFailoverSystem };
