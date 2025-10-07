const axios = require('axios');

/**
 * Test Database Performance Optimization
 */
async function testDatabasePerformance() {
  console.log('🧪 Testing Database Performance Optimization...\n');
  
  try {
    // Test 1: Database Performance Metrics
    console.log('1️⃣ Testing Database Performance Metrics...');
    
    const performanceResponse = await axios.get('http://localhost:5000/api/database/performance', {
      headers: {
        'Authorization': 'Bearer test-token'
      },
      timeout: 10000
    });
    
    console.log('✅ Database Performance Metrics Retrieved');
    
    const metrics = performanceResponse.data.data;
    console.log(`📊 Cache Hit Rate: ${metrics.hitRate || 'N/A'}`);
    console.log(`🔢 Memory Keys: ${metrics.memoryKeys || 'N/A'}`);
    console.log(`🔴 Redis Enabled: ${metrics.redisEnabled || false}`);
    console.log(`📈 Cache Hits: ${metrics.hits || 0}`);
    console.log(`📉 Cache Misses: ${metrics.misses || 0}`);
    console.log(`⚙️ Cache Sets: ${metrics.sets || 0}`);
    console.log(`🗑️ Cache Deletes: ${metrics.deletes || 0}`);
    console.log(`❌ Cache Errors: ${metrics.errors || 0}\n`);
    
    // Test 2: Database Health
    console.log('2️⃣ Testing Database Health...');
    
    const healthResponse = await axios.get('http://localhost:5000/api/database/health', {
      timeout: 10000
    });
    
    console.log('✅ Database Health Retrieved');
    console.log(`🏥 Status: ${healthResponse.data.data.status.toUpperCase()}`);
    
    if (healthResponse.data.data.issues.length > 0) {
      console.log('⚠️ Issues found:');
      healthResponse.data.data.issues.forEach(issue => console.log(`   - ${issue}`));
    }
    
    if (healthResponse.data.data.warnings.length > 0) {
      console.log('⚠️ Warnings:');
      healthResponse.data.data.warnings.forEach(warning => console.log(`   - ${warning}`));
    }
    
    if (healthResponse.data.data.recommendations.length > 0) {
      console.log('💡 Recommendations:');
      healthResponse.data.data.recommendations.forEach(rec => {
        console.log(`   - [${rec.priority.toUpperCase()}] ${rec.message}`);
        console.log(`     Action: ${rec.action}`);
      });
    }
    console.log('');
    
    // Test 3: Query Optimization Test
    console.log('3️⃣ Testing Query Optimization...');
    
    const queryResponse = await axios.post('http://localhost:5000/api/database/optimize', {
      query: 'SELECT COUNT(*) FROM users WHERE is_active = true',
      params: []
    }, {
      headers: {
        'Authorization': 'Bearer test-token'
      },
      timeout: 10000
    });
    
    console.log('✅ Query Optimization Test Completed');
    console.log(`⚡ Execution Time: ${queryResponse.data.data.executionTime}ms`);
    console.log(`✅ Optimized: ${queryResponse.data.data.optimized ? 'Yes' : 'No'}`);
    console.log(`📊 Result: ${queryResponse.data.data.result.rows?.[0]?.count || 'N/A'} users\n`);
    
    return {
      success: true,
      cacheHitRate: metrics.hitRate,
      redisEnabled: metrics.redisEnabled,
      dbHealthStatus: healthResponse.data.data.status,
      queryExecutionTime: queryResponse.data.data.executionTime,
      queryOptimized: queryResponse.data.data.optimized
    };
    
  } catch (error) {
    console.error('❌ Database performance test failed:', error.message);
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

module.exports = { testDatabasePerformance };
