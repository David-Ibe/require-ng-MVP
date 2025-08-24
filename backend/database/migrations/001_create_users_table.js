/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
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
    table.enum('kyc_status', ['pending', 'in_progress', 'approved', 'rejected']).defaultTo('pending');
    table.text('kyc_rejection_reason');
    table.timestamp('kyc_verified_at');
    
    // Account Status
    table.enum('status', ['active', 'suspended', 'deactivated']).defaultTo('active');
    table.boolean('email_verified').defaultTo(false);
    table.boolean('phone_verified').defaultTo(false);
    table.timestamp('email_verified_at');
    table.timestamp('phone_verified_at');
    
    // 2FA Settings
    table.boolean('two_fa_enabled').defaultTo(false);
    table.string('two_fa_secret');
    table.json('backup_codes');
    
    // Security
    table.timestamp('last_login_at');
    table.string('last_login_ip');
    table.integer('failed_login_attempts').defaultTo(0);
    table.timestamp('locked_until');
    
    // Metadata
    table.json('metadata'); // For storing additional user preferences/settings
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
