const knex = require('knex');
const knexfile = require('../knexfile');
const logger = require('../utils/logger');

// Use the same environment as server.js (development by default)
const db = knex(knexfile.development);

/**
 * Ensure critical tables and columns required by wallet send/transactions exist.
 * This is a defensive, idempotent check to avoid runtime 500s due to schema drift.
 */
async function ensureWalletAndTransactionSchema() {
  try {
    logger.info('🔧 Ensuring database schema for wallets and crypto_transactions...');

    // Ensure crypto_transactions table exists
    const hasTransactionsTable = await db.schema.hasTable('crypto_transactions');
    if (!hasTransactionsTable) {
      logger.warn('⚠️ crypto_transactions table missing. Creating minimal table...');
      await db.schema.createTable('crypto_transactions', (table) => {
        table.increments('id').primary();
        table.integer('user_id').notNullable();
        table.integer('wallet_id');
        table.string('type');
        table.string('amount');
        table.string('currency');
        table.string('recipient_address');
        table.string('status');
        table.string('tx_hash');
        table.timestamp('created_at').defaultTo(db.fn.now());
        table.timestamp('updated_at').defaultTo(db.fn.now());
      });
      logger.info('✅ Created crypto_transactions table');
    }

    // Ensure required columns on crypto_transactions
    const txColumns = [
      { name: 'wallet_id', type: 'integer' },
      { name: 'type', type: 'string' },
      { name: 'amount', type: 'string' },
      { name: 'currency', type: 'string' },
      { name: 'recipient_address', type: 'string' },
      { name: 'status', type: 'string' },
      { name: 'tx_hash', type: 'string' },
      { name: 'created_at', type: 'timestamp' },
      { name: 'updated_at', type: 'timestamp' }
    ];

    for (const col of txColumns) {
      const exists = await db.schema.hasColumn('crypto_transactions', col.name);
      if (!exists) {
        logger.warn(`⚠️ Missing column crypto_transactions.${col.name}. Adding...`);
        await db.schema.alterTable('crypto_transactions', (table) => {
          switch (col.type) {
            case 'integer':
              table.integer(col.name);
              break;
            case 'timestamp':
              table.timestamp(col.name).defaultTo(db.fn.now());
              break;
            default:
              table.string(col.name);
          }
        });
        logger.info(`✅ Added crypto_transactions.${col.name}`);
      }
    }

    // Ensure wallets table exists and has balance column used by send route
    const hasWalletsTable = await db.schema.hasTable('wallets');
    if (!hasWalletsTable) {
      logger.warn('⚠️ wallets table missing. Creating minimal table...');
      await db.schema.createTable('wallets', (table) => {
        table.increments('id').primary();
        table.integer('user_id').notNullable();
        table.string('crypto_type');
        table.string('currency');
        table.string('address');
        table.string('wallet_address');
        table.string('balance').defaultTo('0');
        table.timestamp('created_at').defaultTo(db.fn.now());
        table.timestamp('updated_at').defaultTo(db.fn.now());
      });
      logger.info('✅ Created wallets table (minimal)');
    } else {
      const hasBalance = await db.schema.hasColumn('wallets', 'balance');
      if (!hasBalance) {
        logger.warn('⚠️ Missing wallets.balance. Adding with default 0...');
        await db.schema.alterTable('wallets', (table) => {
          table.string('balance').defaultTo('0');
        });
        logger.info('✅ Added wallets.balance');
      }
    }

    logger.info('✅ Database schema check complete');
  } catch (error) {
    logger.error('❌ Schema maintenance failed:', error);
  }
}

module.exports = { ensureWalletAndTransactionSchema };




