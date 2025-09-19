const knex = require('../config/database').db;

async function updateWallets() {
  try {
    console.log('🔧 Updating wallets to new structure...');
    const userId = 1;

    // Remove old network-specific stable coin wallets
    const oldStableCoins = ['USDT-ETH', 'USDT-BSC', 'USDT-TRON', 'USDC-ETH', 'USDC-BSC', 'USDC-TRON', 'USDC-BTC'];
    
    console.log('🗑️ Removing old network-specific stable coin wallets...');
    for (const currency of oldStableCoins) {
      await knex('wallets').where('user_id', userId).where('currency', currency).del();
      console.log(`  ✅ Removed ${currency}`);
    }

    // Check if main stable coins exist, create if not
    const mainStableCoins = ['USDT', 'USDC', 'DAI', 'BUSD'];
    
    console.log('📝 Creating main stable coin wallets...');
    for (const currency of mainStableCoins) {
      const existing = await knex('wallets').where('user_id', userId).where('currency', currency).first();
      
      if (!existing) {
        console.log(`  📝 Creating ${currency} wallet...`);
        await knex('wallets').insert({
          user_id: userId,
          wallet_type: 'crypto',
          currency: currency,
          crypto_type: currency,
          available_balance: 0,
          pending_balance: 0,
          total_balance: 0,
          balance: 0,
          wallet_address: null,
          address: null,
          network: currency === 'BUSD' ? 'bsc' : 'ethereum',
          status: 'active',
          is_primary: false,
          is_permanent: true,
          created_at: new Date(),
          updated_at: new Date()
        });
        console.log(`  ✅ Created ${currency} wallet`);
      } else {
        console.log(`  ✅ ${currency} wallet already exists`);
      }
    }

    // Verify final structure
    const allWallets = await knex('wallets').where('user_id', userId);
    const ngnWallets = allWallets.filter(w => w.currency === 'NGN');
    const nativeWallets = allWallets.filter(w => 
      ['BTC', 'ETH', 'BNB', 'TRX', 'XLM', 'XRP', 'SOL'].includes(w.currency)
    );
    const stableCoinWallets = allWallets.filter(w => 
      ['USDT', 'USDC', 'DAI', 'BUSD'].includes(w.currency)
    );

    console.log('\\n📊 Final wallet structure:');
    console.log('Primary Currency (NGN):', ngnWallets.length);
    console.log('Native Currencies:', nativeWallets.length);
    console.log('Stable Coins:', stableCoinWallets.length);
    
    console.log('\\n💰 Stable Coins:');
    stableCoinWallets.forEach(wallet => {
      console.log(`  - ${wallet.currency}: ${wallet.balance}`);
    });

    console.log('\\n🎉 Wallet update completed successfully!');

  } catch (error) {
    console.error('❌ Error updating wallets:', error);
  } finally {
    await knex.destroy();
  }
}

updateWallets();

