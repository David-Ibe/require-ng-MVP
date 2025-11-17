const path = require('path');
const fs = require('fs');
const { db } = require('../utils/supabaseHelper');

function readJsonSafe(file) {
  try {
    if (!fs.existsSync(file)) return null;
    const data = fs.readFileSync(file, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

async function main() {
  const root = path.join(__dirname, '..', '..');
  const usersPath = path.join(root, 'users.json');
  const walletsPath = path.join(root, 'wallets.json');
  const txPath = path.join(root, 'transactions.json');
  const revenuePath = path.join(root, 'revenue.json');
  const profitsPath = path.join(root, 'platform-profits.json');

  const usersJson = readJsonSafe(usersPath) || { users: [] };
  const walletsJson = readJsonSafe(walletsPath) || { wallets: [] };
  const txJson = readJsonSafe(txPath) || { transactions: [] };
  const revJson = readJsonSafe(revenuePath) || {};
  const profJson = readJsonSafe(profitsPath) || {};

  const userCount = (usersJson.users || []).length;
  const walletCount = (walletsJson.wallets || []).length;
  const txCount = (txJson.transactions || []).length;
  console.log(`Importing ${userCount} users, ${walletCount} wallets, ${txCount} transactions...`);

  // Users: insert by email (let DB generate UUIDs)
  const legacyIdToUuid = new Map();
  for (const u of usersJson.users || []) {
    if (!u || !u.email) { continue; }
    let row = await db('users').select('*').where({ email: u.email }).first();
    if (!row) {
      const record = {
        email: u.email,
        phone_number: u.phone || null,
        password_hash: u.password || '',
        first_name: u.firstName || 'User',
        last_name: u.lastName || 'User',
        country: 'NG',
        status: 'active',
        created_at: u.createdAt ? new Date(u.createdAt) : new Date(),
        updated_at: u.updatedAt ? new Date(u.updatedAt) : new Date(),
      };
      const result = await db('users').insert(record);
      row = result[0];
    }
    legacyIdToUuid.set(u.id, row.id);
  }

  // Wallets (preserve relationships using userId from JSON)
  for (const w of walletsJson.wallets || []) {
    if (!w || !w.userId) { continue; }
    const userUuid = legacyIdToUuid.get(w.userId);
    if (!userUuid) { continue; }

    const record = {
      user_id: userUuid,
      crypto_type: w.currency || w.cryptoType || w.type || 'NGN',
      network: w.network || (w.type === 'fiat' ? 'fiat' : 'ethereum'),
      address: w.address || w.accountNumber || '',
      private_key: w.privateKey || '',
      balance: String(w.availableBalance ?? w.balance ?? 0),
      is_active: true,
      created_at: w.createdAt ? new Date(w.createdAt) : new Date(),
      updated_at: w.updatedAt ? new Date(w.updatedAt) : new Date(),
    };
    const exists = await db('wallets')
      .select('id')
      .where({ user_id: record.user_id, crypto_type: record.crypto_type, network: record.network, address: record.address })
      .first();
    if (!exists) await db('wallets').insert(record);
  }

  // Transactions
  const normalizeType = (raw) => {
    const v = (raw || '').toString().toLowerCase();
    if (['sell','buy','swap','send','receive'].includes(v)) return v;
    if (v.includes('crypto_sell')) return 'sell';
    if (v.includes('crypto_buy')) return 'buy';
    if (v.includes('crypto_swap')) return 'swap';
    if (v.includes('withdraw') || v.includes('send')) return 'send';
    if (v.includes('deposit') || v.includes('receive')) return 'receive';
    return 'sell';
  };

  for (const t of (txJson.transactions || [])) {
    const userLegacy = t.userId || null;
    const userId = userLegacy ? legacyIdToUuid.get(userLegacy) : null;
    if (!userId) continue;
    const record = {
      user_id: userId,
      wallet_id: null,
      type: normalizeType(t.type),
      from_currency: t.currency || t.fromCurrency || 'USDT',
      to_currency: t.toCurrency || 'NGN',
      amount: String(t.amount || 0),
      rate: String(t.rate || 0),
      fee: String(t.platformFee || 0),
      recipient_address: t.toAddress || null,
      sender_address: t.fromAddress || null,
      transaction_hash: t.txHash || null,
      status: t.status || 'completed',
      notes: t.notes || null,
      created_at: t.createdAt ? new Date(t.createdAt) : new Date(),
      updated_at: t.updatedAt ? new Date(t.updatedAt) : new Date(),
    };
    // naive de-dup: skip if a tx with same user_id, amount, type and timestamp already exists
    const dup = await db('transactions')
      .select('id')
      .where({ user_id: record.user_id, type: record.type, amount: record.amount, transaction_hash: record.transaction_hash })
      .first();
    if (!dup) {
      await db('transactions').insert(record);
    }
  }

  console.log('Import complete.');
  // Supabase doesn't need explicit connection cleanup
}

main().catch(async (e) => { console.error(e); process.exit(1); });


