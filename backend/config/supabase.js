const { createClient } = require('@supabase/supabase-js');
const logger = require('../utils/logger');

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY; // For admin operations
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY; // For client operations

// In development, allow server to start without Supabase configured
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;

if (!supabaseUrl && !isDevelopment) {
  logger.error('SUPABASE_URL is not defined in environment variables');
  throw new Error('SUPABASE_URL is required');
}

if (!supabaseServiceKey && !isDevelopment) {
  logger.error('SUPABASE_SERVICE_KEY is not defined in environment variables');
  throw new Error('SUPABASE_SERVICE_KEY is required');
}

// Warn if Supabase is not configured
if (!supabaseUrl || !supabaseServiceKey) {
  logger.warn('⚠️  Supabase is not configured. Authentication will not work until you set up Supabase.');
  logger.warn('📝 See SUPABASE_SETUP.md for setup instructions');
}

// Admin client - has elevated privileges for backend operations
const supabaseAdmin = supabaseUrl && supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

// Regular client - for standard operations
const supabase = supabaseUrl && (supabaseAnonKey || supabaseServiceKey)
  ? createClient(supabaseUrl, supabaseAnonKey || supabaseServiceKey)
  : null;

// Test Supabase connection
const testConnection = async () => {
  if (!supabaseAdmin) {
    logger.warn('Supabase not configured - skipping connection test');
    return false;
  }
  
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('count')
      .limit(1);
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = table doesn't exist yet
      logger.error('Supabase connection test failed:', error);
      return false;
    }
    
    logger.info('Supabase connection successful');
    return true;
  } catch (error) {
    logger.error('Supabase connection failed:', error);
    return false;
  }
};

module.exports = {
  supabase,
  supabaseAdmin,
  testConnection
};

