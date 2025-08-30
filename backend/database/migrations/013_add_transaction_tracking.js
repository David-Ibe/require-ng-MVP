/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.alterTable('crypto_transactions', function(table) {
    // Add transaction tracking fields (only if they don't exist)
    table.string('transaction_id').unique().index(); // Unique transaction ID
    table.string('blockchain_tx_hash').index(); // Blockchain transaction hash
    table.timestamp('confirmation_time'); // When transaction was confirmed
    table.integer('confirmations').defaultTo(0); // Number of confirmations
    table.string('retry_count').defaultTo('0'); // Number of retry attempts
    table.timestamp('last_retry_time'); // Last retry attempt time
    table.string('gas_price'); // Gas price used for transaction
    table.string('gas_limit'); // Gas limit used for transaction
    table.string('gas_used'); // Actual gas used
    table.string('block_number'); // Block number where transaction was included
    table.string('from_address').index(); // Sender address
    table.string('to_address').index(); // Recipient address
    table.string('network'); // Network (ethereum, bsc, polygon, etc.)
    table.json('metadata'); // Additional transaction metadata
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.alterTable('crypto_transactions', function(table) {
    table.dropColumn('transaction_id');
    table.dropColumn('blockchain_tx_hash');
    table.dropColumn('confirmation_time');
    table.dropColumn('confirmations');
    table.dropColumn('retry_count');
    table.dropColumn('last_retry_time');
    table.dropColumn('gas_price');
    table.dropColumn('gas_limit');
    table.dropColumn('gas_used');
    table.dropColumn('block_number');
    table.dropColumn('from_address');
    table.dropColumn('to_address');
    table.dropColumn('network');
    table.dropColumn('metadata');
  });
};
