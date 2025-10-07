const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function createTestUser() {
  try {
    console.log('🔧 Creating test user with correct schema...');
    
    // Check if user already exists
    const existingUser = await db('users').where({ email: 'test@example.com' }).first();
    
    if (existingUser) {
      console.log('✅ Test user already exists:', existingUser);
      return;
    }
    
    // Create test user with correct schema (shorter country code)
    const userId = await db('users').insert({
      email: 'test@example.com',
      password_hash: 'password', // In production, this should be hashed
      first_name: 'Test',
      last_name: 'User',
      phone_number: '+2341234567890',
      country: 'NG', // Shorter country code
      kyc_status: 'verified',
      status: 'active',
      email_verified: true,
      phone_verified: true,
      created_at: new Date(),
      updated_at: new Date()
    }).returning('id');
    
    console.log('✅ Test user created with ID:', userId[0]);
    
    // Also create wallets for this user
    const defaultWallets = [
      { crypto_type: 'BTC', network: 'bitcoin', display_name: 'Bitcoin (BTC)', icon: '₿', color: 'bg-orange-100 text-orange-800' },
      { crypto_type: 'ETH', network: 'ethereum', display_name: 'Ethereum (ETH)', icon: 'Ξ', color: 'bg-blue-100 text-blue-800' },
      { crypto_type: 'BNB', network: 'bsc', display_name: 'Binance Coin (BNB)', icon: 'B', color: 'bg-yellow-100 text-yellow-800' },
      { crypto_type: 'USDT', network: 'ethereum', display_name: 'USDT', icon: '₿', color: 'bg-gray-100 text-gray-800' }
    ];
    
    for (const walletData of defaultWallets) {
      const address = walletData.network === 'bitcoin' ? 
        'bc1' + Math.random().toString(36).substring(2, 15) :
        '0x' + Math.random().toString(16).substring(2, 42);
      
      await db('wallets').insert({
        user_id: userId[0],
        crypto_type: walletData.crypto_type,
        network: walletData.network,
        address: address,
        balance: walletData.crypto_type === 'BNB' ? '0.0002' : '0', // Your actual BNB balance
        display_name: walletData.display_name,
        icon: walletData.icon,
        color: walletData.color
      });
      
      console.log(`✅ Created ${walletData.crypto_type} wallet`);
    }
    
  } catch (error) {
    console.error('❌ Error creating test user:', error);
  } finally {
    await db.destroy();
  }
}

createTestUser();
