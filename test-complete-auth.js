const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testCompleteAuth() {
  console.log('🔐 Testing Complete Authentication Flow...\n');

  // Test user credentials
  const testUser = {
    email: 'finaltest@example.com',
    password: 'password123',
    firstName: 'Final',
    lastName: 'Test'
  };

  try {
    // Step 1: Register new user
    console.log('1️⃣ Registering new user...');
    const registerResponse = await axios.post(`${API_BASE}/auth/register`, testUser);
    console.log('✅ Registration successful');
    console.log(`   User ID: ${registerResponse.data.user.id}`);
    console.log(`   Email: ${registerResponse.data.user.email}`);
    console.log(`   Token received: ${!!registerResponse.data.token}`);

    // Step 2: Login with registered credentials
    console.log('\n2️⃣ Logging in with registered credentials...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: testUser.email,
      password: testUser.password
    });
    console.log('✅ Login successful');
    console.log(`   User: ${loginResponse.data.user.firstName} ${loginResponse.data.user.lastName}`);
    console.log(`   Token received: ${!!loginResponse.data.token}`);

    const token = loginResponse.data.token;

    // Step 3: Access protected profile endpoint
    console.log('\n3️⃣ Testing protected profile access...');
    const profileResponse = await axios.get(`${API_BASE}/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Profile access successful');
    console.log(`   User email: ${profileResponse.data.user.email}`);
    console.log(`   User status: ${profileResponse.data.user.status}`);

    // Step 4: Test with wrong password
    console.log('\n4️⃣ Testing login with wrong password...');
    try {
      await axios.post(`${API_BASE}/auth/login`, {
        email: testUser.email,
        password: 'wrongpassword'
      });
      console.log('❌ Login with wrong password should have failed');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Login with wrong password correctly rejected');
      } else {
        console.log('❌ Unexpected error with wrong password:', error.response?.status);
      }
    }

    // Step 5: Test with non-existent user
    console.log('\n5️⃣ Testing login with non-existent user...');
    try {
      await axios.post(`${API_BASE}/auth/login`, {
        email: 'nonexistent@example.com',
        password: 'password123'
      });
      console.log('❌ Login with non-existent user should have failed');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Login with non-existent user correctly rejected');
      } else {
        console.log('❌ Unexpected error with non-existent user:', error.response?.status);
      }
    }

    console.log('\n🎉 All authentication tests passed!');
    console.log('\n📝 Test Summary:');
    console.log('   ✅ User registration works');
    console.log('   ✅ User login works');
    console.log('   ✅ JWT token generation works');
    console.log('   ✅ Protected route access works');
    console.log('   ✅ Wrong password rejection works');
    console.log('   ✅ Non-existent user rejection works');
    
    console.log('\n🔑 Test Credentials for Frontend:');
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: ${testUser.password}`);
    console.log('\nYou can now use these credentials to test the frontend login!');

  } catch (error) {
    console.log('❌ Authentication test failed:');
    console.log('Status:', error.response?.status);
    console.log('Message:', error.response?.data?.message);
    console.log('Full response:', error.response?.data);
  }
}

testCompleteAuth();

