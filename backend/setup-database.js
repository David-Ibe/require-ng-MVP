const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function setupDatabase() {
  try {
    console.log('Setting up database...');
    
    // Create users table
    const hasUsersTable = await db.schema.hasTable('users');
    if (!hasUsersTable) {
      console.log('Creating users table...');
      await db.schema.createTable('users', function(table) {
        table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
        table.string('email').unique().notNullable();
        table.string('phone_number').unique();
        table.string('password_hash').notNullable();
        table.string('first_name').notNullable();
        table.string('last_name').notNullable();
        table.date('date_of_birth');
        table.string('country', 3).defaultTo('NG');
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
        table.json('metadata');
        table.timestamps(true, true);
        
        // Indexes
        table.index(['email']);
        table.index(['phone_number']);
        table.index(['kyc_status']);
        table.index(['status']);
      });
      console.log('Users table created successfully');
    } else {
      console.log('Users table already exists');
    }

    // Create wallets table
    const hasWalletsTable = await db.schema.hasTable('wallets');
    if (!hasWalletsTable) {
      console.log('Creating wallets table...');
      await db.schema.createTable('wallets', function(table) {
        table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
        table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
        table.string('crypto_type').notNullable(); // BTC, ETH, USDT, etc.
        table.string('network').notNullable(); // ethereum, tron, bsc, etc.
        table.string('address').notNullable();
        table.string('private_key').notNullable();
        table.decimal('balance', 20, 8).defaultTo(0);
        table.boolean('is_active').defaultTo(true);
        table.timestamps(true, true);
        
        // Indexes
        table.index(['user_id']);
        table.index(['crypto_type']);
        table.index(['network']);
        table.index(['address']);
      });
      console.log('Wallets table created successfully');
    } else {
      console.log('Wallets table already exists');
    }

    // Create transactions table
    const hasTransactionsTable = await db.schema.hasTable('transactions');
    if (!hasTransactionsTable) {
      console.log('Creating transactions table...');
      await db.schema.createTable('transactions', function(table) {
        table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
        table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
        table.uuid('wallet_id').references('id').inTable('wallets').onDelete('CASCADE');
        table.enum('type', ['send', 'receive', 'swap', 'buy', 'sell']).notNullable();
        table.string('from_currency').notNullable();
        table.string('to_currency').notNullable();
        table.decimal('amount', 20, 8).notNullable();
        table.decimal('rate', 20, 8);
        table.decimal('fee', 20, 8).defaultTo(0);
        table.string('recipient_address');
        table.string('sender_address');
        table.string('transaction_hash');
        table.enum('status', ['pending', 'completed', 'failed', 'cancelled']).defaultTo('pending');
        table.text('notes');
        table.timestamps(true, true);
        
        // Indexes
        table.index(['user_id']);
        table.index(['wallet_id']);
        table.index(['type']);
        table.index(['status']);
        table.index(['created_at']);
      });
      console.log('Transactions table created successfully');
    } else {
      console.log('Transactions table already exists');
    }

    console.log('Database setup completed successfully!');
    
  } catch (error) {
    console.error('Database setup failed:', error);
  } finally {
    await db.destroy();
  }
}

setupDatabase();
