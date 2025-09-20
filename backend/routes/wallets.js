const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { authenticateToken, requireVerification } = require('../middleware/auth');
const WalletService = require('../services/walletService');
const FiatService = require('../services/fiatService');
const TransactionService = require('../services/transactionService');
const ExchangeRateService = require('../services/exchange-rates');
const InputSanitizationService = require('../services/inputSanitizationService');
const ErrorHandlingService = require('../services/errorHandlingService');
const logger = require('../utils/logger');
const { db: knex } = require('../config/database');

const walletService = new WalletService();
const fiatService = new FiatService();
const transactionService = new TransactionService();
const exchangeRateService = ExchangeRateService;
const inputSanitizer = new InputSanitizationService();
const errorHandler = new ErrorHandlingService();
const Standards = require('../services/standards');
const SimpleWalletService = require('../services/simpleWalletService');
const simpleWalletService = new SimpleWalletService();

// Rate limiter for wallet creation endpoints
const walletCreationLimiter = rateLimit({
	windowMs: 5 * 60 * 1000, // 5 minutes
	max: process.env.NODE_ENV === 'development' ? 20 : 3, // More lenient in development
	message: {
		error: 'Too many wallet creation attempts. Please wait before trying again.',
		retryAfter: 5
	},
	standardHeaders: true,
	legacyHeaders: false,
	skip: (req) => {
		// Skip rate limiting for localhost in development
		return process.env.NODE_ENV === 'development' && 
			   (req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1');
	}
});

// Test endpoint for debugging (remove in production)
router.get('/test', async (req, res) => {
	try {
		// Use a test user ID for debugging (must be integer for database)
		const testUserId = 1;
		logger.info(`Test wallet request for user: ${testUserId}`);
		
		// Use the new enhanced method that includes USD/NGN conversion
		const walletData = await walletService.getUserWalletsWithValues(testUserId);
		
		logger.info(`Test wallet response:`, { 
			userId: testUserId, 
			walletsCount: walletData.wallets?.length || 0,
			totalUSD: walletData.totalUSD,
			totalNGN: walletData.totalNGN
		});
		
		res.json({
			success: true,
			data: walletData
		});
		
	} catch (error) {
		logger.error('Error in test wallet route:', error);
		logger.error('Error stack:', error.stack);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get wallet information',
			error: error.stack
		});
	}
});

// Get user's wallet information with USD and NGN values
router.get('/me', authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		logger.info(`Wallet request for user: ${userId}`);
		
		// Get existing wallets from database
		const existingWallets = await knex('wallets').where('user_id', userId);
		
		// Return basic wallet structure for new users
		if (existingWallets.length === 0) {
			return res.json({
				success: true,
				data: {
					wallets: [],
					totalValueUSD: 0,
					totalValueNGN: 0,
					message: 'No wallets found. Create your first wallet to get started.'
				}
			});
		}
		
		// Use wallet service to fetch live on-chain balances with conversions
		const enriched = await walletService.getUserWalletsWithValues(userId);
		const byCryptoType = new Map((enriched.wallets || []).map(w => [w.cryptoType, w]));
		
		// Get USD/NGN conversion baseline for fiat NGN handling
		let usdToNgnRate = 1600;
		try {
			if (typeof exchangeRateService.getUSDToNGNRate === 'function') {
				usdToNgnRate = await exchangeRateService.getUSDToNGNRate();
			}
		} catch (_) {
			// keep fallback
		}
		
		// Map to frontend-compatible structure while injecting live balances
		const walletData = await Promise.all(existingWallets.map(async (wallet) => {
			// Handle both old and new schema fields
			const walletAddress = wallet.wallet_address || wallet.address || null;
			const currency = wallet.currency || wallet.crypto_type;
			const cryptoType = wallet.crypto_type || wallet.currency;
			
			// Get balance from multiple possible sources
			const unifiedBalance = (wallet.balance !== undefined && wallet.balance !== null)
				? (typeof wallet.balance === 'number' ? wallet.balance : parseFloat(wallet.balance))
				: undefined;
			const availableBalance = (wallet.available_balance !== undefined && wallet.available_balance !== null)
				? parseFloat(wallet.available_balance)
				: undefined;
			const totalBalance = (wallet.total_balance !== undefined && wallet.total_balance !== null)
				? parseFloat(wallet.total_balance)
				: undefined;
			const pendingBalance = (wallet.pending_balance !== undefined && wallet.pending_balance !== null)
				? parseFloat(wallet.pending_balance)
				: 0;
			
			// Prefer live service values where available
			const live = byCryptoType.get(cryptoType);
			const liveBalance = live?.cryptoBalance !== undefined ? Number(live.cryptoBalance) : undefined;
			let numericBalance = liveBalance ?? (availableBalance ?? unifiedBalance ?? totalBalance ?? 0);
			
			let balanceUSD = 0;
			let balanceNGN = 0;
			if (live) {
				balanceUSD = Number(live.usdValue || 0);
				balanceNGN = Number(live.ngnValue || 0);
			} else if (currency === 'NGN') {
				balanceNGN = numericBalance;
				balanceUSD = usdToNgnRate > 0 ? (numericBalance / usdToNgnRate) : 0;
			} else {
				// Best-effort conversion for any remaining items using mapping service
				try {
					const mapping = exchangeRateService.getCryptoIdMapping?.();
					const cryptoId = mapping ? mapping[currency] : undefined;
					if (cryptoId) {
						balanceUSD = await exchangeRateService.convertToUSD(cryptoId, numericBalance);
						balanceNGN = await exchangeRateService.convertToNGN(cryptoId, numericBalance);
					}
				} catch (_) {
					balanceUSD = 0;
					balanceNGN = 0;
				}
			}
			
			return {
				id: wallet.id,
				currency,
				cryptoType,
				walletType: wallet.wallet_type,
				availableBalance: numericBalance,
				pendingBalance,
				totalBalance: numericBalance,
				balance: numericBalance,
				walletAddress,
				address: walletAddress,
				balanceUSD,
				balanceNGN,
				status: wallet.status,
				isPrimary: wallet.is_primary,
				createdAt: wallet.created_at,
				updatedAt: wallet.updated_at
			};
		}));
		
		// Compute totals from mapped data (crypto + fiat)
		const totalValueUSD = walletData.reduce((sum, w) => sum + (Number(w.balanceUSD) || 0), 0);
		const totalValueNGN = walletData.reduce((sum, w) => sum + (Number(w.balanceNGN) || 0), 0);
		
		res.json({
			success: true,
			data: {
				wallets: walletData,
				totalValueUSD,
				totalValueNGN,
				userId: userId
			}
		});
		
	} catch (error) {
		logger.error('Error in /me wallet route:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get wallet information'
		});
	}
});

