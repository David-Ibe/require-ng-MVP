#!/usr/bin/env node

/**
 * Script to clean up unsupported wallets and replace them with supported ones
 * This addresses the balance display issue on the dashboard
 */

require('dotenv').config();
const { db: knex } = require('../config/database');
const WalletService = require('../services/walletService');
const logger = require('../utils/logger');

const walletService = new WalletService();

// Supported cryptocurrencies from keyManagementService
const supportedCryptos = [
  'BTC', 'ETH', 'TRX', 'BNB', 
  'USDC-ETH', 'USDC-BSC', 'USDC-TRON', 'USDC-BTC',
  'USDT-ETH', 'USDT-BSC', 'USDT-TRON',
  'XLM', 'XRP', 'SOL'
];

async function cleanupUnsupportedWallets() {
  try {
    console.log('🧹 Starting cleanup of unsupported wallets...');
    
    // Get all crypto wallets
    const allCryptoWallets = await knex('wallets')
      .where('wallet_type', 'crypto');
    
    console.log(`📊 Found ${allCryptoWallets.length} crypto wallets`);
    
    const unsupportedWallets = allCryptoWallets.filter(wallet => 
      !supportedCryptos.includes(wallet.currency) && 
      !supportedCryptos.includes(wallet.crypto_type)
    );
    
    console.log(`❌ Found ${unsupportedWallets.length} unsupported wallets`);
    
    if (unsupportedWallets.length === 0) {
      console.log('✅ All wallets are supported');
      return;
    }
    
    // Show unsupported wallets
    console.log('\n❌ Unsupported wallets to be removed:');
    unsupportedWallets.forEach(wallet => {
      console.log(`  - ${wallet.currency} (${wallet.crypto_type || 'no crypto_type'}) - ID: ${wallet.id}`);
    });
    
    // Remove unsupported wallets
    const walletIds = unsupportedWallets.map(w => w.id);
    await knex('wallets')
      .whereIn('id', walletIds)
      .del();
    
    console.log(`\n🗑️  Removed ${unsupportedWallets.length} unsupported wallets`);
    
    // Check if we need to create missing supported wallets
    const existingSupportedWallets = await knex('wallets')
      .where('wallet_type', 'crypto')
      .whereIn('currency', supportedCryptos);
    
    const existingCurrencies = existingSupportedWallets.map(w => w.currency);
    const missingCurrencies = supportedCryptos.filter(crypto => !existingCurrencies.includes(crypto));
    
    console.log(`\n📝 Missing supported wallets: ${missingCurrencies.length}`);
    if (missingCurrencies.length > 0) {
      console.log('Missing currencies:', missingCurrencies.join(', '));
      
      // Create missing wallets for user 1 (assuming this is for testing)
      const userId = 1;
      const createdWallets = [];
      
      for (const currency of missingCurrencies) {
        try {
          console.log(`  📝 Creating ${currency} wallet...`);
          
          // Generate wallet address
          const walletData = await walletService.generateWallet(currency, userId.toString());
          
          // Create wallet record
          const [newWallet] = await knex('wallets').insert({
            user_id: userId,
            wallet_type: 'crypto',
            currency: currency,
            crypto_type: currency,
            available_balance: 0,
            pending_balance: 0,
            total_balance: 0,
            balance: 0,
            wallet_address: walletData.address,
            address: walletData.address,
            network: walletData.network,
            status: 'active',
            is_primary: false,
            is_permanent: true,
            created_at: new Date(),
            updated_at: new Date()
          }).returning('*');
          
          createdWallets.push(newWallet);
          console.log(`  ✅ Created ${currency} wallet: ${walletData.address}`);
          
        } catch (error) {
          console.error(`  ❌ Failed to create ${currency} wallet:`, error.message);
        }
      }
      
      console.log(`\n✅ Created ${createdWallets.length} missing wallets`);
    }
    
    // Final verification
    console.log('\n🔍 Final verification...');
    const finalWallets = await knex('wallets')
      .where('wallet_type', 'crypto')
      .select('currency', 'crypto_type', 'address', 'wallet_address');
    
    console.log(`📊 Total crypto wallets: ${finalWallets.length}`);
    
    const stillUnsupported = finalWallets.filter(wallet => 
      !supportedCryptos.includes(wallet.currency) && 
      !supportedCryptos.includes(wallet.crypto_type)
    );
    
    if (stillUnsupported.length === 0) {
      console.log('✅ All remaining wallets are supported!');
    } else {
      console.log(`⚠️  ${stillUnsupported.length} wallets are still unsupported`);
      stillUnsupported.forEach(wallet => {
        console.log(`  - ${wallet.currency} (${wallet.crypto_type || 'no crypto_type'})`);
      });
    }
    
    // Show summary of supported wallets
    console.log('\n📋 Supported wallets summary:');
    const supportedWallets = finalWallets.filter(wallet => 
      supportedCryptos.includes(wallet.currency) || 
      supportedCryptos.includes(wallet.crypto_type)
    );
    
    supportedWallets.forEach(wallet => {
      const address = wallet.address || wallet.wallet_address || 'No address';
      console.log(`  ✅ ${wallet.currency}: ${address}`);
    });
    
  } catch (error) {
    console.error('❌ Error in cleanup process:', error);
  } finally {
    await knex.destroy();
  }
}

// Run the cleanup
if (require.main === module) {
  cleanupUnsupportedWallets()
    .then(() => {
      console.log('🏁 Cleanup process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Cleanup process failed:', error);
      process.exit(1);
    });
}

module.exports = { cleanupUnsupportedWallets };
