const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function checkWalletBalances() {
  try {
    console.log('🔍 Checking actual wallet balances in database...\n');
    
    // Get all wallets for user 1
    const wallets = await db('wallets')
      .where('user_id', 1)
      .select('*')
      .orderBy('crypto_type');
    
    console.log(`📊 Found ${wallets.length} wallets in database:\n`);
    
    wallets.forEach(wallet => {
      console.log(`💰 ${wallet.crypto_type}:`);
      console.log(`   Address: ${wallet.address}`);
      console.log(`   Balance: ${wallet.balance}`);
      console.log(`   Network: ${wallet.network}`);
      console.log(`   Last Updated: ${wallet.last_updated}`);
      console.log('');
    });
    
    // Check recent transactions
    console.log('📋 Recent transactions:\n');
    const transactions = await db('swap_transactions')
      .where('user_id', 1)
      .orderBy('created_at', 'desc')
      .limit(5)
      .select('*');
    
    transactions.forEach(tx => {
      console.log(`🔄 ${tx.from_crypto} → ${tx.to_crypto}:`);
      console.log(`   Amount: ${tx.from_amount} ${tx.from_crypto}`);
      console.log(`   Received: ${tx.to_amount} ${tx.to_crypto}`);
      console.log(`   Status: ${tx.status}`);
      console.log(`   Date: ${tx.created_at}`);
      console.log('');
    });
    
    // Check if there are any balance discrepancies
    const bnbWallet = wallets.find(w => w.crypto_type === 'BNB');
    const usdtWallet = wallets.find(w => w.crypto_type === 'USDT');
    
    console.log('🎯 Balance Analysis:\n');
    if (bnbWallet) {
      console.log(`BNB Wallet Balance: ${bnbWallet.balance}`);
      if (parseFloat(bnbWallet.balance) > 0.0001) {
        console.log('⚠️  BNB wallet still has balance - swap may not have completed fully');
      } else {
        console.log('✅ BNB wallet balance is correct (near zero after swap)');
      }
    }
    
    if (usdtWallet) {
      console.log(`USDT Wallet Balance: ${usdtWallet.balance}`);
      if (parseFloat(usdtWallet.balance) > 0.8) {
        console.log('✅ USDT wallet has expected balance from swap');
      } else {
        console.log('⚠️  USDT wallet balance seems low');
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking wallet balances:', error);
  } finally {
    await db.destroy();
  }
}

checkWalletBalances();