// Create default wallets for a user (idempotent)
router.post('/create-defaults', walletCreationLimiter, authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		logger.info(`Creating default wallets for user: ${userId}`);
		
		// First, check if user already has wallets
		const existingWallets = await knex('wallets').where('user_id', userId);
		if (existingWallets && existingWallets.length > 0) {
			logger.info(`User ${userId} already has ${existingWallets.length} wallets. Skipping creation.`);
			return res.json({
				success: true,
				message: 'Wallets already exist',
				wallets: [],
				existingCount: existingWallets.length
			});
		}
		
		// Default wallets to create (NGN first, then native currencies, then stable coins)
		const defaultWallets = [
			// Primary Currency
			{ currency: 'NGN', wallet_type: 'naira', available_balance: 0 },
			
			// Native Currencies
			{ currency: 'BTC', wallet_type: 'crypto', available_balance: 0, crypto_type: 'BTC' },
			{ currency: 'ETH', wallet_type: 'crypto', available_balance: 0, crypto_type: 'ETH' },
			{ currency: 'BNB', wallet_type: 'crypto', available_balance: 0, crypto_type: 'BNB' },
			{ currency: 'TRX', wallet_type: 'crypto', available_balance: 0, crypto_type: 'TRX' },
			{ currency: 'XLM', wallet_type: 'crypto', available_balance: 0, crypto_type: 'XLM' },
			{ currency: 'XRP', wallet_type: 'crypto', available_balance: 0, crypto_type: 'XRP' },
			{ currency: 'SOL', wallet_type: 'crypto', available_balance: 0, crypto_type: 'SOL' },
			
			// Top 4 Trendy Stable Coins (main tokens only)
			{ currency: 'USDT', wallet_type: 'crypto', available_balance: 0, crypto_type: 'USDT' },
			{ currency: 'USDC', wallet_type: 'crypto', available_balance: 0, crypto_type: 'USDC' },
			{ currency: 'DAI', wallet_type: 'crypto', available_balance: 0, crypto_type: 'DAI' },
			{ currency: 'BUSD', wallet_type: 'crypto', available_balance: 0, crypto_type: 'BUSD' }
		];
		
		const createdWallets = [];
		
		for (const walletConfig of defaultWallets) {
			// Check if wallet already exists
			const existingWallet = await knex('wallets')
				.where('user_id', userId)
				.where('currency', walletConfig.currency)
				.first();
			
			if (!existingWallet) {
				let walletAddress = null;
				let cryptoType = walletConfig.crypto_type || walletConfig.currency;
				
				// Generate wallet address for crypto wallets
				if (walletConfig.wallet_type === 'crypto') {
					try {
						logger.info(`Attempting to generate ${cryptoType} wallet for user ${userId}`);
						const walletData = await walletService.generateWallet(cryptoType, userId.toString());
						walletAddress = walletData.address;
						logger.info(`✅ Generated ${cryptoType} wallet address for user ${userId}: ${walletAddress}`);
					} catch (error) {
						logger.error(`❌ Failed to generate wallet address for ${cryptoType}:`, error);
						// Continue without address for now
					}
				}
				
				// Create new wallet with both old and new schema fields
				const [inserted] = await knex('wallets').insert({
					user_id: userId,
					wallet_type: walletConfig.wallet_type,
					currency: walletConfig.currency,
					crypto_type: cryptoType, // Add crypto_type field
					available_balance: walletConfig.available_balance,
					pending_balance: 0,
					total_balance: walletConfig.available_balance,
					balance: walletConfig.available_balance, // Add balance field
					wallet_address: walletAddress, // Old field
					address: walletAddress, // New field
					network: walletConfig.crypto_type ? walletService.getCryptoConfig(cryptoType)?.network : null,
					status: 'active',
					is_primary: createdWallets.length === 0, // First wallet is primary
					is_permanent: walletConfig.wallet_type === 'crypto', // Mark crypto wallets as permanent
					created_at: new Date(),
					updated_at: new Date()
				}).returning('*');
				
				// Use the returned row directly (PostgreSQL)
				const newWallet = inserted;
				createdWallets.push(newWallet);
				
				logger.info(`Created ${walletConfig.currency} wallet for user ${userId}`);
			} else if ((!existingWallet.wallet_address && !existingWallet.address) && walletConfig.wallet_type === 'crypto') {
				// Existing wallet but no address - generate one
				try {
					const cryptoType = walletConfig.crypto_type || walletConfig.currency;
					const walletData = await walletService.generateWallet(cryptoType, userId.toString());
					const walletAddress = walletData.address;
					
					// Update existing wallet with address and missing fields
					const [updated] = await knex('wallets')
						.where('id', existingWallet.id)
						.update({
							wallet_address: walletAddress, // Old field
							address: walletAddress, // New field
							crypto_type: cryptoType, // Add crypto_type if missing
							network: walletService.getCryptoConfig(cryptoType)?.network,
							is_permanent: true, // Mark as permanent
							updated_at: new Date()
						})
						.returning('*');

					createdWallets.push(updated);
					
					logger.info(`Updated ${walletConfig.currency} wallet with address for user ${userId}`);
				} catch (error) {
					logger.error(`Failed to generate wallet address for existing ${walletConfig.currency} wallet:`, error);
				}
			}
		}
		
		logger.info(`✅ Wallet creation complete. Created ${createdWallets.length} wallets:`, createdWallets.map(w => ({ currency: w.currency, address: w.wallet_address })));
		
		res.json({
			success: true,
			message: `Created ${createdWallets.length} default wallets`,
			data: {
				walletsCreated: createdWallets.length,
				wallets: createdWallets
			}
		});
		
	} catch (error) {
		logger.error('Error creating default wallets:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to create default wallets'
		});
	}
});

