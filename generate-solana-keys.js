const { Keypair } = require('@solana/web3.js');
const crypto = require('crypto');

console.log('🔑 Generating Solana Hot Wallet Keys...\n');

// Generate a new Solana keypair
const keypair = Keypair.generate();

// Extract private key as byte array (for .env file)
const privateKeyBytes = Array.from(keypair.secretKey);
const privateKeyJson = JSON.stringify(privateKeyBytes);

// Extract public address
const publicKey = keypair.publicKey.toBase58();

console.log('✅ Solana Keypair Generated Successfully!');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`📍 HOT_SOLANA_ADDRESS: ${publicKey}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`🔐 HOT_SOLANA_PRIVATE_KEY: ${privateKeyJson}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

console.log('\n📝 Add these to your backend/.env file:');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`HOT_SOLANA_ADDRESS=${publicKey}`);
console.log(`HOT_SOLANA_PRIVATE_KEY=${privateKeyJson}`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

console.log('\n🔒 Security Notes:');
console.log('• Store the private key securely');
console.log('• Never commit private keys to version control');
console.log('• Consider using a hardware wallet for production');
console.log('• Backup your keys in multiple secure locations');

console.log('\n🧪 Test the wallet:');
console.log('• Address length:', publicKey.length, 'characters');
console.log('• Private key length:', privateKeyBytes.length, 'bytes');
console.log('• Address starts with:', publicKey.substring(0, 4));

// Validate the keypair
try {
    const testKeypair = Keypair.fromSecretKey(new Uint8Array(privateKeyBytes));
    if (testKeypair.publicKey.toBase58() === publicKey) {
        console.log('✅ Keypair validation: SUCCESS');
    } else {
        console.log('❌ Keypair validation: FAILED');
    }
} catch (error) {
    console.log('❌ Keypair validation: ERROR -', error.message);
}

console.log('\n🎉 Solana keys generated successfully!');
console.log('Copy the HOT_SOLANA_ADDRESS and HOT_SOLANA_PRIVATE_KEY values to your backend/.env file.');

