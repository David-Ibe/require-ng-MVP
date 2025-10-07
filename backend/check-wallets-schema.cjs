const knex = require('knex');
const knexfile = require('./knexfile');

const db = knex(knexfile.development);

async function checkWalletsSchema() {
  try {
    console.log('🔍 Checking wallets table schema...');
    
    // Get table info
    const tableInfo = await db.raw(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'wallets' 
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Wallets table columns:');
    tableInfo.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Check existing wallets for user 3
    const wallets = await db('wallets').where('user_id', 3).select('*');
    console.log(`\n💼 Found ${wallets.length} wallets for user 3:`);
    wallets.forEach(wallet => {
      console.log(`  - ${wallet.crypto_type}: ${wallet.balance} (${wallet.network})`);
    });
    
  } catch (error) {
    console.error('❌ Error checking wallets schema:', error);
  } finally {
    await db.destroy();
  }
}

checkWalletsSchema();
