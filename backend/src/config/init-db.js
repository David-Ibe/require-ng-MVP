const { Client } = require('pg');
const knex = require('knex');
const knexfile = require('../../knexfile');

async function initializeDatabase() {
  console.log('🚀 Initializing Require.ng Database...');
  
  try {
    // First, connect to default postgres database to create our database
    const defaultClient = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: 'postgres',
      user: process.env.DB_USER || 'postgres',
      password: 'kymoby85$'
    });

    await defaultClient.connect();
    console.log('✅ Connected to PostgreSQL');

    // Check if our database exists
    const dbExists = await defaultClient.query(
      "SELECT 1 FROM pg_database WHERE datname = 'requireng'"
    );

    if (dbExists.rows.length === 0) {
      console.log('📦 Creating requireng database...');
      await defaultClient.query('CREATE DATABASE requireng');
      console.log('✅ Database created successfully');
    } else {
      console.log('✅ Database already exists');
    }

    await defaultClient.end();

    // Now connect to our database and run migrations
    const db = knex(knexfile.development);
    
    console.log('🔄 Running database migrations...');
    await db.migrate.latest();
    console.log('✅ Migrations completed successfully');

    console.log('🌱 Running database seeds...');
    await db.seed.run();
    console.log('✅ Seeds completed successfully');

    await db.destroy();
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    process.exit(1);
  }
}

// Run if this file is executed directly
if (require.main === module) {
  require('dotenv').config();
  initializeDatabase();
}

module.exports = { initializeDatabase };
