/**
 * Database Optimization Migration
 * Adds indexes, constraints, and optimizations for better performance
 */

exports.up = async function(knex) {
  // Add indexes for users table
  await knex.schema.alterTable('users', (table) => {
    // Index for email lookups (already unique, but ensure index exists)
    table.index('email', 'idx_users_email');
    
    // Index for phone lookups
    table.index('phone', 'idx_users_phone');
    
    // Index for KYC status filtering
    table.index('kyc_status', 'idx_users_kyc_status');
    
    // Index for active users
    table.index('is_active', 'idx_users_is_active');
    
    // Composite index for active verified users
    table.index(['is_active', 'kyc_status'], 'idx_users_active_verified');
    
    // Index for created_at for time-based queries
    table.index('created_at', 'idx_users_created_at');
  });

  // Add indexes for wallets table
  await knex.schema.alterTable('wallets', (table) => {
    // Index for user_id lookups (foreign key)
    table.index('user_id', 'idx_wallets_user_id');
    
    // Index for crypto_type filtering
    table.index('crypto_type', 'idx_wallets_crypto_type');
    
    // Index for address lookups
    table.index('address', 'idx_wallets_address');
    
    // Index for network filtering
    table.index('network', 'idx_wallets_network');
    
    // Index for wallet status
    table.index('status', 'idx_wallets_status');
    
    // Composite index for user's crypto wallets
    table.index(['user_id', 'crypto_type'], 'idx_wallets_user_crypto');
    
    // Composite index for active wallets by network
    table.index(['network', 'status'], 'idx_wallets_network_status');
    
    // Index for balance queries
    table.index('balance', 'idx_wallets_balance');
    
    // Index for created_at
    table.index('created_at', 'idx_wallets_created_at');
  });

  // Add indexes for crypto_transactions table
  await knex.schema.alterTable('crypto_transactions', (table) => {
    // Index for user_id lookups
    table.index('user_id', 'idx_crypto_transactions_user_id');
    
    // Index for wallet_id lookups
    table.index('wallet_id', 'idx_crypto_transactions_wallet_id');
    
    // Index for transaction type filtering
    table.index('type', 'idx_crypto_transactions_type');
    
    // Index for currency filtering
    table.index('currency', 'idx_crypto_transactions_currency');
    
    // Index for status filtering
    table.index('status', 'idx_crypto_transactions_status');
    
    // Index for transaction hash lookups
    table.index('transaction_hash', 'idx_crypto_transactions_hash');
    
    // Index for recipient address lookups
    table.index('recipient_address', 'idx_crypto_transactions_recipient');
    
    // Composite index for user's transactions by type
    table.index(['user_id', 'type'], 'idx_crypto_transactions_user_type');
    
    // Composite index for user's transactions by currency
    table.index(['user_id', 'currency'], 'idx_crypto_transactions_user_currency');
    
    // Composite index for user's transactions by status
    table.index(['user_id', 'status'], 'idx_crypto_transactions_user_status');
    
    // Composite index for transactions by currency and status
    table.index(['currency', 'status'], 'idx_crypto_transactions_currency_status');
    
    // Index for created_at for time-based queries
    table.index('created_at', 'idx_crypto_transactions_created_at');
    
    // Index for updated_at for recent activity
    table.index('updated_at', 'idx_crypto_transactions_updated_at');
  });

  // Add indexes for fiat_transactions table
  await knex.schema.alterTable('fiat_transactions', (table) => {
    // Index for user_id lookups
    table.index('user_id', 'idx_fiat_transactions_user_id');
    
    // Index for transaction type
    table.index('type', 'idx_fiat_transactions_type');
    
    // Index for currency filtering
    table.index('currency', 'idx_fiat_transactions_currency');
    
    // Index for status filtering
    table.index('status', 'idx_fiat_transactions_status');
    
    // Index for payment provider
    table.index('payment_provider', 'idx_fiat_transactions_provider');
    
    // Index for reference lookups
    table.index('reference', 'idx_fiat_transactions_reference');
    
    // Composite index for user's transactions by type
    table.index(['user_id', 'type'], 'idx_fiat_transactions_user_type');
    
    // Composite index for user's transactions by status
    table.index(['user_id', 'status'], 'idx_fiat_transactions_user_status');
    
    // Composite index for transactions by provider and status
    table.index(['payment_provider', 'status'], 'idx_fiat_transactions_provider_status');
    
    // Index for created_at
    table.index('created_at', 'idx_fiat_transactions_created_at');
  });

  // Add indexes for swap_transactions table
  await knex.schema.alterTable('swap_transactions', (table) => {
    // Index for user_id lookups
    table.index('user_id', 'idx_swap_transactions_user_id');
    
    // Index for from_currency filtering
    table.index('from_currency', 'idx_swap_transactions_from_currency');
    
    // Index for to_currency filtering
    table.index('to_currency', 'idx_swap_transactions_to_currency');
    
    // Index for status filtering
    table.index('status', 'idx_swap_transactions_status');
    
    // Composite index for user's swaps by status
    table.index(['user_id', 'status'], 'idx_swap_transactions_user_status');
    
    // Composite index for currency pair filtering
    table.index(['from_currency', 'to_currency'], 'idx_swap_transactions_currency_pair');
    
    // Index for created_at
    table.index('created_at', 'idx_swap_transactions_created_at');
  });

  // Add indexes for exchange_rates table
  await knex.schema.alterTable('exchange_rates', (table) => {
    // Index for currency lookups
    table.index('currency', 'idx_exchange_rates_currency');
    
    // Index for timestamp for time-based queries
    table.index('timestamp', 'idx_exchange_rates_timestamp');
    
    // Composite index for latest rates by currency
    table.index(['currency', 'timestamp'], 'idx_exchange_rates_currency_timestamp');
  });

  // Add indexes for audit_logs table
  await knex.schema.alterTable('audit_logs', (table) => {
    // Index for user_id lookups
    table.index('user_id', 'idx_audit_logs_user_id');
    
    // Index for action filtering
    table.index('action', 'idx_audit_logs_action');
    
    // Index for resource filtering
    table.index('resource', 'idx_audit_logs_resource');
    
    // Index for IP address filtering
    table.index('ip_address', 'idx_audit_logs_ip_address');
    
    // Composite index for user's actions
    table.index(['user_id', 'action'], 'idx_audit_logs_user_action');
    
    // Index for timestamp
    table.index('timestamp', 'idx_audit_logs_timestamp');
  });

  // Add constraints and validations
  await knex.schema.alterTable('users', (table) => {
    // Add check constraint for email format
    table.check('email ~* \'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$\'', [], 'chk_users_email_format');
    
    // Add check constraint for phone format
    table.check('phone ~* \'^\\+?[1-9]\\d{1,14}$\'', [], 'chk_users_phone_format');
    
    // Add check constraint for KYC status
    table.check('kyc_status IN (\'pending\', \'verified\', \'rejected\')', [], 'chk_users_kyc_status');
    
    // Add check constraint for balance (non-negative)
    table.check('balance >= 0', [], 'chk_users_balance_positive');
  });

  await knex.schema.alterTable('wallets', (table) => {
    // Add check constraint for balance (non-negative)
    table.check('balance >= 0', [], 'chk_wallets_balance_positive');
    
    // Add check constraint for crypto_type
    table.check('crypto_type IN (\'BTC\', \'ETH\', \'TRX\', \'BNB\', \'USDC\', \'USDT\', \'XLM\', \'XRP\', \'SOL\')', [], 'chk_wallets_crypto_type');
    
    // Add check constraint for status
    table.check('status IN (\'active\', \'inactive\', \'suspended\')', [], 'chk_wallets_status');
    
    // Add check constraint for wallet_type
    table.check('wallet_type IN (\'crypto\', \'fiat\')', [], 'chk_wallets_wallet_type');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    // Add check constraint for amount (positive)
    table.check('amount > 0', [], 'chk_crypto_transactions_amount_positive');
    
    // Add check constraint for fees (non-negative)
    table.check('network_fee >= 0 AND service_fee >= 0 AND total_fees >= 0', [], 'chk_crypto_transactions_fees_positive');
    
    // Add check constraint for type
    table.check('type IN (\'send\', \'receive\', \'swap\')', [], 'chk_crypto_transactions_type');
    
    // Add check constraint for status
    table.check('status IN (\'pending\', \'completed\', \'failed\', \'cancelled\')', [], 'chk_crypto_transactions_status');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    // Add check constraint for amount (positive)
    table.check('amount > 0', [], 'chk_fiat_transactions_amount_positive');
    
    // Add check constraint for fees (non-negative)
    table.check('fees >= 0', [], 'chk_fiat_transactions_fees_positive');
    
    // Add check constraint for type
    table.check('type IN (\'deposit\', \'withdrawal\', \'transfer\')', [], 'chk_fiat_transactions_type');
    
    // Add check constraint for status
    table.check('status IN (\'pending\', \'completed\', \'failed\', \'cancelled\')', [], 'chk_fiat_transactions_status');
  });

  await knex.schema.alterTable('swap_transactions', (table) => {
    // Add check constraint for amounts (positive)
    table.check('from_amount > 0 AND to_amount > 0', [], 'chk_swap_transactions_amounts_positive');
    
    // Add check constraint for fees (non-negative)
    table.check('fees >= 0', [], 'chk_swap_transactions_fees_positive');
    
    // Add check constraint for status
    table.check('status IN (\'pending\', \'completed\', \'failed\', \'cancelled\')', [], 'chk_swap_transactions_status');
  });

  await knex.schema.alterTable('exchange_rates', (table) => {
    // Add check constraint for rates (positive)
    table.check('rate > 0', [], 'chk_exchange_rates_rate_positive');
  });

  // Add foreign key constraints
  await knex.schema.alterTable('wallets', (table) => {
    // Foreign key to users table
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    // Foreign key to users table
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Foreign key to wallets table
    table.foreign('wallet_id').references('id').inTable('wallets').onDelete('CASCADE');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    // Foreign key to users table
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
  });

  await knex.schema.alterTable('swap_transactions', (table) => {
    // Foreign key to users table
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
  });

  await knex.schema.alterTable('audit_logs', (table) => {
    // Foreign key to users table
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
  });

  // Add unique constraints
  await knex.schema.alterTable('wallets', (table) => {
    // Unique constraint for user_id and crypto_type combination
    table.unique(['user_id', 'crypto_type'], 'uq_wallets_user_crypto');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    // Unique constraint for transaction_hash
    table.unique('transaction_hash', 'uq_crypto_transactions_hash');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    // Unique constraint for reference
    table.unique('reference', 'uq_fiat_transactions_reference');
  });

  // Add partial indexes for better performance
  await knex.raw(`
    CREATE INDEX CONCURRENTLY idx_crypto_transactions_pending 
    ON crypto_transactions (created_at) 
    WHERE status = 'pending'
  `);

  await knex.raw(`
    CREATE INDEX CONCURRENTLY idx_crypto_transactions_recent 
    ON crypto_transactions (created_at DESC) 
    WHERE created_at > NOW() - INTERVAL '30 days'
  `);

  await knex.raw(`
    CREATE INDEX CONCURRENTLY idx_wallets_active 
    ON wallets (user_id, crypto_type) 
    WHERE status = 'active'
  `);

  await knex.raw(`
    CREATE INDEX CONCURRENTLY idx_users_verified 
    ON users (id) 
    WHERE kyc_status = 'verified' AND is_active = true
  `);

  // Add statistics for query optimization
  await knex.raw('ANALYZE users');
  await knex.raw('ANALYZE wallets');
  await knex.raw('ANALYZE crypto_transactions');
  await knex.raw('ANALYZE fiat_transactions');
  await knex.raw('ANALYZE swap_transactions');
  await knex.raw('ANALYZE exchange_rates');
  await knex.raw('ANALYZE audit_logs');
};