// Verify transaction delivery
router.post('/verify-transaction', authenticateToken, async (req, res) => {
	try {
		const { txHash, currency, expectedAmount, recipientAddress } = req.body;
		const userId = req.user.id;
		
		logger.info(`🔍 Verifying transaction: ${txHash} for user ${userId}`);
		
		if (!txHash || !currency || !expectedAmount || !recipientAddress) {
			return res.status(400).json({
				success: false,
				message: 'Transaction hash, currency, expected amount, and recipient address are required'
			});
		}
		
		// Verify transaction delivery on blockchain
		const verificationResult = await transactionService.verifyTransactionDelivery(
			txHash,
			currency,
			parseFloat(expectedAmount),
			recipientAddress
		);
		
		logger.info(`✅ Transaction verified: ${txHash}`);
		
		res.json({
			success: true,
			data: verificationResult
		});
		
	} catch (error) {
		logger.error('❌ Transaction verification failed:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to verify transaction'
		});
	}
});

// Get transaction status
router.get('/transaction/:transactionId', authenticateToken, async (req, res) => {
	try {
		const { transactionId } = req.params;
		const userId = req.user.id;
		
		logger.info(`📊 Getting transaction status: ${transactionId} for user ${userId}`);
		
		const transaction = await knex('crypto_transactions')
			.where({ transaction_id: transactionId, user_id: userId })
			.first();
		
		if (!transaction) {
			return res.status(404).json({
				success: false,
				message: 'Transaction not found'
			});
		}
		
		res.json({
			success: true,
			data: transaction
		});
		
	} catch (error) {
		logger.error('❌ Error getting transaction status:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get transaction status'
		});
	}
});

