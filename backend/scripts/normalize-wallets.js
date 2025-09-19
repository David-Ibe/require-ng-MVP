// Normalize wallet balances in Postgres: ensure balance is populated
// and prefer available_balance if present
require('dotenv').config({ path: '../.env' });
const db = require('../db/pg');

(async () => {
  try {
    console.log('🔧 Normalizing wallet balances in Postgres...');
    // Default null balances to 0
    await db('wallets').whereNull('balance').update({ balance: 0 });
    // If available_balance exists, copy into balance to unify the source
    await db('wallets').update({ balance: db.raw('COALESCE(available_balance, balance)') });
    const row = await db('wallets').count('* as cnt').first();
    console.log(`✅ Wallets normalized. Rows affected: ${row?.cnt}`);
  } catch (e) {
    console.error('❌ Normalize error:', e);
    process.exitCode = 1;
  } finally {
    await db.destroy();
  }
})();



