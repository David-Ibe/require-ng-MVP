const { Client } = require('pg');

async function createDatabase() {
  const client = new Client({
    user: 'postgres',
    host: 'localhost',
    port: 5432,
    password: '', // Empty password
    database: 'postgres' // Connect to default postgres database first
  });

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL');
    
    // Check if database exists
    const result = await client.query("SELECT 1 FROM pg_database WHERE datname = 'requireng_db'");
    
    if (result.rows.length === 0) {
      console.log('📦 Creating database requireng_db...');
      await client.query('CREATE DATABASE requireng_db');
      console.log('✅ Database requireng_db created successfully!');
    } else {
      console.log('✅ Database requireng_db already exists');
    }
    
  } catch (error) {
    console.error('❌ Error creating database:', error.message);
  } finally {
    await client.end();
  }
}

createDatabase();

