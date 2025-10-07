const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function createWallets() {
  try {
    console.log('🔧 Creating wallets for user 3...');
    
    // Create wallets with correct schema
    const defaultWallets = [
      { crypto_type: 'BTC', network: 'bitcoin', wallet_type: 'crypto', currency: 'BTC' },
      { crypto_type: 'ETH', network: 'ethereum', wallet_type: 'crypto', currency: 'ETH' },
      { crypto_type: 'BNB', network: 'bsc', wallet_type: 'crypto', currency: 'BNB' },
      { crypto_type: 'USDT', network: 'ethereum', wallet_type: 'crypto', currency: 'USDT' }
    ];
    
    for (const walletData of defaultWallets) {
      const address = walletData.network === 'bitcoin' ? 
        'bc1' + Math.random().toString(36).substring(2, 15) :
        '0x' + Math.random().toString(16).substring(2, 42);
      
      await db('wallets').insert({
        user_id: 3,
        wallet_type: walletData.wallet_type,
        currency: walletData.currency,
        crypto_type: walletData.crypto_type,
        network: walletData.network,
        blockchain_network: walletData.network,
        wallet_address: address,
        address: address,
        balance: walletData.crypto_type === 'BNB' ? '0.0002' : '0', // Your actual BNB balance
        available_balance: walletData.crypto_type === 'BNB' ? '0.0002' : '0',
        total_balance: walletData.crypto_type === 'BNB' ? '0.0002' : '0',
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      });
      
      console.log(`✅ Created ${walletData.crypto_type} wallet: ${address}`);
    }
    
    // Check created wallets
    const wallets = await db('wallets').where('user_id', 3).select('*');
    console.log(`\n💼 Created ${wallets.length} wallets for user 3:`);
    wallets.forEach(wallet => {
      console.log(`  - ${wallet.crypto_type}: ${wallet.balance} (${wallet.network})`);
    });
    
  } catch (error) {
    console.error('❌ Error creating wallets:', error);
  } finally {
    await db.destroy();
  }
}

createWallets();
