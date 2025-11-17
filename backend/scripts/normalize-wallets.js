// Normalize wallet balances in Supabase: ensure balance is populated
// and prefer available_balance if present
require('dotenv').config({ path: '../.env' });
const { db } = require('../utils/supabaseHelper');

(async () => {
  try {
    console.log('🔧 Normalizing wallet balances in Supabase...');
    // Get all wallets with null balance
    const nullBalanceWallets = await db('wallets').select(['id']).where({ balance: null }).execute();
    for (const wallet of nullBalanceWallets) {
      await db('wallets').where({ id: wallet.id }).update({ balance: 0 });
    }
    // Note: COALESCE logic would need to be done via Supabase SQL or manually
    // For now, we'll just ensure null balances are set to 0
    const allWallets = await db('wallets').select(['id']).execute();
    console.log(`✅ Wallets normalized. Total wallets: ${allWallets.length}`);
  } catch (e) {
    console.error('❌ Normalize error:', e);
    process.exitCode = 1;
  } finally {
    // Supabase doesn't need explicit connection cleanup
  }
})();



