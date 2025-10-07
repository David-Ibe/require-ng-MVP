const knex = require('knex');
const knexfile = require('./knexfile');

async function checkSchema() {
  const db = knex(knexfile.development);
  
  try {
    // Check users table columns
    const usersColumns = await db.raw(`
      SELECT column_name, data_type, is_nullable, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      ORDER BY ordinal_position;
    `);
    
    console.log('📊 Users table columns:');
    console.table(usersColumns.rows);
    
    // Check if KYC columns exist
    const kycColumns = usersColumns.rows.filter(col => 
      col.column_name.includes('kyc') || 
      col.column_name.includes('daily_transaction') ||
      col.column_name.includes('monthly_transaction') ||
      col.column_name.includes('compliance')
    );
    
    console.log('\n🔒 KYC-related columns:');
    if (kycColumns.length > 0) {
      console.table(kycColumns);
    } else {
      console.log('❌ No KYC columns found');
    }
    
  } catch (error) {
    console.error('❌ Error checking schema:', error.message);
  } finally {
    await db.destroy();
  }
}

checkSchema();
