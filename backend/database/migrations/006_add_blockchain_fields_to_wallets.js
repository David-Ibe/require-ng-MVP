exports.up = function(knex) {
  return knex.schema.alterTable('wallets', function(table) {
    // Add new columns for real blockchain functionality
    table.string('crypto_type').nullable(); // ETH, BTC, USDT, etc.
    table.string('address').nullable(); // Blockchain address
    table.text('encrypted_private_key').nullable(); // Encrypted private key
    table.string('network').nullable(); // ethereum, bitcoin, tron
    
    // Add indexes for new columns
    table.index(['user_id', 'crypto_type']);
    table.index('address');
  });
};

exports.down = function(knex) {
  return knex.schema.alterTable('wallets', function(table) {
    // Remove added columns
    table.dropColumn('crypto_type');
    table.dropColumn('address');
    table.dropColumn('encrypted_private_key');
    table.dropColumn('network');
  });
};
