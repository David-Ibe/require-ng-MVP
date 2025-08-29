/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.table('transactions', function(table) {
    // Add any missing columns that might be needed
    table.string('transaction_hash').nullable();
    table.string('block_number').nullable();
    table.timestamp('confirmed_at').nullable();
    table.index(['user_id', 'status']);
    table.index(['transaction_hash']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.table('transactions', function(table) {
    table.dropIndex(['user_id', 'status']);
    table.dropIndex(['transaction_hash']);
    table.dropColumn('transaction_hash');
    table.dropColumn('block_number');
    table.dropColumn('confirmed_at');
  });
};
