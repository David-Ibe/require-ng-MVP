/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('wallets', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Wallet Type
    table.enum('wallet_type', ['naira', 'crypto']).notNullable();
    table.string('currency', 10).notNullable(); // NGN, USDT, BTC, ETH, etc.
    
    // Balance Information
    table.decimal('available_balance', 20, 8).defaultTo(0);
    table.decimal('pending_balance', 20, 8).defaultTo(0);
    table.decimal('total_balance', 20, 8).defaultTo(0);
    
    // Crypto Wallet Specific
    table.string('crypto_type', 10); // BTC, ETH, BNB, etc.
    table.string('blockchain_network'); // ethereum, bitcoin, bsc, polygon, etc.
    table.string('wallet_address');
    table.text('encrypted_seed_phrase'); // Encrypted BIP39 seed phrase (NEVER store private keys)
    table.string('public_key');
    table.string('derivation_path'); // BIP44 derivation path used
    table.boolean('is_permanent').defaultTo(true); // Wallet addresses never change
    
    // Account Information (for Naira wallet)
    table.string('bank_code');
    table.string('account_number');
    table.string('account_name');
    
    // Status
    table.enum('status', ['active', 'suspended', 'closed']).defaultTo('active');
    table.boolean('is_primary').defaultTo(false);
    
    // Metadata
    table.json('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['user_id']);
    table.index(['wallet_type']);
    table.index(['currency']);
    table.index(['wallet_address']);
    table.index(['account_number']);
    
    // Unique constraints
    table.unique(['user_id', 'currency', 'wallet_type']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('wallets');
};
