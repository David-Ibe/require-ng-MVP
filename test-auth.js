const axios = require('axios');

const API_BASE_URL = 'http://localhost:5000/api';

async function testAuthentication() {
  console.log('🧪 Testing Authentication System...\n');

  try {
    // Test Registration
    console.log('1. Testing User Registration...');
    const registerData = {
      email: `test${Date.now()}@example.com`,
      password: 'SecurePassword123!',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1234567890'
    };

    const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, registerData);
    console.log('✅ Registration successful!');
    console.log('User:', registerResponse.data.user);
    console.log('Token received:', registerResponse.data.token ? 'Yes' : 'No');

    const token = registerResponse.data.token;

    // Test Login with same credentials
    console.log('\n2. Testing User Login...');
    const loginData = {
      email: registerData.email,
      password: registerData.password
    };

    const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, loginData);
    console.log('✅ Login successful!');
    console.log('User:', loginResponse.data.user);
    console.log('Token received:', loginResponse.data.token ? 'Yes' : 'No');

    // Test Profile Access
    console.log('\n3. Testing Profile Access...');
    const profileResponse = await axios.get(`${API_BASE_URL}/auth/profile`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    console.log('✅ Profile access successful!');
    console.log('Profile:', profileResponse.data.user);

    // Test Invalid Login
    console.log('\n4. Testing Invalid Login...');
    try {
      await axios.post(`${API_BASE_URL}/auth/login`, {
        email: registerData.email,
        password: 'wrongpassword'
      });
      console.log('❌ Invalid login should have failed!');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Invalid login correctly rejected');
      } else {
        console.log('❌ Unexpected error:', error.message);
      }
    }

    console.log('\n🎉 All authentication tests passed!');

  } catch (error) {
    console.error('❌ Authentication test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Check if server is running first
async function checkServer() {
  try {
    const response = await axios.get('http://localhost:5000/health');
    console.log('✅ Server is running');
    return true;
  } catch (error) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   cd backend && npm start');
    return false;
  }
}

async function main() {
  const serverRunning = await checkServer();
  if (serverRunning) {
    await testAuthentication();
  }
}

main();

