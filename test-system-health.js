const axios = require('axios');

/**
 * Test Overall System Health
 */
async function testSystemHealth() {
  console.log('🧪 Testing Overall System Health...\n');
  
  try {
    // Test 1: Health Check Endpoint
    console.log('1️⃣ Testing Health Check Endpoint...');
    
    const healthResponse = await axios.get('http://localhost:5000/health', {
      timeout: 10000
    });
    
    console.log('✅ Health Check Retrieved');
    console.log(`🏥 Status: ${healthResponse.data.status || 'Unknown'}`);
    console.log(`📊 Uptime: ${healthResponse.data.uptime || 'N/A'}`);
    console.log(`💾 Memory Usage: ${healthResponse.data.memory?.usage || 'N/A'}%`);
    console.log(`🔧 Environment: ${healthResponse.data.environment || 'N/A'}\n`);
    
    // Test 2: API Endpoints Availability
    console.log('2️⃣ Testing API Endpoints Availability...');
    
    const endpoints = [
      { name: 'Exchange Rates', url: '/api/exchange-rates/live' },
      { name: 'Wallets', url: '/api/wallets/me' },
      { name: 'Transactions', url: '/api/transactions/me' },
      { name: 'Monitoring', url: '/api/monitoring/health' }
    ];
    
    const endpointResults = [];
    
    for (const endpoint of endpoints) {
      try {
        const startTime = Date.now();
        const response = await axios.get(`http://localhost:5000${endpoint.url}`, {
          timeout: 5000
        });
        const responseTime = Date.now() - startTime;
        
        console.log(`✅ ${endpoint.name}: ${response.status} (${responseTime}ms)`);
        endpointResults.push({
          name: endpoint.name,
          status: response.status,
          responseTime,
          success: true
        });
      } catch (error) {
        const status = error.response?.status || 'Error';
        console.log(`❌ ${endpoint.name}: ${status}`);
        endpointResults.push({
          name: endpoint.name,
          status,
          success: false,
          error: error.message
        });
      }
    }
    console.log('');
    
    // Test 3: Database Connection
    console.log('3️⃣ Testing Database Connection...');
    
    try {
      const dbResponse = await axios.get('http://localhost:5000/api/database/health', {
        timeout: 10000
      });
      
      console.log('✅ Database Connection Healthy');
      console.log(`🏥 DB Status: ${dbResponse.data.data.status}`);
      console.log(`📊 Issues: ${dbResponse.data.data.issues.length}`);
      console.log(`⚠️ Warnings: ${dbResponse.data.data.warnings.length}\n`);
    } catch (error) {
      console.log('❌ Database Connection Failed');
      console.log(`Error: ${error.message}\n`);
    }
    
    // Test 4: RPC Provider Health
    console.log('4️⃣ Testing RPC Provider Health...');
    
    try {
      const rpcResponse = await axios.get('http://localhost:5000/api/rpc-providers/health', {
        timeout: 10000
      });
      
      console.log('✅ RPC Providers Healthy');
      console.log(`🏥 RPC Status: ${rpcResponse.data.data.status}`);
      console.log(`📊 Health Percentage: ${rpcResponse.data.data.healthPercentage}%`);
      console.log(`✅ Healthy Providers: ${rpcResponse.data.data.healthyProviders}/${rpcResponse.data.data.totalProviders}\n`);
    } catch (error) {
      console.log('❌ RPC Provider Health Check Failed');
      console.log(`Error: ${error.message}\n`);
    }
    
    // Calculate overall health score
    const successfulEndpoints = endpointResults.filter(r => r.success).length;
    const healthScore = (successfulEndpoints / endpoints.length) * 100;
    
    console.log('📊 Overall System Health Summary:');
    console.log(`🏥 Health Score: ${Math.round(healthScore)}%`);
    console.log(`✅ Successful Endpoints: ${successfulEndpoints}/${endpoints.length}`);
    console.log(`⚡ Average Response Time: ${Math.round(endpointResults.reduce((sum, r) => sum + (r.responseTime || 0), 0) / endpointResults.length)}ms`);
    
    if (healthScore >= 80) {
      console.log('🎉 System is in excellent health!');
    } else if (healthScore >= 60) {
      console.log('⚠️ System is in good health with minor issues');
    } else {
      console.log('🚨 System has significant health issues');
    }
    
    return {
      success: true,
      healthScore,
      successfulEndpoints,
      totalEndpoints: endpoints.length,
      endpointResults
    };
    
  } catch (error) {
    console.error('❌ System health test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = { testSystemHealth };
