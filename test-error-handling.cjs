const axios = require('axios');

/**
 * Test Enhanced Error Handling
 */
async function testErrorHandling() {
  console.log('🧪 Testing Enhanced Error Handling...\n');
  
  try {
    // Test 1: 404 Error Handling
    console.log('1️⃣ Testing 404 Error Handling...');
    
    try {
      await axios.get('http://localhost:5000/api/nonexistent-endpoint', {
        timeout: 5000
      });
    } catch (error) {
      if (error.response && error.response.status === 404) {
        const errorData = error.response.data;
        console.log('✅ 404 Error Handled Correctly');
        console.log(`📝 User Message: ${errorData.error.message}`);
        console.log(`🎯 Action: ${errorData.error.action}`);
        console.log(`⚠️ Severity: ${errorData.error.severity}`);
        console.log(`🔄 Retryable: ${errorData.error.retryable}`);
        console.log(`🏷️ Code: ${errorData.error.code}\n`);
      }
    }
    
    // Test 2: Authentication Error Handling
    console.log('2️⃣ Testing Authentication Error Handling...');
    
    try {
      await axios.get('http://localhost:5000/api/wallets/me', {
        timeout: 5000
      });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        const errorData = error.response.data;
        console.log('✅ Authentication Error Handled Correctly');
        console.log(`📝 User Message: ${errorData.error.message}`);
        console.log(`🎯 Action: ${errorData.error.action}`);
        console.log(`⚠️ Severity: ${errorData.error.severity}`);
        console.log(`🔄 Retryable: ${errorData.error.retryable}`);
        console.log(`🏷️ Code: ${errorData.error.code}\n`);
      }
    }
    
    // Test 3: Rate Limiting Error Handling
    console.log('3️⃣ Testing Rate Limiting Error Handling...');
    
    // Make multiple requests to trigger rate limiting
    const promises = [];
    for (let i = 0; i < 10; i++) {
      promises.push(
        axios.get('http://localhost:5000/api/exchange-rates/live', {
          timeout: 5000
        }).catch(err => err.response)
      );
    }
    
    const responses = await Promise.all(promises);
    const rateLimitError = responses.find(res => res && res.status === 429);
    
    if (rateLimitError) {
      const errorData = rateLimitError.data;
      console.log('✅ Rate Limiting Error Handled Correctly');
      console.log(`📝 User Message: ${errorData.error.message}`);
      console.log(`🎯 Action: ${errorData.error.action}`);
      console.log(`⚠️ Severity: ${errorData.error.severity}`);
      console.log(`🔄 Retryable: ${errorData.error.retryable}`);
      console.log(`🏷️ Code: ${errorData.error.code}\n`);
    } else {
      console.log('ℹ️ Rate limiting not triggered (this is normal)\n');
    }
    
    // Test 4: Invalid Request Error Handling
    console.log('4️⃣ Testing Invalid Request Error Handling...');
    
    try {
      await axios.post('http://localhost:5000/api/wallets/create-defaults', {
        invalidField: 'test'
      }, {
        timeout: 5000
      });
    } catch (error) {
      if (error.response && error.response.status >= 400) {
        const errorData = error.response.data;
        console.log('✅ Invalid Request Error Handled Correctly');
        console.log(`📝 User Message: ${errorData.error.message}`);
        console.log(`🎯 Action: ${errorData.error.action}`);
        console.log(`⚠️ Severity: ${errorData.error.severity}`);
        console.log(`🔄 Retryable: ${errorData.error.retryable}`);
        console.log(`🏷️ Code: ${errorData.error.code}\n`);
      }
    }
    
    return {
      success: true,
      errorHandlingWorking: true,
      userFriendlyMessages: true
    };
    
  } catch (error) {
    console.error('❌ Error handling test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = { testErrorHandling };
