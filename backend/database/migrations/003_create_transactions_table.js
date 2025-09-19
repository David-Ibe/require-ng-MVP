/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('transactions', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('reference').unique().notNullable(); // Unique transaction reference
    
    // User Information
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('sender_wallet_id').references('id').inTable('wallets');
    table.uuid('recipient_wallet_id').references('id').inTable('wallets');
    
    // Transaction Type
    table.enum('type', [
      'deposit',           // User funding their account
      'withdrawal',        // User withdrawing to bank
      'transfer_send',     // Sending money internationally
      'transfer_receive',  // Receiving money
      'crypto_buy',        // Buying crypto
      'crypto_sell',       // Selling crypto
      'conversion',        // Currency conversion
      'fee'               // Fee transaction
    ]).notNullable();
    
    // Amount Information
    table.decimal('amount', 20, 8).notNullable();
    table.string('currency', 10).notNullable();
    table.decimal('fee_amount', 20, 8).defaultTo(0);
    table.string('fee_currency', 10);
    table.decimal('exchange_rate', 20, 8);
    table.decimal('recipient_amount', 20, 8);
    table.string('recipient_currency', 10);
    
    // Recipient Information (for international transfers)
    table.string('recipient_name');
    table.string('recipient_email');
    table.string('recipient_phone');
    table.string('recipient_bank_name');
    table.string('recipient_bank_code');
    table.string('recipient_account_number');
    table.string('recipient_country', 3);
    
    // Transaction Status
    table.enum('status', [
      'pending',
      'processing',
      'completed',
      'failed',
      'cancelled',
      'refunded'
    ]).defaultTo('pending');
    
    // Payment Gateway Information
    table.string('payment_gateway'); // paystack, flutterwave, binance, etc.
    table.string('gateway_reference');
    table.string('gateway_response_code');
    table.text('gateway_response_message');
    
    // Blockchain Information (for crypto transactions)
    table.string('blockchain_network');
    table.string('transaction_hash');
    table.string('from_address');
    table.string('to_address');
    table.integer('block_number');
    table.integer('confirmations').defaultTo(0);
    
    // Timing
    table.timestamp('initiated_at').defaultTo(knex.fn.now());
    table.timestamp('processed_at');
    table.timestamp('completed_at');
    table.timestamp('failed_at');
    
    // Notes and Metadata
    table.text('description');
    table.text('failure_reason');
    table.json('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['user_id']);
    table.index(['reference']);
    table.index(['type']);
    table.index(['status']);
    table.index(['gateway_reference']);
    table.index(['transaction_hash']);
    table.index(['created_at']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('transactions');
};
