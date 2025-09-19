/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.table('transactions', function(table) {
    // Add any missing columns that might be needed
    table.timestamp('confirmed_at').nullable();
  }).then(() => {
    // Add indexes if they don't exist
    return knex.schema.raw(`
      CREATE INDEX IF NOT EXISTS transactions_user_id_status_index ON transactions (user_id, status);
      CREATE INDEX IF NOT EXISTS transactions_transaction_hash_index ON transactions (transaction_hash);
    `);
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
    table.dropColumn('confirmed_at');
  });
};
