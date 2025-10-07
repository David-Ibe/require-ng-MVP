const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function checkUsersSchema() {
  try {
    console.log('🔍 Checking users table schema...');
    
    // Get table info
    const tableInfo = await db.raw(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Users table columns:');
    tableInfo.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Check existing users
    const users = await db('users').select('*');
    console.log(`\n👥 Found ${users.length} existing users:`);
    users.forEach(user => {
      console.log(`  - ID: ${user.id}, Email: ${user.email}`);
    });
    
  } catch (error) {
    console.error('❌ Error checking users schema:', error);
  } finally {
    await db.destroy();
  }
}

checkUsersSchema();
