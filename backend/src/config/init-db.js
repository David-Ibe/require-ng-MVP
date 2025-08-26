const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Database configuration for initialization
const initPool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

async function initializeDatabase() {
  const client = await initPool.connect();
  
  try {
    console.log('🔄 Initializing Require.ng database...');
    
    // Create database if it doesn't exist
    const dbName = process.env.DB_NAME || 'requireng';
    const dbExists = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );
    
    if (dbExists.rows.length === 0) {
      console.log(`📦 Creating database: ${dbName}`);
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Database ${dbName} created successfully`);
    } else {
      console.log(`✅ Database ${dbName} already exists`);
    }
    
    // Close the initial connection
    await client.end();
    
    // Connect to the specific database
    const dbPool = new Pool({
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: dbName,
      password: process.env.DB_PASSWORD || 'password',
      port: process.env.DB_PORT || 5432,
    });
    
    const dbClient = await dbPool.connect();
    
    try {
      // Read and execute schema
      const schemaPath = path.join(__dirname, 'schema.sql');
      const schema = fs.readFileSync(schemaPath, 'utf8');
      
      console.log('📋 Executing database schema...');
      await dbClient.query(schema);
      console.log('✅ Database schema executed successfully');
      
      // Insert initial data
      console.log('📝 Inserting initial data...');
      
      // Insert sample exchange rates
      const exchangeRates = [
        { from: 'USD', to: 'NGN', rate: 1600.00, source: 'manual' },
        { from: 'EUR', to: 'NGN', rate: 1700.00, source: 'manual' },
        { from: 'GBP', to: 'NGN', rate: 2100.00, source: 'manual' },
        { from: 'NGN', to: 'USD', rate: 0.000625, source: 'manual' },
        { from: 'NGN', to: 'EUR', rate: 0.000588, source: 'manual' },
        { from: 'NGN', to: 'GBP', rate: 0.000476, source: 'manual' },
      ];
      
      for (const rate of exchangeRates) {
        await dbClient.query(
          'INSERT INTO exchange_rates (from_currency, to_currency, rate, source) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
          [rate.from, rate.to, rate.rate, rate.source]
        );
      }
      
      console.log('✅ Initial data inserted successfully');
      console.log('🎉 Database initialization completed!');
      
    } finally {
      await dbClient.end();
    }
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  } finally {
    await initPool.end();
  }
}

// Run initialization if this file is executed directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('✅ Database setup completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Database setup failed:', error);
      process.exit(1);
    });
}

module.exports = { initializeDatabase };
