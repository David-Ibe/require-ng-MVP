const knex = require('knex')({
  client: 'sqlite3',
  connection: { filename: './database/dev.sqlite3' }
});

async function checkBalances() {
  try {
    console.log('🔍 Checking wallet balances...');
    
    const wallets = await knex('wallets')
      .where('user_id', 1)
      .whereIn('crypto_type', ['BNB', 'USDT'])
      .select('crypto_type', 'balance', 'updated_at');
    
    console.log('Current wallet balances:');
    wallets.forEach(w => {
      console.log(`${w.crypto_type}: ${w.balance} (updated: ${w.updated_at})`);
    });
    
    // Also check recent transactions
    console.log('\n🔍 Recent crypto transactions:');
    const transactions = await knex('crypto_transactions')
      .where('user_id', 1)
      .orderBy('created_at', 'desc')
      .limit(5)
      .select('currency', 'destination_currency', 'amount', 'destination_amount', 'type', 'status', 'created_at');
    
    transactions.forEach(t => {
      console.log(`${t.type}: ${t.amount} ${t.currency} → ${t.destination_amount} ${t.destination_currency} (${t.status}) - ${t.created_at}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkBalances();
