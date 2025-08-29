/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.table('wallets', function(table) {
    // Add is_permanent column to ensure wallet addresses never change
    table.boolean('is_permanent').defaultTo(false);
    
    // Add index for better performance
    table.index(['user_id', 'crypto_type', 'is_permanent']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.table('wallets', function(table) {
    table.dropIndex(['user_id', 'crypto_type', 'is_permanent']);
    table.dropColumn('is_permanent');
  });
};