// Create a new wallet for a specific cryptocurrency
router.post('/create', authenticateToken, requireVerification, errorHandler.asyncHandler(async (req, res) => {
	try {
		// Sanitize and validate input
		const sanitizedBody = inputSanitizer.sanitizeWalletCreationRequest(req.body);
		const { cryptoType } = sanitizedBody;
		const userId = req.user.id;
		
		// Validate required fields
		errorHandler.validateRequiredFields(sanitizedBody, ['cryptoType']);
		
		logger.info(`Creating ${cryptoType} wallet for user: ${userId}`);
		
		// Check if user already has a wallet for this crypto
		const existingWallet = await knex('wallets')
			.where({ user_id: userId, crypto_type: cryptoType })
			.first();
		
		if (existingWallet) {
			throw errorHandler.createConflictError(`Wallet for ${cryptoType} already exists`);
		}
		
		// Generate new wallet using secure key management
		const walletData = await walletService.generateWallet(cryptoType, userId);
		
		// Save to database (NO PRIVATE KEY STORAGE)
		const [wallet] = await knex('wallets').insert({
			user_id: userId,
			crypto_type: cryptoType,
			address: walletData.address,
			encrypted_seed_phrase: JSON.stringify(walletData.encryptedSeedPhrase), // Only seed phrase
			network: walletData.network,
			balance: '0',
			wallet_type: 'crypto',
			currency: cryptoType,
			status: 'active',
			is_permanent: true,
			created_at: new Date(),
			updated_at: new Date()
		}).returning('*');
		
		res.json({
			success: true,
			data: {
				id: wallet.id,
				cryptoType: wallet.crypto_type,
				address: wallet.address,
				network: wallet.network,
				balance: wallet.balance,
				lastUpdated: wallet.updated_at
			}
		});
		
	} catch (error) {
		errorHandler.handleError(error, req, res);
	}
}));

// Get wallet balance with USD and NGN conversion
router.get('/balance/:cryptoType', authenticateToken, async (req, res) => {
	try {
		const { cryptoType } = req.params;
		const userId = req.user.id;
		
		const balanceData = await walletService.getWalletBalanceWithConversion(userId, cryptoType);
		
		res.json({
			success: true,
			data: {
				cryptoType,
				...balanceData
			}
		});
		
	} catch (error) {
		logger.error(`Error getting balance for ${req.params.cryptoType}:`, error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get wallet balance'
		});
	}
});

// Send cryptocurrency with robust delivery guarantee
router.post('/send', authenticateToken, requireVerification, errorHandler.asyncHandler(async (req, res) => {
	try {
		// Sanitize and validate input
		const sanitizedBody = inputSanitizer.sanitizeTransactionRequest(req.body);
		const { amount, currency, recipientAddress } = sanitizedBody;
		const userId = req.user.id;
		
		// Validate required fields
		errorHandler.validateRequiredFields(sanitizedBody, ['amount', 'currency', 'recipientAddress']);
		
		logger.info(`🚀 Send request: ${amount} ${currency} to ${recipientAddress} by user ${userId}`);
		
		// CRITICAL: Ensure wallet address is permanent before sending
		await walletService.preventAddressChanges(userId, currency);
		
		// Validate address
		if (!walletService.validateAddress(recipientAddress, currency)) {
			throw errorHandler.createValidationError('Invalid recipient address', 'recipientAddress');
		}
		
		// Get user's wallet
		const wallet = await knex('wallets')
			.where({ user_id: userId, crypto_type: currency })
			.first();
		
		if (!wallet) {
			throw errorHandler.createNotFoundError(`Wallet for ${currency} not found`);
		}
		
		// Get private key for signing
		// Prefer deriving from encrypted seed (new flow); fallback to encrypted_private_key (legacy)
		let privateKey;
		if (wallet.encrypted_seed_phrase) {
			privateKey = await walletService.keyManagement.getTemporaryPrivateKey(
				currency,
				userId,
				JSON.parse(wallet.encrypted_seed_phrase)
			);
		} else if (wallet.encrypted_private_key) {
			// Legacy wallets stored encrypted private key; decrypt via walletService utility
			try {
				privateKey = walletService.decryptPrivateKey(
					JSON.parse(wallet.encrypted_private_key),
					userId
				);
			} catch (e) {
				throw errorHandler.createValidationError('Failed to decrypt legacy private key');
			}
		} else {
			throw errorHandler.createValidationError('Wallet is missing key material. Please re-create wallet.');
		}
		
		// Execute robust transaction with delivery guarantee
		const transactionResult = await transactionService.sendCrypto(
			userId,
			currency,
			recipientAddress,
			parseFloat(amount),
			privateKey
		);
		
		// Update wallet balance after successful transaction
		const currentBalance = parseFloat(wallet.balance);
		const totalDeducted = parseFloat(amount) + transactionResult.fees.total;
		const newBalance = currentBalance - totalDeducted;
		
		await walletService.updateWalletBalance(userId, currency, newBalance);
		
		logger.info(`✅ Transaction completed: ${transactionResult.transactionId}`);
		
		res.json({
			success: true,
			data: {
				transactionId: transactionResult.transactionId,
				blockchainTxHash: transactionResult.blockchainTxHash,
				amount: parseFloat(amount),
				currency: currency,
				recipientAddress: recipientAddress,
				fees: transactionResult.fees,
				newBalance: newBalance,
				status: transactionResult.status,
				confirmationTime: transactionResult.confirmationTime
			}
		});
		
	} catch (error) {
		errorHandler.handleError(error, req, res);
	}
}));

