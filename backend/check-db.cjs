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

async function checkDatabase() {
  try {
    console.log('🔍 Checking database structure...');
    
    // First, let's see what tables exist
    const tables = await knex.raw("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';");
    console.log('📋 Tables in database:', tables.rows);
    
    // Check if wallets table exists
    const walletsTableExists = tables.rows.some(table => table.table_name === 'wallets');
    
    if (!walletsTableExists) {
      console.log('❌ Wallets table does not exist in database');
      return;
    }
    
    console.log('🔍 Checking for old Bitcoin address in database...');
    
    const wallets = await knex('wallets')
      .where('wallet_address', 'like', '%bc1c6eff9e71c2052f285d4f3a6e2cf377230822616%')
      .select('*');
    
    console.log('Found wallets with old Bitcoin address:', wallets);
    
    if (wallets.length > 0) {
      console.log('🗑️ Deleting old Bitcoin wallet...');
      await knex('wallets')
        .where('wallet_address', 'like', '%bc1c6eff9e71c2052f285d4f3a6e2cf377230822616%')
        .del();
      console.log('✅ Old Bitcoin wallet deleted!');
    } else {
      console.log('✅ No old Bitcoin wallet found in database');
    }
    
    // Also check for any other old wallet addresses
    const allWallets = await knex('wallets').select('*');
    console.log('📊 Total wallets in database:', allWallets.length);
    
    for (const wallet of allWallets) {
      console.log(`- ${wallet.crypto_type}: ${wallet.wallet_address}`);
    }
    
  } catch (error) {
    console.error('❌ Error checking database:', error);
  } finally {
    await knex.destroy();
  }
}

checkDatabase();