exports.down = async function(knex) {
  // Drop indexes
  await knex.schema.alterTable('users', (table) => {
    table.dropIndex('email', 'idx_users_email');
    table.dropIndex('phone', 'idx_users_phone');
    table.dropIndex('kyc_status', 'idx_users_kyc_status');
    table.dropIndex('is_active', 'idx_users_is_active');
    table.dropIndex(['is_active', 'kyc_status'], 'idx_users_active_verified');
    table.dropIndex('created_at', 'idx_users_created_at');
  });

  await knex.schema.alterTable('wallets', (table) => {
    table.dropIndex('user_id', 'idx_wallets_user_id');
    table.dropIndex('crypto_type', 'idx_wallets_crypto_type');
    table.dropIndex('address', 'idx_wallets_address');
    table.dropIndex('network', 'idx_wallets_network');
    table.dropIndex('status', 'idx_wallets_status');
    table.dropIndex(['user_id', 'crypto_type'], 'idx_wallets_user_crypto');
    table.dropIndex(['network', 'status'], 'idx_wallets_network_status');
    table.dropIndex('balance', 'idx_wallets_balance');
    table.dropIndex('created_at', 'idx_wallets_created_at');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    table.dropIndex('user_id', 'idx_crypto_transactions_user_id');
    table.dropIndex('wallet_id', 'idx_crypto_transactions_wallet_id');
    table.dropIndex('type', 'idx_crypto_transactions_type');
    table.dropIndex('currency', 'idx_crypto_transactions_currency');
    table.dropIndex('status', 'idx_crypto_transactions_status');
    table.dropIndex('transaction_hash', 'idx_crypto_transactions_hash');
    table.dropIndex('recipient_address', 'idx_crypto_transactions_recipient');
    table.dropIndex(['user_id', 'type'], 'idx_crypto_transactions_user_type');
    table.dropIndex(['user_id', 'currency'], 'idx_crypto_transactions_user_currency');
    table.dropIndex(['user_id', 'status'], 'idx_crypto_transactions_user_status');
    table.dropIndex(['currency', 'status'], 'idx_crypto_transactions_currency_status');
    table.dropIndex('created_at', 'idx_crypto_transactions_created_at');
    table.dropIndex('updated_at', 'idx_crypto_transactions_updated_at');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    table.dropIndex('user_id', 'idx_fiat_transactions_user_id');
    table.dropIndex('type', 'idx_fiat_transactions_type');
    table.dropIndex('currency', 'idx_fiat_transactions_currency');
    table.dropIndex('status', 'idx_fiat_transactions_status');
    table.dropIndex('payment_provider', 'idx_fiat_transactions_provider');
    table.dropIndex('reference', 'idx_fiat_transactions_reference');
    table.dropIndex(['user_id', 'type'], 'idx_fiat_transactions_user_type');
    table.dropIndex(['user_id', 'status'], 'idx_fiat_transactions_user_status');
    table.dropIndex(['payment_provider', 'status'], 'idx_fiat_transactions_provider_status');
    table.dropIndex('created_at', 'idx_fiat_transactions_created_at');
  });

  await knex.schema.alterTable('swap_transactions', (table) => {
    table.dropIndex('user_id', 'idx_swap_transactions_user_id');
    table.dropIndex('from_currency', 'idx_swap_transactions_from_currency');
    table.dropIndex('to_currency', 'idx_swap_transactions_to_currency');
    table.dropIndex('status', 'idx_swap_transactions_status');
    table.dropIndex(['user_id', 'status'], 'idx_swap_transactions_user_status');
    table.dropIndex(['from_currency', 'to_currency'], 'idx_swap_transactions_currency_pair');
    table.dropIndex('created_at', 'idx_swap_transactions_created_at');
  });

  await knex.schema.alterTable('exchange_rates', (table) => {
    table.dropIndex('currency', 'idx_exchange_rates_currency');
    table.dropIndex('timestamp', 'idx_exchange_rates_timestamp');
    table.dropIndex(['currency', 'timestamp'], 'idx_exchange_rates_currency_timestamp');
  });

  await knex.schema.alterTable('audit_logs', (table) => {
    table.dropIndex('user_id', 'idx_audit_logs_user_id');
    table.dropIndex('action', 'idx_audit_logs_action');
    table.dropIndex('resource', 'idx_audit_logs_resource');
    table.dropIndex('ip_address', 'idx_audit_logs_ip_address');
    table.dropIndex(['user_id', 'action'], 'idx_audit_logs_user_action');
    table.dropIndex('timestamp', 'idx_audit_logs_timestamp');
  });

  // Drop partial indexes
  await knex.raw('DROP INDEX CONCURRENTLY IF EXISTS idx_crypto_transactions_pending');
  await knex.raw('DROP INDEX CONCURRENTLY IF EXISTS idx_crypto_transactions_recent');
  await knex.raw('DROP INDEX CONCURRENTLY IF EXISTS idx_wallets_active');
  await knex.raw('DROP INDEX CONCURRENTLY IF EXISTS idx_users_verified');

  // Drop constraints
  await knex.schema.alterTable('users', (table) => {
    table.dropCheck('chk_users_email_format');
    table.dropCheck('chk_users_phone_format');
    table.dropCheck('chk_users_kyc_status');
    table.dropCheck('chk_users_balance_positive');
  });

  await knex.schema.alterTable('wallets', (table) => {
    table.dropCheck('chk_wallets_balance_positive');
    table.dropCheck('chk_wallets_crypto_type');
    table.dropCheck('chk_wallets_status');
    table.dropCheck('chk_wallets_wallet_type');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    table.dropCheck('chk_crypto_transactions_amount_positive');
    table.dropCheck('chk_crypto_transactions_fees_positive');
    table.dropCheck('chk_crypto_transactions_type');
    table.dropCheck('chk_crypto_transactions_status');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    table.dropCheck('chk_fiat_transactions_amount_positive');
    table.dropCheck('chk_fiat_transactions_fees_positive');
    table.dropCheck('chk_fiat_transactions_type');
    table.dropCheck('chk_fiat_transactions_status');
  });

  await knex.schema.alterTable('swap_transactions', (table) => {
    table.dropCheck('chk_swap_transactions_amounts_positive');
    table.dropCheck('chk_swap_transactions_fees_positive');
    table.dropCheck('chk_swap_transactions_status');
  });

  await knex.schema.alterTable('exchange_rates', (table) => {
    table.dropCheck('chk_exchange_rates_rate_positive');
  });

  // Drop foreign keys
  await knex.schema.alterTable('wallets', (table) => {
    table.dropForeign('user_id');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    table.dropForeign('user_id');
    table.dropForeign('wallet_id');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    table.dropForeign('user_id');
  });

  await knex.schema.alterTable('swap_transactions', (table) => {
    table.dropForeign('user_id');
  });

  await knex.schema.alterTable('audit_logs', (table) => {
    table.dropForeign('user_id');
  });

  // Drop unique constraints
  await knex.schema.alterTable('wallets', (table) => {
    table.dropUnique(['user_id', 'crypto_type'], 'uq_wallets_user_crypto');
  });

  await knex.schema.alterTable('crypto_transactions', (table) => {
    table.dropUnique('transaction_hash', 'uq_crypto_transactions_hash');
  });

  await knex.schema.alterTable('fiat_transactions', (table) => {
    table.dropUnique('reference', 'uq_fiat_transactions_reference');
  });
};
