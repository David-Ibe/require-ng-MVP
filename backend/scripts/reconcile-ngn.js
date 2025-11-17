// Recalculate NGN wallet balance from transaction history
// buy: NGN -= (cryptoAmount * usdRate * usdToNgn) + fee
// sell: NGN += (cryptoAmount * usdRate * usdToNgn) - fee
// deposit: NGN += amount
// withdrawal: NGN -= amount
// send/receive/swap: ignored for NGN (crypto-only here)

require('dotenv').config({ path: '../.env' });
const { db } = require('../utils/supabaseHelper');

function n(x) {
  const v = Number(x);
  return Number.isFinite(v) ? v : 0;
}

(async () => {
  try {
    console.log('🔧 Reconciling NGN balances from transactions...');
    const usdToNgn = Number(process.env.USD_TO_NGN_RATE || 1600);

    // Get all NGN wallets
    const ngnWallets = await db('wallets').select(['id','user_id']).where({ crypto_type: 'NGN' }).execute();
    let updated = 0;

    for (const w of ngnWallets) {
      let ngn = 0;
      const txs = await db('transactions').where({ user_id: w.user_id }).execute();
      for (const tx of txs) {
        const type = (tx.type || '').toLowerCase();
        const from = (tx.from_currency || '').toUpperCase();
        const to = (tx.to_currency || '').toUpperCase();
        const amount = n(tx.amount);
        const usdRate = n(tx.rate); // USD per 1 crypto
        const fee = n(tx.fee);

        switch (type) {
          case 'buy': {
            // Paying NGN to acquire crypto
            const gross = amount * usdRate * usdToNgn;
            const total = gross + fee;
            ngn -= total;
            break;
          }
          case 'sell': {
            // Receiving NGN for sold crypto
            const gross = amount * usdRate * usdToNgn;
            const net = Math.max(0, gross - fee);
            ngn += net;
            break;
          }
          case 'deposit': {
            if (to === 'NGN') ngn += amount;
            break;
          }
          case 'withdrawal': {
            if (from === 'NGN' || to === 'BANK' || to === 'NGN') ngn -= amount;
            break;
          }
          default:
            break;
        }
      }

      const newBal = Math.max(0, Math.round(ngn * 100) / 100);
      await db('wallets').where({ id: w.id }).update({ balance: newBal, updated_at: new Date().toISOString() });
      updated += 1;
    }

    console.log(`✅ NGN reconciliation complete. Wallets updated: ${updated}`);
  } catch (e) {
    console.error('❌ NGN reconcile error:', e);
    process.exitCode = 1;
  } finally {
    // Supabase doesn't need explicit connection cleanup
  }
})();









