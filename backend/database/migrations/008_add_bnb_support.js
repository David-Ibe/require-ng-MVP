const crypto = require('crypto');
const { ethers } = require('ethers');

exports.up = async function(knex) {
  // Get all users who don't have BNB wallets yet
  const usersWithoutBNB = await knex('wallets')
    .whereNotExists(function() {
      this.select('*')
        .from('wallets as w2')
        .whereRaw('wallets.user_id = w2.user_id')
        .andWhere('w2.crypto_type', 'BNB');
    })
    .select('user_id')
    .distinct();

  console.log(`Found ${usersWithoutBNB.length} users without BNB wallets`);

  for (const user of usersWithoutBNB) {
    const userId = user.user_id;
    
    try {
      // Generate BNB wallet (uses same format as Ethereum since BSC is EVM compatible)
      const wallet = ethers.Wallet.createRandom();
      const address = wallet.address;
      const privateKey = wallet.privateKey;

      // Encrypt private key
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

      // Insert BNB wallet
      await knex('wallets').insert({
        user_id: userId,
        crypto_type: 'BNB',
        address: address,
        encrypted_private_key: encryptedPrivateKey,
        network: 'bsc',
        balance: '0',
        wallet_type: 'crypto',
        currency: 'BNB',
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      });

      console.log(`Created BNB wallet for user ${userId}: ${address.substring(0, 10)}...`);
    } catch (error) {
      console.error(`Failed to create BNB wallet for user ${userId}:`, error.message);
    }
  }

  console.log('Migration completed: BNB support added');
};

exports.down = async function(knex) {
  // Remove BNB wallets
  await knex('wallets')
    .where('crypto_type', 'BNB')
    .del();
  
  console.log('Migration rolled back: BNB wallets removed');
};
