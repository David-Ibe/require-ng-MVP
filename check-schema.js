const knex = require('knex')({
  client: 'postgresql',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'requireng',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'kymoby85$'
  }
});

async function checkSchema() {
  try {
    console.log('🔍 Checking crypto_transactions schema...');
    
    // Check if table exists
    const hasTable = await knex.schema.hasTable('crypto_transactions');
    console.log('Table exists:', hasTable);
    
    if (hasTable) {
      // Get table info
      const columns = await knex.raw('SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = ?', ['crypto_transactions']);
      console.log('Columns:', columns);
      
      // Get CHECK constraints
      const constraints = await knex.raw(`
        SELECT conname, pg_get_constraintdef(oid) as definition
        FROM pg_constraint 
        WHERE conrelid = 'crypto_transactions'::regclass 
        AND conname LIKE '%type%'
      `);
      console.log('Type constraints:', constraints);
      
      // Try to see what type values are allowed
      const existingTypes = await knex('crypto_transactions').select('type').distinct();
      console.log('Existing type values:', existingTypes);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await knex.destroy();
  }
}

checkSchema();