// Swap cryptocurrency (legacy endpoint - redirects to new swap service)
router.post('/swap', authenticateToken, requireVerification, async (req, res) => {
	try {
		const { fromCurrency, toCurrency, amount } = req.body;
		const userId = req.user.id;
		
		if (!fromCurrency || !toCurrency || !amount) {
			return res.status(400).json({
				success: false,
				message: 'From currency, to currency, and amount are required'
			});
		}
		
		// Use the new swap service
		const SwapService = require('../services/swapService');
		const swapService = new SwapService();
		
		const result = await swapService.executeSwap(userId, fromCurrency, toCurrency, amount);
		
		res.json({
			success: true,
			data: result
		});
		
	} catch (error) {
		logger.error('Error swapping cryptocurrency:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to swap cryptocurrency'
		});
	}
});

// Get supported cryptocurrencies
router.get('/supported-cryptos', async (req, res) => {
	try {
		const supportedCryptos = walletService.getSupportedCryptos();
		
		res.json({
			success: true,
			data: supportedCryptos
		});
		
	} catch (error) {
		logger.error('Error getting supported cryptocurrencies:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to get supported cryptocurrencies'
		});
	}
});

// Get all supported assets (crypto + fiat)
router.get('/supported-assets', async (req, res) => {
	try {
		const cryptoAssets = walletService.getAllSupportedAssets();
		const fiatAssets = fiatService.getAllSupportedAssets();
		
		const allAssets = {
			crypto: cryptoAssets.crypto,
			fiat: fiatAssets.fiat,
			total: cryptoAssets.total + fiatAssets.total
		};
		
		res.json({
			success: true,
			data: allAssets
		});
		
	} catch (error) {
		logger.error('Error getting supported assets:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get supported assets'
		});
	}
});

// Process fiat deposit via payment gateway
router.post('/fiat/deposit', authenticateToken, requireVerification, async (req, res) => {
	try {
		const { currency, amount, paymentMethod, paymentReference } = req.body;
		const userId = req.user.id;
		
		logger.info(`Fiat deposit request: ${amount} ${currency} for user ${userId}`);
		
		if (!currency || !amount || !paymentMethod || !paymentReference) {
			return res.status(400).json({
				success: false,
				message: 'Currency, amount, payment method, and payment reference are required'
			});
		}
		
		const result = await fiatService.processFiatDeposit(
			userId,
			currency,
			parseFloat(amount),
			paymentMethod,
			paymentReference
		);
		
		res.json({
			success: true,
			data: result
		});
		
	} catch (error) {
		logger.error('❌ Fiat deposit failed:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to process fiat deposit'
		});
	}
});

// Buy crypto with fiat
router.post('/buy-crypto', authenticateToken, requireVerification, async (req, res) => {
	try {
		const { fromCurrency, toCurrency, amount } = req.body;
		const userId = req.user.id;
		
		logger.info(`Buy crypto request: ${amount} ${fromCurrency} to ${toCurrency} for user ${userId}`);
		
		if (!fromCurrency || !toCurrency || !amount) {
			return res.status(400).json({
				success: false,
				message: 'From currency, to currency, and amount are required'
			});
		}
		
		const result = await fiatService.buyCryptoWithFiat(
			userId,
			fromCurrency,
			toCurrency,
			parseFloat(amount)
		);
		
		res.json({
			success: true,
			data: result
		});
		
	} catch (error) {
		logger.error('❌ Buy crypto failed:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to buy crypto'
		});
	}
});

