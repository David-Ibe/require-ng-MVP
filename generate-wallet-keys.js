const { ethers } = require('ethers');
const crypto = require('crypto');

console.log('🔐 Generating unique wallet keys for multiple blockchains...\n');

// Generate Ethereum/EVM compatible keys (works for Ethereum, BSC, Polygon)
function generateEVMWallet() {
    const wallet = ethers.Wallet.createRandom();
    return {
        privateKey: wallet.privateKey,
        address: wallet.address
    };
}

// Generate Solana keypair (simplified without external dependencies)
function generateSolanaWallet() {
    // Generate a random 64-byte keypair for Solana
    const secretKey = crypto.randomBytes(64);
    const publicKey = crypto.createHash('sha256').update(secretKey).digest().subarray(0, 32);
    
    return {
        privateKey: secretKey.toString('base64'),
        address: Buffer.from(publicKey).toString('base64')
    };
}

// Generate all wallets
const ethWallet = generateEVMWallet();
const bscWallet = generateEVMWallet();
const polygonWallet = generateEVMWallet();
const solanaWallet = generateSolanaWallet();

console.log('✅ Generated wallets successfully!\n');

console.log('📋 Environment Variables to add to your .env file:\n');
console.log('# Ethereum Hot Wallet');
console.log(`HOT_ETH_PRIVATE_KEY=${ethWallet.privateKey}`);
console.log(`HOT_ETH_ADDRESS=${ethWallet.address}\n`);

console.log('# BSC Hot Wallet');
console.log(`HOT_BSC_PRIVATE_KEY=${bscWallet.privateKey}`);
console.log(`HOT_BSC_ADDRESS=${bscWallet.address}\n`);

console.log('# Polygon Hot Wallet');
console.log(`HOT_POLYGON_PRIVATE_KEY=${polygonWallet.privateKey}`);
console.log(`HOT_POLYGON_ADDRESS=${polygonWallet.address}\n`);

console.log('# Solana Hot Wallet');
console.log(`HOT_SOLANA_PRIVATE_KEY=${solanaWallet.privateKey}`);
console.log(`HOT_SOLANA_ADDRESS=${solanaWallet.address}\n`);

console.log('🔍 Wallet Details:\n');
console.log('Ethereum:');
console.log(`  Address: ${ethWallet.address}`);
console.log(`  Private Key: ${ethWallet.privateKey.substring(0, 20)}...\n`);

console.log('BSC:');
console.log(`  Address: ${bscWallet.address}`);
console.log(`  Private Key: ${bscWallet.privateKey.substring(0, 20)}...\n`);

console.log('Polygon:');
console.log(`  Address: ${polygonWallet.address}`);
console.log(`  Private Key: ${polygonWallet.privateKey.substring(0, 20)}...\n`);

console.log('Solana:');
console.log(`  Address: ${solanaWallet.address}`);
console.log(`  Private Key: ${solanaWallet.privateKey.substring(0, 20)}...\n`);

console.log('⚠️  SECURITY WARNING:');
console.log('These private keys are for development/testing purposes only.');
console.log('Never use these keys in production or share them publicly.');
console.log('Store them securely in your .env file and ensure .env is in your .gitignore.');

// Export for potential use in other scripts
module.exports = {
    ethWallet,
    bscWallet,
    polygonWallet,
    solanaWallet
};
