/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.increments('id').primary();
    table.string('email').unique().notNullable();
    table.string('phone_number').unique();
    table.string('password_hash').notNullable();
    table.string('first_name').notNullable();
    table.string('last_name').notNullable();
    table.date('date_of_birth');
    table.string('country', 3).defaultTo('NG'); // ISO country code
    table.string('state');
    table.string('city');
    table.text('address');
    table.string('postal_code');
    
    // KYC Status
    table.string('kyc_status').defaultTo('pending'); // SQLite doesn't support enums
    table.text('kyc_rejection_reason');
    table.datetime('kyc_verified_at');
    
    // Account Status
    table.string('status').defaultTo('active'); // SQLite doesn't support enums
    table.boolean('email_verified').defaultTo(false);
    table.boolean('phone_verified').defaultTo(false);
    table.datetime('email_verified_at');
    table.datetime('phone_verified_at');
    
    // 2FA Settings
    table.boolean('two_fa_enabled').defaultTo(false);
    table.string('two_fa_secret');
    table.text('backup_codes'); // SQLite doesn't have native JSON, use TEXT
    
    // Security
    table.datetime('last_login_at');
    table.string('last_login_ip');
    table.integer('failed_login_attempts').defaultTo(0);
    table.datetime('locked_until');
    
    // Metadata
    table.text('metadata'); // For storing additional user preferences/settings as JSON string
    table.timestamps(true, true);
    
    // Indexes
    table.index(['email']);
    table.index(['phone_number']);
    table.index(['kyc_status']);
    table.index(['status']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('users');
};
