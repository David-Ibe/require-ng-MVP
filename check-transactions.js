const knex = require('knex')(require('./backend/knexfile').development);

async function checkTransactions() {
  try {
    // Check crypto_transactions table
    const cryptoTransactions = await knex('crypto_transactions')
      .select('*')
      .where('currency', 'BNB')
      .orderBy('created_at', 'desc')
      .limit(5);
    
    console.log('Recent BNB crypto transactions:');
    console.log(JSON.stringify(cryptoTransactions, null, 2));
    
    // Check wallets table for BNB wallet
    const bnbWallet = await knex('wallets')
      .select('*')
      .where('crypto_type', 'BNB')
      .where('user_id', 3)
      .first();
    
    console.log('\nBNB Wallet for user 3:');
    console.log(JSON.stringify(bnbWallet, null, 2));
    
    await knex.destroy();
  } catch (error) {
    console.error('Error:', error);
    await knex.destroy();
  }
}

checkTransactions();