// Convert currency
router.post('/convert', authenticateToken, async (req, res) => {
	try {
		const { fromCurrency, toCurrency, amount } = req.body;
		
		if (!fromCurrency || !toCurrency || !amount) {
			return res.status(400).json({
				success: false,
				message: 'From currency, to currency, and amount are required'
			});
		}
		
		const result = await fiatService.convertCurrency(
			fromCurrency,
			toCurrency,
			parseFloat(amount)
		);
		
		res.json({
			success: true,
			data: result
		});
		
	} catch (error) {
		logger.error('❌ Currency conversion failed:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to convert currency'
		});
	}
});

// Get user's fiat wallets
router.get('/fiat', authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		logger.info(`Getting fiat wallets for user: ${userId}`);
		
		const fiatWallets = await fiatService.getUserFiatWallets(userId);
		
		res.json({
			success: true,
			data: fiatWallets
		});
		
	} catch (error) {
		logger.error('Error getting fiat wallets:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get fiat wallets'
		});
	}
});

// Get exchange rates
router.get('/exchange-rates', async (req, res) => {
	try {
		const { from, to } = req.query;
		
		if (from && to) {
			// Get specific exchange rate
			const rate = await fiatService.getExchangeRate(from, to);
			res.json({
				success: true,
				data: {
					from,
					to,
					rate,
					timestamp: new Date()
				}
			});
		} else {
			// Get all exchange rates
			const rates = await walletService.getLiveExchangeRates();
			res.json({
				success: true,
				data: rates
			});
		}
		
	} catch (error) {
		logger.error('❌ Failed to get exchange rates:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get exchange rates'
		});
	}
});

// Diagnostics: Compare stored vs on-chain balance for a currency (e.g., BNB)
router.get('/diagnostics/balance/:cryptoType', authenticateToken, async (req, res) => {
	try {
		const { cryptoType } = req.params;
		const userId = req.user.id;
		
		// Get wallet record
		const wallet = await knex('wallets')
			.where({ user_id: userId })
			.andWhere(builder => builder.where('crypto_type', cryptoType).orWhere('currency', cryptoType))
			.first();
		
		if (!wallet) {
			return res.status(404).json({ success: false, message: `Wallet not found for ${cryptoType}` });
		}
		
		const address = wallet.wallet_address || wallet.address || null;
		if (!address) {
			return res.json({
				success: true,
				data: {
					message: 'Wallet exists but has no address yet',
					cryptoType,
					storedBalance: wallet.balance ?? wallet.available_balance ?? wallet.total_balance ?? '0'
				}
			});
		}
		
		// Fetch live on-chain balance
		const live = await walletService.getWalletBalanceWithConversion(userId, cryptoType);
		
		return res.json({
			success: true,
			data: {
				cryptoType,
				address,
				storedBalance: wallet.balance ?? wallet.available_balance ?? wallet.total_balance ?? '0',
				liveCryptoBalance: live.cryptoBalance,
				usdValue: live.usdValue,
				ngnValue: live.ngnValue,
				lastUpdated: live.lastUpdated
			}
		});
	} catch (error) {
		logger.error('Diagnostics balance check failed:', error);
		res.status(500).json({ success: false, message: error.message || 'Diagnostics failed' });
	}
});

// Validate wallet permanence (ensure address never changes)
router.get('/validate-permanence/:cryptoType', authenticateToken, async (req, res) => {
	try {
		const { cryptoType } = req.params;
		const userId = req.user.id;
		
		const permanenceData = await walletService.validateWalletPermanence(userId, cryptoType);
		
		res.json({
			success: true,
			data: permanenceData
		});
		
	} catch (error) {
		logger.error(`Error validating wallet permanence for ${req.params.cryptoType}:`, error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to validate wallet permanence'
		});
	}
});

// Validate address
router.post('/validate-address', authenticateToken, async (req, res) => {
	try {
		const { address, cryptoType } = req.body;
		
		if (!address || !cryptoType) {
			return res.status(400).json({
				success: false,
				message: 'Address and cryptocurrency type are required'
			});
		}
		
		const isValid = walletService.validateAddress(address, cryptoType);
		
		res.json({
			success: true,
			data: {
				address: address,
				cryptoType: cryptoType,
				isValid: isValid
			}
		});
		
	} catch (error) {
		logger.error('Error validating address:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to validate address'
		});
	}
});

