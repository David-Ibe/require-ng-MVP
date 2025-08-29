const crypto = require('crypto');
const { ethers } = require('ethers');

exports.up = async function(knex) {
  // Get all users who have USDT wallets
  const usersWithUSDT = await knex('wallets')
    .where('crypto_type', 'USDT')
    .select('user_id')
    .distinct();

  console.log(`Found ${usersWithUSDT.length} users with USDT wallets`);

  for (const user of usersWithUSDT) {
    const userId = user.user_id;
    
    // Check if user already has multi-network USDT wallets
    const existingMultiNetwork = await knex('wallets')
      .where('user_id', userId)
      .whereIn('crypto_type', ['USDT-ETH', 'USDT-TRON', 'USDT-BSC'])
      .select('crypto_type');

    if (existingMultiNetwork.length > 0) {
      console.log(`User ${userId} already has multi-network USDT wallets, skipping`);
      continue;
    }

    // Generate new multi-network USDT wallets
    const networks = [
      { cryptoType: 'USDT-ETH', network: 'ethereum' },
      { cryptoType: 'USDT-TRON', network: 'tron' },
      { cryptoType: 'USDT-BSC', network: 'bsc' }
    ];

    for (const network of networks) {
      // Generate wallet data
      let address, privateKey;
      
      if (network.network === 'ethereum' || network.network === 'bsc') {
        const wallet = ethers.Wallet.createRandom();
        address = wallet.address;
        privateKey = wallet.privateKey;
      } else if (network.network === 'tron') {
        // Generate mock TRON address for development
        address = 'T' + crypto.randomBytes(20).toString('hex').toUpperCase();
        privateKey = crypto.randomBytes(32).toString('hex');
      }

      // Encrypt private key (simplified for migration)
      const encryptionSecret = process.env.ENCRYPTION_SECRET || process.env.JWT_SECRET || 'requireng-wallet-secret-2024';
      const algorithm = 'aes-256-cbc';
      const key = crypto.scryptSync(userId + encryptionSecret, 'salt', 32);
      const iv = crypto.randomBytes(16);
      
      const cipher = crypto.createCipheriv(algorithm, key, iv);
      let encrypted = cipher.update(privateKey, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const encryptedPrivateKey = JSON.stringify({
        encrypted: encrypted,
        iv: iv.toString('hex')
      });

      // Insert new wallet
      await knex('wallets').insert({
        user_id: userId,
        crypto_type: network.cryptoType,
        address: address,
        encrypted_private_key: encryptedPrivateKey,
        network: network.network,
        balance: '0',
        wallet_type: 'crypto',
        currency: network.cryptoType,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      });

      console.log(`Created ${network.cryptoType} wallet for user ${userId}`);
    }
  }

  // Remove old single USDT wallets
  await knex('wallets')
    .where('crypto_type', 'USDT')
    .del();

  console.log('Migration completed: Multi-network USDT support added');
};

exports.down = async function(knex) {
  // This migration cannot be safely reversed as it involves wallet generation
  console.log('Warning: This migration cannot be safely reversed');
};
