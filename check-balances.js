const knex = require('knex')({
  client: 'sqlite3',
  connection: { filename: './database/dev.sqlite3' }
});

knex('wallets')
  .where('user_id', 1)
  .whereIn('crypto_type', ['BNB', 'USDT'])
  .select('crypto_type', 'balance', 'updated_at')
  .then(wallets => {
    console.log('Current wallet balances:');
    wallets.forEach(w => console.log(`${w.crypto_type}: ${w.balance} (updated: ${w.updated_at})`));
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
