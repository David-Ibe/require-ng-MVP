/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('exchange_rates', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    
    // Currency Pair
    table.string('from_currency', 10).notNullable();
    table.string('to_currency', 10).notNullable();
    
    // Rate Information
    table.decimal('rate', 20, 8).notNullable();
    table.decimal('buy_rate', 20, 8); // Rate when buying from_currency
    table.decimal('sell_rate', 20, 8); // Rate when selling from_currency
    table.decimal('spread_percentage', 8, 4).defaultTo(0); // Our profit margin
    
    // Source Information
    table.string('source').notNullable(); // binance, coinbase, cbn, etc.
    table.string('source_reference');
    
    // Validity
    table.timestamp('valid_from').defaultTo(knex.fn.now());
    table.timestamp('valid_until');
    table.boolean('is_active').defaultTo(true);
    
    // Metadata
    table.json('metadata');
    table.timestamps(true, true);
    
    // Indexes
    table.index(['from_currency', 'to_currency']);
    table.index(['source']);
    table.index(['is_active']);
    table.index(['valid_from', 'valid_until']);
    
    // Unique constraint for active rates
    table.unique(['from_currency', 'to_currency', 'source'], {
      predicate: knex.where('is_active', true)
    });
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('exchange_rates');
};
