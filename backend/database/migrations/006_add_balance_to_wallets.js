/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.alterTable('wallets', function(table) {
    // Add only the missing balance column
    table.decimal('balance', 20, 8).defaultTo(0);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.alterTable('wallets', function(table) {
    table.dropColumn('balance');
  });
};
