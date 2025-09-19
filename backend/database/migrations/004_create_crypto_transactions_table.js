/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('crypto_transactions', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('wallet_id').references('id').inTable('wallets').onDelete('CASCADE');
    
    // Transaction Information
    table.enum('type', ['send', 'receive', 'swap', 'deposit', 'withdrawal']).notNullable();
    table.decimal('amount', 20, 8).notNullable();
    table.string('currency', 10).notNullable(); // ETH, BTC, USDT, etc.
    table.string('recipient_address');
    table.string('sender_address');
    table.string('transaction_hash');
    
    // Swap Information (for swap transactions)
    table.string('swap_to_currency', 10);
    table.decimal('swap_rate', 20, 8);
    table.decimal('swap_fee', 20, 8);
    table.decimal('swap_result', 20, 8);
    
    // Status
    table.enum('status', ['pending', 'completed', 'failed', 'cancelled']).defaultTo('pending');
    table.text('error_message');
    
    // Timestamps
    table.timestamps(true, true);
    
    // Indexes
    table.index(['user_id']);
    table.index(['wallet_id']);
    table.index(['type']);
    table.index(['status']);
    table.index(['created_at']);
    table.index(['transaction_hash']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('crypto_transactions');
};
