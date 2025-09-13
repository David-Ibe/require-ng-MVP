const { ethers } = require('ethers');
const logger = require('../utils/logger');
const blockchainService = require('./blockchainService');

// Map cryptoType used in walletService to an underlying network label for blockchainService
function mapCryptoTypeToNetwork(cryptoType) {
	if (!cryptoType || typeof cryptoType !== 'string') return null;
	const upper = cryptoType.toUpperCase();
	if (upper === 'ETH' || upper === 'USDC-ETH' || upper === 'USDT-ETH') return 'ethereum';
	if (upper === 'BNB' || upper === 'USDC-BSC' || upper === 'USDT-BSC') return 'bsc';
	if (upper === 'TRX' || upper === 'USDC-TRON' || upper === 'USDT-TRON') return 'tron';
	if (upper === 'BTC' || upper === 'USDC-BTC') return 'bitcoin';
	if (upper === 'MATIC' || upper === 'USDC-POLYGON' || upper === 'USDT-POLYGON') return 'polygon';
	if (upper === 'ARB' || upper === 'USDC-ARBITRUM' || upper === 'USDT-ARBITRUM') return 'arbitrum';
	if (upper === 'OP' || upper === 'USDC-OPTIMISM' || upper === 'USDT-OPTIMISM') return 'optimism';
	if (upper === 'BASE' || upper === 'USDC-BASE' || upper === 'USDT-BASE') return 'base';
	if (upper === 'AVAX' || upper === 'USDC-AVALANCHE' || upper === 'USDT-AVALANCHE') return 'avalanche';
	// Fallbacks
	if (upper === 'XLM') return 'stellar';
	if (upper === 'XRP') return 'ripple';
	if (upper === 'SOL') return 'solana';
	if (upper === 'ADA') return 'cardano';
	if (upper === 'DOT') return 'polkadot';
	if (upper === 'LTC') return 'litecoin';
	if (upper === 'BCH') return 'bitcoin-cash';
	if (upper === 'EOS') return 'eos';
	return null;
}

// Generate a wallet for the given cryptoType, returning minimal fields the caller expects
function generateWallet(cryptoType) {
	try {
		const network = mapCryptoTypeToNetwork(cryptoType) || 'ethereum';
		// Use blockchainService for supported networks where possible
		try {
			const w = blockchainService.generateWallet(network);
			return w;
		} catch (innerErr) {
			logger.warn(`blockchainService.generateWallet failed for ${network}: ${innerErr.message}. Falling back to mock.`);
		}
		// Fallback: create a deterministic mock structure
		if (network === 'ethereum' || network === 'bsc') {
			const wallet = ethers.Wallet.createRandom();
			return { address: wallet.address, privateKey: wallet.privateKey, mnemonic: wallet.mnemonic?.phrase || null };
		}
		return {
			address: `mock_${cryptoType}_${Math.random().toString(16).slice(2)}`,
			privateKey: Math.random().toString(16).slice(2).padEnd(64, '0'),
			mnemonic: null
		};
	} catch (error) {
		logger.error('generateWallet adapter error:', error);
		return { address: `mock_${cryptoType}_fallback`, privateKey: '0'.repeat(64), mnemonic: null };
	}
}

// Validate an address for the given cryptoType
function validateAddress(cryptoType, address) {
	try {
		const network = mapCryptoTypeToNetwork(cryptoType);
		if (network === 'ethereum' || network === 'bsc' || network === 'base' || network === 'optimism' || network === 'arbitrum' || network === 'polygon' || network === 'avalanche') {
			return ethers.isAddress(address);
		}
		if (network === 'bitcoin') {
			// Basic BTC format heuristic (do not throw)
			return typeof address === 'string' && (address.startsWith('1') || address.startsWith('3') || address.startsWith('bc1'));
		}
		// For other networks, defer to blockchainService when possible, otherwise allow false
		if (network) {
			try { return blockchainService.validateAddress(address, network); } catch (_) { /* ignore */ }
		}
		return false;
	} catch (error) {
		return false;
	}
}

// Unified balance getter used by walletService. Intentionally safe and non-throwing.
// Signature expected by walletService: getBalance(cryptoType, providersMap, address)
async function getBalance(cryptoType, _providers, address) {
	try {
		const network = mapCryptoTypeToNetwork(cryptoType);
		if (!network) return '0';
		// Use blockchainService where supported; otherwise return "0" as safe fallback
		try {
			const bal = await blockchainService.getBalance(address, network);
			if (bal === undefined || bal === null) return '0';
			return bal.toString();
		} catch (innerErr) {
			logger.warn(`blockchainService.getBalance failed for ${network}: ${innerErr.message}. Returning 0.`);
			return '0';
		}
	} catch (error) {
		logger.error('getBalance adapter error:', error);
		return '0';
	}
}

module.exports = {
	generateWallet,
	validateAddress,
	getBalance
};
