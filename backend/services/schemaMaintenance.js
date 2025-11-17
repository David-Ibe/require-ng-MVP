const { supabaseAdmin } = require('../config/supabase');
const logger = require('../utils/logger');

/**
 * Schema maintenance has been migrated to Supabase.
 * Database schema is now managed through Supabase migrations.
 * This file is kept for compatibility but operations are disabled.
 */

async function ensureWalletAndTransactionSchema() {
  try {
    logger.info('🔧 Schema maintenance: Using Supabase-managed schema');
    
    if (!supabaseAdmin) {
      logger.warn('⚠️ Supabase not configured. Database schema checks skipped.');
      return;
    }
    
    // Schema is managed by Supabase migrations
    // Run the SQL from SUPABASE_SETUP.md to set up your schema
    logger.info('✅ Schema check completed (managed by Supabase)');
    
  } catch (error) {
    logger.error('❌ Schema maintenance error:', error.message);
    // Don't throw - allow server to start
  }
}

module.exports = {
  ensureWalletAndTransactionSchema
};
