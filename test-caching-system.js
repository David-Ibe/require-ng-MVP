const axios = require('axios');

/**
 * Test Enhanced Caching System
 */
async function testCachingSystem() {
  console.log('🧪 Testing Enhanced Caching System...\n');
  
  try {
    // Test 1: Exchange rates with caching
    console.log('1️⃣ Testing Exchange Rates Caching...');
    const startTime = Date.now();
    
    const response = await axios.get('http://localhost:5000/api/exchange-rates/live', {
      timeout: 10000
    });
    
    const responseTime = Date.now() - startTime;
    
    console.log(`✅ Exchange rates response time: ${responseTime}ms`);
    console.log(`📊 Cached: ${response.data.cached || false}`);
    console.log(`🔄 Circuit Breaker Active: ${response.data.circuitBreakerActive || false}`);
    console.log(`📈 Fallback Used: ${response.data.isFallback || false}`);
    console.log(`💰 Fiat currencies: ${Object.keys(response.data.data.fiat || {}).length}`);
    console.log(`🪙 Crypto currencies: ${Object.keys(response.data.data.crypto || {}).length}\n`);
    
    // Test 2: Cache performance (second request should be faster)
    console.log('2️⃣ Testing Cache Performance (Second Request)...');
    const startTime2 = Date.now();
    
    const response2 = await axios.get('http://localhost:5000/api/exchange-rates/live', {
      timeout: 10000
    });
    
    const responseTime2 = Date.now() - startTime2;
    
    console.log(`✅ Second request response time: ${responseTime2}ms`);
    console.log(`📊 Cached: ${response2.data.cached || false}`);
    console.log(`⚡ Performance improvement: ${responseTime - responseTime2}ms faster\n`);
    
    return {
      success: true,
      firstRequest: responseTime,
      secondRequest: responseTime2,
      cached: response2.data.cached,
      circuitBreakerActive: response2.data.circuitBreakerActive
    };
    
  } catch (error) {
    console.error('❌ Caching system test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = { testCachingSystem };
