const { db, testConnection, initializeDatabase } = require('./config/database');

async function testDatabase() {
  console.log('🔍 Testing database connection...');
  
  try {
    // Test connection
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Database connection failed');
      return;
    }
    
    console.log('✅ Database connection successful');
    
    // Test if tables exist
    console.log('🔍 Checking if crypto_transactions table exists...');
    const tableExists = await db.schema.hasTable('crypto_transactions');
    console.log('Table exists:', tableExists);
    
    if (!tableExists) {
      console.log('🔍 Running migrations...');
      const migrated = await initializeDatabase();
      if (migrated) {
        console.log('✅ Migrations completed successfully');
      } else {
        console.error('❌ Migrations failed');
        return;
      }
    }
    
    // Test query
    console.log('🔍 Testing query on crypto_transactions table...');
    const result = await db('crypto_transactions').count('* as count').first();
    console.log('Query result:', result);
    
    console.log('✅ Database test completed successfully');
    
  } catch (error) {
    console.error('❌ Database test failed:', error);
  } finally {
    await db.destroy();
  }
}

testDatabase();



