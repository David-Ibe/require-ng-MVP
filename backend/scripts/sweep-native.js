// One-time on-chain settlement: send native coins (ETH/BNB/MATIC) from hot wallet to user wallets
// Uses env RPCs and HOT_*_PRIVATE_KEY. Transfers up to a per-wallet target amount (or full ledger if provided).
require('dotenv').config({ path: '../.env' });
const { db } = require('../utils/supabaseHelper');
const { ethers } = require('ethers');

const ETHEREUM_RPC = process.env.ETHEREUM_RPC || 'https://eth.llamarpc.com';
const BSC_RPC = process.env.BSC_RPC || 'https://bsc-dataseed.binance.org/';
const POLYGON_RPC = process.env.POLYGON_RPC || 'https://polygon-rpc.com/';

const HOT_KEYS = {
  ETH: process.env.HOT_ETH_PRIVATE_KEY || null,
  BNB: process.env.HOT_BSC_PRIVATE_KEY || null,
  MATIC: process.env.HOT_POLYGON_PRIVATE_KEY || null
};

const PROVIDERS = {
  ETH: new ethers.JsonRpcProvider(ETHEREUM_RPC),
  BNB: new ethers.JsonRpcProvider(BSC_RPC),
  MATIC: new ethers.JsonRpcProvider(POLYGON_RPC)
};

function n(x) { const v = Number(x); return Number.isFinite(v) ? v : 0; }

(async () => {
  try {
    console.log('🚚 Starting one-time native coin settlement...');
    const nativeSymbols = ['ETH','BNB','MATIC'];

    // Fetch all native wallets
    const wallets = await db('wallets')
      .select(['id','user_id','crypto_type','address','balance'])
      .whereIn('crypto_type', nativeSymbols)
      .execute();

    const results = [];

    for (const sym of nativeSymbols) {
      const pk = HOT_KEYS[sym];
      if (!pk) { console.warn(`⚠️ Missing hot key for ${sym}; skipping this chain`); continue; }

      const provider = PROVIDERS[sym];
      const hot = new ethers.Wallet(pk, provider);
      const hotAddr = await hot.getAddress();

      console.log(`
=== Chain ${sym} | Hot: ${hotAddr} ===`);
      // Group wallets for this symbol
      const chainWallets = wallets.filter(w => (w.crypto_type || '').toUpperCase() === sym);
      for (const w of chainWallets) {
        const target = n(w.balance); // settle up to DB balance
        if (target <= 0) continue;
        try {
          // Estimate a safe gas reserve
          const gasPrice = await provider.getGasPrice ? await provider.getGasPrice() : (await provider.getFeeData()).gasPrice;
          const estimate = 21000n; // simple transfer
          const feeWei = (gasPrice ? gasPrice : 5_000_000_000n) * estimate;
          const hotBal = await provider.getBalance(hotAddr);
          const targetWei = ethers.parseEther(String(target));
          const sendWei = targetWei > hotBal - feeWei ? (hotBal > feeWei ? hotBal - feeWei : 0n) : targetWei;
          if (sendWei <= 0n) { console.warn(`⚠️ ${sym} hot wallet insufficient for ${w.address}`); continue; }
          console.log(`→ Sending ${ethers.formatEther(sendWei)} ${sym} to ${w.address}`);
          const tx = await hot.sendTransaction({ to: w.address, value: sendWei });
          console.log(`✅ Broadcast: ${tx.hash}`);
          results.push({ sym, to: w.address, amount: ethers.formatEther(sendWei), hash: tx.hash });
        } catch (e) {
          console.warn(`❌ Settlement failed for ${sym} ${w.address}:`, e.message);
        }
      }
    }

    console.log('\n📄 Settlement summary:', results);
  } catch (e) {
    console.error('❌ Sweep error:', e);
    process.exitCode = 1;
  } finally {
    // Supabase doesn't need explicit connection cleanup
  }
})();