// CRITICAL: Get permanent wallet address (for Require.ng consistency)
router.get('/permanent-address/:cryptoType', authenticateToken, async (req, res) => {
	try {
		const { cryptoType } = req.params;
		const userId = req.user.id;
		
		logger.info(`Getting permanent wallet address for user ${userId}, ${cryptoType}`);
		// Ensure wallet exists; create if missing
		const existing = await knex('wallets').where({ user_id: userId, crypto_type: cryptoType }).first();
		if (!existing) {
			const walletData = await walletService.generateWallet(cryptoType, userId);
			await knex('wallets').insert({
				user_id: userId,
				crypto_type: cryptoType,
				address: walletData.address,
				encrypted_private_key: JSON.stringify(walletData.encryptedPrivateKey),
				network: walletData.network,
				balance: '0',
				wallet_type: 'crypto',
				currency: cryptoType,
				status: 'active',
				is_permanent: true,
				created_at: new Date(),
				updated_at: new Date()
			});
		}

		const permanentAddress = await walletService.getPermanentWalletAddress(userId, cryptoType);
		
		res.json({
			success: true,
			data: permanentAddress
		});
		
	} catch (error) {
		logger.error(`Error getting permanent wallet address for ${req.params.cryptoType}:`, error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to get permanent wallet address'
		});
	}
});

// Global-standard deposit instructions
router.get('/deposit-instructions/:cryptoType', authenticateToken, async (req, res) => {
	try {
		const { cryptoType } = req.params;
		const userId = req.user.id;

		// Determine symbol + network from cryptoType
		const parts = (cryptoType || '').split('-');
		const symbol = parts[0];
		const network = parts[1] || cryptoType; // e.g., ETH or USDT-ETH

		// Ensure address exists
		const addrRes = await walletService.getPermanentWalletAddress(userId, cryptoType).catch(async () => {
			const walletData = await walletService.generateWallet(cryptoType, userId);
			await knex('wallets').insert({
				user_id: userId,
				crypto_type: cryptoType,
				address: walletData.address,
				encrypted_private_key: JSON.stringify(walletData.encryptedPrivateKey),
				network: walletData.network,
				balance: '0',
				wallet_type: 'crypto',
				currency: cryptoType,
				status: 'active',
				is_permanent: true,
				created_at: new Date(),
				updated_at: new Date()
			});
			return walletService.getPermanentWalletAddress(userId, cryptoType);
		});

		const address = addrRes.address;
		const std = Standards.getDepositStandard(symbol, network);

		res.json({
			success: true,
			data: {
				address,
				symbol,
				network,
				standard: std || null,
				warnings: `Send only ${symbol} on ${network} to this address. Sending other assets or on other networks may result in permanent loss.`
			}
		});

	} catch (error) {
		logger.error('Error getting deposit instructions:', error);
		res.status(500).json({ success: false, message: error.message || 'Failed to get deposit instructions' });
	}
});

// CRITICAL: Validate all wallet addresses for permanence
router.get('/validate-permanence', authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		
		logger.info(`Validating all wallet addresses for user ${userId}`);
		
		const validationResults = await walletService.validateAllWalletAddresses(userId);
		
		res.json({
			success: true,
			data: validationResults
		});
		
	} catch (error) {
		logger.error('Error validating wallet permanence:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to validate wallet permanence'
		});
	}
});

// CRITICAL: Lock wallet addresses to prevent changes
router.post('/lock-addresses', authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		const { cryptoTypes } = req.body; // Array of crypto types to lock
		
		if (!cryptoTypes || !Array.isArray(cryptoTypes)) {
			return res.status(400).json({
				success: false,
				message: 'Crypto types array is required'
			});
		}
		
		logger.info(`Locking wallet addresses for user ${userId}: ${cryptoTypes.join(', ')}`);
		
		const lockResults = [];
		
		for (const cryptoType of cryptoTypes) {
			try {
				const lockResult = await walletService.preventAddressChanges(userId, cryptoType);
				lockResults.push({
					cryptoType,
					success: true,
					data: lockResult
				});
			} catch (error) {
				lockResults.push({
					cryptoType,
					success: false,
					error: error.message
				});
			}
		}
		
		res.json({
			success: true,
			data: {
				userId,
				lockResults,
				lockedAt: new Date()
			}
		});
		
	} catch (error) {
		logger.error('Error locking wallet addresses:', error);
		res.status(500).json({
			success: false,
			message: error.message || 'Failed to lock wallet addresses'
		});
	}
});

