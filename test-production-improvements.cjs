const { testCachingSystem } = require('./test-caching-system.cjs');
const { testRPCFailoverSystem } = require('./test-rpc-failover.cjs');
const { testDatabasePerformance } = require('./test-database-performance.cjs');
const { testErrorHandling } = require('./test-error-handling.cjs');
const { testSystemHealth } = require('./test-system-health.cjs');

/**
 * Main Test Runner for Production Improvements
 */
async function runProductionTests() {
  console.log('🚀 Testing Production-Ready Improvements for Require.ng Wallet\n');
  console.log('='.repeat(80));
  console.log('🧪 COMPREHENSIVE PRODUCTION TESTING SUITE');
  console.log('='.repeat(80));
  console.log('');
  
  const testResults = {
    startTime: new Date(),
    tests: {},
    summary: {
      totalTests: 5,
      passedTests: 0,
      failedTests: 0,
      overallSuccess: false
    }
  };
  
  try {
    // Test 1: Enhanced Caching System
    console.log('🔵 TEST 1: ENHANCED CACHING SYSTEM');
    console.log('-'.repeat(50));
    testResults.tests.caching = await testCachingSystem();
    if (testResults.tests.caching.success) {
      testResults.summary.passedTests++;
      console.log('✅ Caching System Test: PASSED\n');
    } else {
      testResults.summary.failedTests++;
      console.log('❌ Caching System Test: FAILED\n');
    }
    
    // Test 2: RPC Provider Failover System
    console.log('🟢 TEST 2: RPC PROVIDER FAILOVER SYSTEM');
    console.log('-'.repeat(50));
    testResults.tests.rpcFailover = await testRPCFailoverSystem();
    if (testResults.tests.rpcFailover.success) {
      testResults.summary.passedTests++;
      console.log('✅ RPC Failover System Test: PASSED\n');
    } else {
      testResults.summary.failedTests++;
      console.log('❌ RPC Failover System Test: FAILED\n');
    }
    
    // Test 3: Database Performance Optimization
    console.log('🟡 TEST 3: DATABASE PERFORMANCE OPTIMIZATION');
    console.log('-'.repeat(50));
    testResults.tests.database = await testDatabasePerformance();
    if (testResults.tests.database.success) {
      testResults.summary.passedTests++;
      console.log('✅ Database Performance Test: PASSED\n');
    } else {
      testResults.summary.failedTests++;
      console.log('❌ Database Performance Test: FAILED\n');
    }
    
    // Test 4: Enhanced Error Handling
    console.log('🟠 TEST 4: ENHANCED ERROR HANDLING');
    console.log('-'.repeat(50));
    testResults.tests.errorHandling = await testErrorHandling();
    if (testResults.tests.errorHandling.success) {
      testResults.summary.passedTests++;
      console.log('✅ Error Handling Test: PASSED\n');
    } else {
      testResults.summary.failedTests++;
      console.log('❌ Error Handling Test: FAILED\n');
    }
    
    // Test 5: Overall System Health
    console.log('🔴 TEST 5: OVERALL SYSTEM HEALTH');
    console.log('-'.repeat(50));
    testResults.tests.systemHealth = await testSystemHealth();
    if (testResults.tests.systemHealth.success) {
      testResults.summary.passedTests++;
      console.log('✅ System Health Test: PASSED\n');
    } else {
      testResults.summary.failedTests++;
      console.log('❌ System Health Test: FAILED\n');
    }
    
  } catch (error) {
    console.error('💥 Test suite execution failed:', error.message);
    testResults.summary.failedTests++;
  }
  
  // Calculate overall success
  testResults.summary.overallSuccess = testResults.summary.failedTests === 0;
  testResults.endTime = new Date();
  testResults.duration = testResults.endTime - testResults.startTime;
  
  // Display final results
  console.log('='.repeat(80));
  console.log('📊 FINAL TEST RESULTS');
  console.log('='.repeat(80));
  console.log(`⏱️ Total Duration: ${testResults.duration}ms`);
  console.log(`📈 Tests Passed: ${testResults.summary.passedTests}/${testResults.summary.totalTests}`);
  console.log(`📉 Tests Failed: ${testResults.summary.failedTests}/${testResults.summary.totalTests}`);
  console.log(`🎯 Success Rate: ${Math.round((testResults.summary.passedTests / testResults.summary.totalTests) * 100)}%`);
  console.log('');
  
  if (testResults.summary.overallSuccess) {
    console.log('🎉 ALL TESTS PASSED! Your system is production-ready!');
    console.log('');
    console.log('✅ Enhanced Caching System: Working');
    console.log('✅ RPC Provider Failover: Working');
    console.log('✅ Database Performance: Optimized');
    console.log('✅ Error Handling: User-friendly');
    console.log('✅ System Health: Excellent');
    console.log('');
    console.log('🚀 Your Require.ng wallet is ready for production deployment!');
  } else {
    console.log('⚠️ SOME TESTS FAILED! Please review the issues above.');
    console.log('');
    console.log('🔧 Recommended Actions:');
    console.log('1. Check server logs for detailed error information');
    console.log('2. Verify all services are running correctly');
    console.log('3. Check network connectivity and RPC endpoints');
    console.log('4. Review database connection and configuration');
  }
  
  console.log('');
  console.log('='.repeat(80));
  
  return testResults;
}

// Run tests if this file is executed directly
if (require.main === module) {
  runProductionTests()
    .then(results => {
      process.exit(results.summary.overallSuccess ? 0 : 1);
    })
    .catch(error => {
      console.error('💥 Test runner failed:', error);
      process.exit(1);
    });
}

module.exports = { runProductionTests };
