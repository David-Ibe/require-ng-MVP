// Quick diagnostic script to test Supabase connection
const { supabaseAdmin } = require('./config/supabase');

async function testSupabase() {
  console.log('🔍 Testing Supabase Connection...\n');

  // Test 1: Check if Supabase is configured
  if (!supabaseAdmin) {
    console.error('❌ Supabase is not configured!');
    console.log('\n📋 To fix this:');
    console.log('1. Copy backend/env.example to backend/.env');
    console.log('2. Update SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_KEY');
    console.log('3. Restart the backend server\n');
    process.exit(1);
  }
  console.log('✓ Supabase client is configured');

  // Test 2: Check if users table exists
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('❌ Users table check failed:', error.message);
      console.log('\n📋 To fix this:');
      console.log('1. Go to your Supabase Dashboard → SQL Editor');
      console.log('2. Run the schema from database/schema-structured-compatible.sql');
      console.log('3. Try registration again\n');
      process.exit(1);
    }
    console.log('✓ Users table exists and is accessible');
  } catch (err) {
    console.error('❌ Database connection error:', err.message);
    process.exit(1);
  }

  // Test 3: Check if user_profiles table exists
  try {
    const { error } = await supabaseAdmin
      .from('user_profiles')
      .select('user_id')
      .limit(1);
    
    if (error) {
      console.error('❌ user_profiles table is missing:', error.message);
      console.log('Run the schema file to create all required tables\n');
      process.exit(1);
    }
    console.log('✓ user_profiles table exists');
  } catch (err) {
    console.error('❌ Error checking user_profiles:', err.message);
  }

  // Test 4: Check if user_kyc table exists
  try {
    const { error } = await supabaseAdmin
      .from('user_kyc')
      .select('user_id')
      .limit(1);
    
    if (error) {
      console.error('❌ user_kyc table is missing:', error.message);
      console.log('Run the schema file to create all required tables\n');
      process.exit(1);
    }
    console.log('✓ user_kyc table exists');
  } catch (err) {
    console.error('❌ Error checking user_kyc:', err.message);
  }

  // Test 5: Test auth.users access
  try {
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1
    });
    
    if (error) {
      console.error('❌ Cannot access auth.users:', error.message);
      console.log('Check your SUPABASE_SERVICE_KEY - it should be the service_role key, not anon key\n');
      process.exit(1);
    }
    console.log('✓ Auth admin access working');
    console.log(`✓ Found ${users?.length || 0} existing user(s)`);
  } catch (err) {
    console.error('❌ Auth access error:', err.message);
    process.exit(1);
  }

  console.log('\n✅ All checks passed! Your Supabase is properly configured.\n');
  console.log('If you\'re still getting registration errors, check:');
  console.log('1. Backend console for detailed error messages');
  console.log('2. Browser console for frontend errors');
  console.log('3. Supabase Dashboard → Database → Logs for SQL errors\n');
}

testSupabase().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});