// Rebuild wallets: ensure defaults, ensure permanent addresses, refresh live balances
router.post('/rebuild', authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		logger.info(`Rebuilding wallets for user ${userId}`);
		
		// Ensure user has wallets; create defaults if none
		const existing = await knex('wallets').where('user_id', userId);
		if (!existing || existing.length === 0) {
			await walletService.createDefaultWallets(userId);
		}
		
		// Ensure permanent addresses for all crypto wallets
		const allWallets = await knex('wallets').where('user_id', userId);
		const results = [];
		for (const w of allWallets) {
			try {
				// For crypto wallets, ensure address permanence
				if ((w.wallet_type === 'crypto' || w.crypto_type) && (w.crypto_type || w.currency)) {
					const cryptoType = w.crypto_type || w.currency;
					await walletService.ensureWalletAddressPermanence(userId, cryptoType);
					// Refresh live on-chain balance and update stored value
					const live = await walletService.getWalletBalanceWithConversion(userId, cryptoType);
					await walletService.updateWalletBalance(userId, cryptoType, live.cryptoBalance || '0');
					results.push({ cryptoType, address: w.wallet_address || w.address, liveBalance: live.cryptoBalance });
				} else {
					// For fiat wallets, leave as is
					results.push({ currency: w.currency, balance: w.balance || w.available_balance || '0' });
				}
			} catch (e) {
				results.push({ cryptoType: w.crypto_type || w.currency, error: e.message });
			}
		}
		
		// Return refreshed snapshot
		const enriched = await walletService.getUserWalletsWithValues(userId);
		return res.json({ success: true, message: 'Wallets rebuilt successfully', data: { results, summary: enriched } });
	} catch (error) {
		logger.error('Error rebuilding wallets:', error);
		res.status(500).json({ success: false, message: error.message || 'Failed to rebuild wallets' });
	}
});

// Initialize wallets and enforce permanence (idempotent)
router.post('/init', authenticateToken, async (req, res) => {
	try {
		const userId = req.user.id;
		logger.info(`Initializing wallets for user ${userId}`);
		
		// Create defaults if missing
		const existing = await knex('wallets').where('user_id', userId);
		if (!existing || existing.length === 0) {
			// Create crypto wallets directly with mock addresses for now
			const defaultCryptos = [
				{ cryptoType: 'BTC', network: 'bitcoin' },
				{ cryptoType: 'ETH', network: 'ethereum' },
				{ cryptoType: 'TRX', network: 'tron' },
				{ cryptoType: 'BNB', network: 'bsc' },
				{ cryptoType: 'USDC-ETH', network: 'ethereum' },
				{ cryptoType: 'USDC-BSC', network: 'bsc' },
				{ cryptoType: 'USDC-TRON', network: 'tron' },
				{ cryptoType: 'USDC-BTC', network: 'bitcoin' }
			];
			
			for (const crypto of defaultCryptos) {
				try {
					// Generate a real address
					const walletData = await simpleWalletService.generateWallet(crypto.cryptoType);
					
					await knex('wallets').insert({
						user_id: userId,
						crypto_type: crypto.cryptoType,
						address: walletData.address,
						network: walletData.network,
						balance: '0',
						wallet_type: 'crypto',
						currency: crypto.cryptoType,
						status: 'active',
						is_permanent: true,
						created_at: new Date(),
						updated_at: new Date()
					});
					
					logger.info(`Created ${crypto.cryptoType} wallet with address: ${walletData.address}`);
				} catch (e) {
					logger.error(`Failed to create ${crypto.cryptoType} wallet:`, e);
					// Fallback to mock address
					const mockAddress = generateMockAddress(crypto.cryptoType, crypto.network);
					await knex('wallets').insert({
						user_id: userId,
						crypto_type: crypto.cryptoType,
						address: mockAddress,
						network: crypto.network,
						balance: '0',
						wallet_type: 'crypto',
						currency: crypto.cryptoType,
						status: 'active',
						is_permanent: true,
						created_at: new Date(),
						updated_at: new Date()
					});
				}
			}
		}
		
		// Ensure permanence and fetch balances
		const cryptoTypes = ['BTC','ETH','TRX','BNB','USDC-ETH','USDC-BSC','USDC-TRON','USDC-BTC'];
		for (const c of cryptoTypes) {
			try {
				await walletService.ensureWalletAddressPermanence(userId, c);
				const live = await walletService.getWalletBalanceWithConversion(userId, c);
				await walletService.updateWalletBalance(userId, c, live.cryptoBalance || '0');
			} catch (_) {}
		}
		
		const enriched = await walletService.getUserWalletsWithValues(userId);
		return res.json({ success: true, data: enriched });
	} catch (error) {
		logger.error('Error initializing wallets:', error);
		res.status(500).json({ success: false, message: error.message || 'Failed to initialize wallets' });
	}
});

// Helper function to generate mock addresses
function generateMockAddress(cryptoType, network) {
	const prefixes = {
		'BTC': 'bc1',
		'ETH': '0x',
		'USDC-ETH': '0x',
		'USDC-BSC': '0x',
		'USDC-TRON': 'T',
		'USDC-BTC': 'bc1',
		'TRX': 'T',
		'BNB': '0x'
	};
	
	const prefix = prefixes[cryptoType] || '0x';
	const randomPart = Math.random().toString(36).substring(2, 42);
	return prefix + randomPart;
}

module.exports = router;
