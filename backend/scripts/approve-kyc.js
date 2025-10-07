#!/usr/bin/env node
// Dev-only KYC approval script (idempotent)
// Usage:
//   NODE_ENV=development node scripts/approve-kyc.js --userId=123
// or
//   npm run dev:approve-kyc -- --userId=123

const path = require('path');

if (process.env.NODE_ENV === 'production') {
  console.error('❌ Refusing to run in production. Set NODE_ENV to development/staging.');
  process.exit(1);
}

// Simple arg parser
const argv = process.argv.slice(2);
let userId = process.env.KYC_USER_ID ? Number(process.env.KYC_USER_ID) : undefined;
for (const arg of argv) {
  if (arg.startsWith('--userId=')) {
    userId = Number(arg.split('=')[1]);
  }
}

if (!userId || Number.isNaN(userId)) {
  console.error('❌ Missing --userId or KYC_USER_ID');
  process.exit(1);
}

const knexConfig = require('../knexfile').development;
const knex = require('knex')(knexConfig);

(async () => {
  try {
    const exists = await knex('users').where({ id: userId }).first();
    if (!exists) {
      console.error(`❌ User not found: ${userId}`);
      process.exit(1);
    }

    const changes = await knex('users')
      .where({ id: userId })
      .update({
        kyc_status: 'approved',
        kyc_level: 'basic',
        kyc_verified_at: new Date()
      });

    console.log(`✅ KYC approved for user ${userId}. Rows affected: ${changes}`);
    process.exit(0);
  } catch (e) {
    console.error('❌ KYC approval failed:', e.message);
    process.exit(1);
  } finally {
    await knex.destroy();
  }
})();


