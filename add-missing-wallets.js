const { Client } = require('pg');

// Database connection
const client = new Client({
  host: 'localhost',
  port: 5432,
  database: 'require_ng_enhanced',
  user: 'postgres',
  password: 'password'
});

async function addMissingWallets() {
  try {
    await client.connect();
    console.log('Connected to database');

    const userId = 2; // User ID from the API response

    // Check if LTC wallet already exists
    const ltcExists = await client.query(
      'SELECT id FROM wallets WHERE user_id = $1 AND currency = $2',
      [userId, 'LTC']
    );

    if (ltcExists.rows.length === 0) {
      // Create LTC wallet
      const ltcWallet = await client.query(`
        INSERT INTO wallets (
          user_id, wallet_type, currency, crypto_type, 
          available_balance, pending_balance, total_balance, balance,
          wallet_address, address, network, status, is_primary, is_permanent,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *
      `, [
        userId, 'crypto', 'LTC', 'LTC',
        0, 0, 0, 0,
        'L' + Math.random().toString(36).substring(2, 42), // Mock LTC address
        'L' + Math.random().toString(36).substring(2, 42), // Mock LTC address
        'litecoin', 'active', false, true,
        new Date(), new Date()
      ]);
      
      console.log('✅ Created LTC wallet:', ltcWallet.rows[0].id);
    } else {
      console.log('ℹ️ LTC wallet already exists');
    }

    // Check if USDT wallet already exists
    const usdtExists = await client.query(
      'SELECT id FROM wallets WHERE user_id = $1 AND currency = $2',
      [userId, 'USDT']
    );

    if (usdtExists.rows.length === 0) {
      // Create USDT wallet
      const usdtWallet = await client.query(`
        INSERT INTO wallets (
          user_id, wallet_type, currency, crypto_type, 
          available_balance, pending_balance, total_balance, balance,
          wallet_address, address, network, status, is_primary, is_permanent,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *
      `, [
        userId, 'crypto', 'USDT', 'USDT',
        0, 0, 0, 0,
        '0x' + Math.random().toString(36).substring(2, 42), // Mock ETH address for USDT
        '0x' + Math.random().toString(36).substring(2, 42), // Mock ETH address for USDT
        'ethereum', 'active', false, true,
        new Date(), new Date()
      ]);
      
      console.log('✅ Created USDT wallet:', usdtWallet.rows[0].id);
    } else {
      console.log('ℹ️ USDT wallet already exists');
    }

    console.log('✅ Missing wallets added successfully!');
    
  } catch (error) {
    console.error('❌ Error adding wallets:', error);
  } finally {
    await client.end();
  }
}

addMissingWallets();
