#!/usr/bin/env node

/**
 * Script to fix existing wallets that are missing addresses and crypto_type fields
 * This addresses the balance display issue on the dashboard
 */

require('dotenv').config();
const { db: knex } = require('../config/database');
const WalletService = require('../services/walletService');
const logger = require('../utils/logger');

const walletService = new WalletService();

async function fixWallets() {
  try {
    console.log('🔧 Starting wallet fix process...');
    
    // Get all wallets that need fixing
    const walletsToFix = await knex('wallets')
      .where('wallet_type', 'crypto')
      .where(function() {
        this.whereNull('wallet_address')
          .orWhereNull('address')
          .orWhereNull('crypto_type')
          .orWhere('crypto_type', '');
      });
    
    console.log(`📊 Found ${walletsToFix.length} wallets that need fixing`);
    
    if (walletsToFix.length === 0) {
      console.log('✅ All wallets are already properly configured');
      return;
    }
    
    const fixedWallets = [];
    
    for (const wallet of walletsToFix) {
      try {
        console.log(`🔧 Fixing wallet ${wallet.id} (${wallet.currency})`);
        
        // Determine crypto type
        const cryptoType = wallet.crypto_type || wallet.currency;
        
        // Generate wallet address if missing
        let walletAddress = wallet.wallet_address || wallet.address;
        
        if (!walletAddress && cryptoType) {
          try {
            console.log(`  📝 Generating address for ${cryptoType}...`);
            const walletData = await walletService.generateWallet(cryptoType, wallet.user_id.toString());
            walletAddress = walletData.address;
            console.log(`  ✅ Generated address: ${walletAddress}`);
          } catch (error) {
            console.error(`  ❌ Failed to generate address for ${cryptoType}:`, error.message);
            continue;
          }
        }
        
        // Get network info
        const cryptoConfig = walletService.getCryptoConfig(cryptoType);
        const network = cryptoConfig?.network || null;
        
        // Update wallet with missing fields
        const updateData = {
          crypto_type: cryptoType,
          wallet_address: walletAddress,
          address: walletAddress,
          network: network,
          is_permanent: true,
          updated_at: new Date()
        };
        
        // Only update fields that are actually missing
        const filteredUpdateData = {};
        Object.keys(updateData).forEach(key => {
          if (updateData[key] !== null && updateData[key] !== undefined) {
            filteredUpdateData[key] = updateData[key];
          }
        });
        
        await knex('wallets')
          .where('id', wallet.id)
          .update(filteredUpdateData);
        
        fixedWallets.push({
          id: wallet.id,
          currency: wallet.currency,
          cryptoType: cryptoType,
          address: walletAddress,
          network: network
        });
        
        console.log(`  ✅ Fixed wallet ${wallet.id}`);
        
      } catch (error) {
        console.error(`  ❌ Error fixing wallet ${wallet.id}:`, error.message);
      }
    }
    
    console.log(`\n📊 Fix Summary:`);
    console.log(`  - Total wallets processed: ${walletsToFix.length}`);
    console.log(`  - Successfully fixed: ${fixedWallets.length}`);
    console.log(`  - Failed: ${walletsToFix.length - fixedWallets.length}`);
    
    if (fixedWallets.length > 0) {
      console.log(`\n✅ Fixed wallets:`);
      fixedWallets.forEach(wallet => {
        console.log(`  - ${wallet.currency} (${wallet.cryptoType}): ${wallet.address}`);
      });
    }
    
    // Verify the fix
    console.log('\n🔍 Verifying fix...');
    const remainingIssues = await knex('wallets')
      .where('wallet_type', 'crypto')
      .where(function() {
        this.whereNull('wallet_address')
          .orWhereNull('address')
          .orWhereNull('crypto_type')
          .orWhere('crypto_type', '');
      });
    
    if (remainingIssues.length === 0) {
      console.log('✅ All wallets are now properly configured!');
    } else {
      console.log(`⚠️  ${remainingIssues.length} wallets still have issues`);
    }
    
  } catch (error) {
    console.error('❌ Error in wallet fix process:', error);
  } finally {
    await knex.destroy();
  }
}

// Run the fix
if (require.main === module) {
  fixWallets()
    .then(() => {
      console.log('🏁 Wallet fix process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Wallet fix process failed:', error);
      process.exit(1);
    });
}

module.exports = { fixWallets };
