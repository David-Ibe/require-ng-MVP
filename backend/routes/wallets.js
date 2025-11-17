const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { authenticateToken, requireVerification } = require('../middleware/auth');
const kycMiddleware = require('../middleware/kycMiddleware');
const WalletService = require('../services/walletService');
const FiatService = require('../services/fiatService');
const TransactionService = require('../services/transactionService');
const ExchangeRateService = require('../services/exchange-rates');
const InputSanitizationService = require('../services/inputSanitizationService');
const ErrorHandlingService = require('../services/errorHandlingService');
const logger = require('../utils/logger');
const { supabaseAdmin } = require('../config/supabase');

const walletService = new WalletService();
const fiatService = new FiatService();
const transactionService = new TransactionService();
const exchangeRateService = ExchangeRateService;
const inputSanitizer = new InputSanitizationService();
const errorHandler = new ErrorHandlingService();
const Standards = require('../services/standards');
const SimpleWalletService = require('../services/simpleWalletService');
const simpleWalletService = new SimpleWalletService();
const { ensureWalletAndTransactionSchema } = require('../services/schemaMaintenance');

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
// Optional auth for development: if no token and ALLOW_PUBLIC_WALLETS_ME=true, use demo user id 1
const optionalAuth = async (req, res, next) => {
  try {
    const hasAuth = !!req.headers['authorization'];
    if (hasAuth) {
      return authenticateToken(req, res, next);
    }
    if ((process.env.ALLOW_PUBLIC_WALLETS_ME || 'false').toLowerCase() === 'true') {
      req.user = { id: 1 };
      return next();
    }
    return res.status(401).json({ success: false, error: 'Access token required' });
  } catch (e) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
};

router.get('/me', 
  optionalAuth,
  // Allow viewing wallet snapshot pre-KYC; enforce KYC on send/swap/fiat ops
  kycMiddleware.bypassKYC(),
  async (req, res) => {
	try {
		const userId = req.user.id;
		logger.info(`Wallet request for user: ${userId}`);
		
		// Ensure NGN wallet exists (idempotent auto-create)
		try {
			const ngnExisting = await db('wallets')
				.where({ user_id: userId })
				.andWhere(builder => builder.where('currency', 'NGN').orWhere('crypto_type', 'NGN'))
				.first();
			if (!ngnExisting) {
				await db('wallets').insert({
					user_id: userId,
					wallet_type: 'fiat',
					currency: 'NGN',
					crypto_type: 'NGN',
					available_balance: 0,
					pending_balance: 0,
					total_balance: 0,
					balance: '0',
					status: 'active',
					is_primary: false,
					is_permanent: true,
					created_at: new Date(),
					updated_at: new Date()
				});
				logger.info(`✅ Auto-created NGN wallet for user ${userId}`);
			}
		} catch (e) {
			logger.warn(`NGN auto-create skipped: ${e.message}`);
		}
		
		// Get existing wallets from database
		const existingWallets = await db('wallets').where('user_id', userId);
		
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
		const existingWallets = await db('wallets').where('user_id', userId);
		if (existingWallets && existingWallets.length > 0) {
			logger.info(`User ${userId} already has ${existingWallets.length} wallets. Skipping creation.`);
			return res.json({
				success: true,
				message: 'Wallets already exist',
				wallets: [],
				existingCount: existingWallets.length
			});
		}
		
		// Default wallets to create (only the 7 supported cryptocurrencies)
		const defaultWallets = [
			// Primary Currency
			{ currency: 'NGN', wallet_type: 'naira', available_balance: 0 },
			
			// Supported Cryptocurrencies
			{ currency: 'BTC', wallet_type: 'crypto', available_balance: 0, crypto_type: 'BTC' },
			{ currency: 'ETH', wallet_type: 'crypto', available_balance: 0, crypto_type: 'ETH' },
			{ currency: 'BNB', wallet_type: 'crypto', available_balance: 0, crypto_type: 'BNB' },
			{ currency: 'LTC', wallet_type: 'crypto', available_balance: 0, crypto_type: 'LTC' },
			{ currency: 'XRP', wallet_type: 'crypto', available_balance: 0, crypto_type: 'XRP' },
			{ currency: 'SOL', wallet_type: 'crypto', available_balance: 0, crypto_type: 'SOL' },
			{ currency: 'USDT', wallet_type: 'crypto', available_balance: 0, crypto_type: 'USDT' }
		];
		
		const createdWallets = [];
		
		for (const walletConfig of defaultWallets) {
			// Check if wallet already exists
			const existingWallet = await db('wallets')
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
				const [inserted] = await db('wallets').insert({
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
					const [updated] = await db('wallets')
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
		
		const transaction = await db('crypto_transactions')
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
		const { data: existingWallet } = await supabaseAdmin
			.from('wallets')
			.select('*')
			.eq('user_id', userId)
			.eq('crypto_type', cryptoType)
			.single();
		
		if (existingWallet) {
			throw errorHandler.createConflictError(`Wallet for ${cryptoType} already exists`);
		}
		
		// Generate new wallet using secure key management
		const walletData = await walletService.generateWallet(cryptoType, userId);
		
		// Save to database (NO PRIVATE KEY STORAGE)
		const { data: walletArray, error: insertError } = await supabaseAdmin
			.from('wallets')
			.insert({
				user_id: userId,
				wallet_type: 'crypto',
				currency: cryptoType,
				crypto_type: cryptoType,
				available_balance: 0,
				pending_balance: 0,
				total_balance: 0,
				balance: '0',
				wallet_address: walletData.address, // Old field
				address: walletData.address, // New field
				network: walletData.network,
				status: 'active',
				is_primary: false,
				is_permanent: true,
				created_at: new Date().toISOString(),
				updated_at: new Date().toISOString()
			})
			.select()
			.single();
		
		if (insertError) throw insertError;
		const wallet = walletArray;
		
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

// Send cryptocurrency - simplified version
router.post('/send', 
  authenticateToken, 
  errorHandler.asyncHandler(async (req, res) => {
    try {
        // Defensive: ensure required tables/columns exist to avoid 500s on first run
        await ensureWalletAndTransactionSchema();
        const { amount, currency, recipientAddress } = req.body;
        const userId = req.user.id;
        logger.info(`SEND ▶ user=${userId} currency=${currency} amount=${amount} recipient=${recipientAddress}`);
        logger.info(`📊 Request body:`, req.body);
		
		// Basic validation
		if (!amount || !currency || !recipientAddress) {
			return res.status(400).json({
				success: false,
				message: 'Amount, currency, and recipient address are required'
			});
		}
		
		if (parseFloat(amount) <= 0) {
			return res.status(400).json({
				success: false,
				message: 'Amount must be greater than 0'
			});
		}
		
		logger.info(`🚀 Send request: ${amount} ${currency} to ${recipientAddress} by user ${userId}`);
		
        // Get user's wallet - try multiple ways to find it
        let wallet = await db('wallets')
			.where({ user_id: userId, crypto_type: currency.toUpperCase() })
			.first();
		
		// If not found by crypto_type, try by currency
		if (!wallet) {
			wallet = await db('wallets')
				.where({ user_id: userId, currency: currency.toUpperCase() })
				.first();
		}
		
        logger.info(`🔍 Wallet lookup for ${currency.toUpperCase()}:`, wallet ? 'Found' : 'Not found');
		if (wallet) {
			logger.info(`💰 Wallet balance: ${wallet.balance} ${currency}`);
		}
		
		if (!wallet) {
			// Check what wallets the user actually has
			const userWallets = await db('wallets').where({ user_id: userId });
			logger.info(`📋 User's existing wallets:`, userWallets.map(w => ({ currency: w.currency, crypto_type: w.crypto_type, balance: w.balance })));
			
			return res.status(404).json({
				success: false,
				message: `Wallet for ${currency} not found. Available wallets: ${userWallets.map(w => w.crypto_type || w.currency).join(', ')}`
			});
		}
		
        // Auto-initialize key material/permanent address if missing
        try {
            if (!wallet.encrypted_seed_phrase && !wallet.encrypted_private_key) {
                logger.info('🔐 Ensuring permanent address and seed for', currency.toUpperCase());
                try {
                    await walletService.getPermanentWalletAddress(userId, currency.toUpperCase());
                } catch (e) {
                    logger.warn('⚠️ getPermanentWalletAddress failed, attempting generateWallet:', e.message);
                    try {
                        const wl = await walletService.generateWallet(currency.toUpperCase(), String(userId));
                        await db('wallets')
                          .where({ user_id: userId })
                          .andWhere(builder => builder.where('crypto_type', currency.toUpperCase()).orWhere('currency', currency.toUpperCase()))
                          .update({ address: wl.address, wallet_address: wl.address, updated_at: new Date() });
                    } catch (_) {}
                }
                // Re-fetch wallet row to get newly stored encrypted material
                wallet = await db('wallets')
                  .where({ user_id: userId })
                  .andWhere(builder => builder.where('crypto_type', currency.toUpperCase()).orWhere('currency', currency.toUpperCase()))
                  .first();
            }
        } catch (e) {
            logger.warn('Seed/perm-address auto-init step failed:', e.message);
        }

        // Check balance with gas fee consideration
        const currentBalance = parseFloat(wallet.balance || '0');
        const sendAmount = parseFloat(String(amount));
        
        // Estimate gas fees for the transaction (dynamic, conservative)
        let estimatedGasFee = 0;
        try {
            const upper = currency.toUpperCase();
            if (['ETH','BNB','USDT'].includes(upper)) {
              const provider = transactionService.getProviderForCurrency(upper === 'USDT' ? 'ETH' : upper);
              const feeData = await provider.getFeeData();
              // Use a conservative low default if provider doesn't return a price
              const gasPrice = feeData.gasPrice || require('ethers').parseUnits('3','gwei');
              const gasLimit = upper === 'USDT' ? 60000n : 21000n;
              const networkFeeWei = gasPrice * gasLimit;
              estimatedGasFee = Number(require('ethers').formatEther(networkFeeWei));
              // Apply a small safety multiplier
              estimatedGasFee = Number((estimatedGasFee * 1.2).toFixed(6));
            } else {
              estimatedGasFee = 0.0001; // nominal for non-EVM
            }
        } catch (_) {
            // Fallbacks if estimation fails
            estimatedGasFee = (currency.toUpperCase() === 'USDT') ? 0.003 : 0.0001;
        }
        
        const totalRequired = sendAmount + estimatedGasFee;
		
		logger.info(`💰 Balance check: Available=${currentBalance}, Requested=${sendAmount}, Gas=${estimatedGasFee}, Total=${totalRequired}`);
		
		if (currentBalance < totalRequired) {
			return res.status(400).json({
				success: false,
				message: `Insufficient balance. Available: ${currentBalance} ${currency}, Required: ${totalRequired} ${currency} (including ~${estimatedGasFee} ${currency} gas fee)`,
				availableBalance: currentBalance,
				requestedAmount: sendAmount,
				estimatedGasFee: estimatedGasFee,
				totalRequired: totalRequired
			});
		}
		
        // Send real blockchain transaction using TransactionService
		logger.info(`🚀 Sending real blockchain transaction: ${sendAmount} ${currency.toUpperCase()} to ${recipientAddress}`);
		
		try {
            // DEV/MVP: optional mock send to unblock flows without key material or on-chain funds
            const allowMock = ((process.env.ALLOW_MOCK_SEND || 'false').toLowerCase() === 'true') && (process.env.NODE_ENV !== 'production');
            if (allowMock && ['BNB','ETH','USDT','BTC','LTC','XRP','SOL'].includes(currency.toUpperCase())) {
                const mockTxHash = '0x' + Math.random().toString(16).slice(2).padEnd(64, '0');
                const newBalanceMock = currentBalance - sendAmount;
                try {
                    await db('crypto_transactions').insert({
                        user_id: userId,
                        wallet_id: wallet.id,
                        type: 'transfer',
                        amount: String(sendAmount),
                        currency: currency.toUpperCase(),
                        recipient_address: recipientAddress,
                        status: 'completed',
                        transaction_hash: mockTxHash,
                        created_at: new Date(),
                        updated_at: new Date()
                    });
                    await db('wallets').where({ id: wallet.id }).update({ balance: String(newBalanceMock), updated_at: new Date() });
                } catch (_) {}
                return res.json({
                    success: true,
                    data: {
                        transactionId: mockTxHash,
                        blockchainTxHash: mockTxHash,
                        amount: sendAmount,
                        currency: currency.toUpperCase(),
                        recipientAddress,
                        fees: { total: 0 },
                        status: 'completed',
                        confirmationTime: new Date(),
                        explorerUrl: null,
                        newBalance: newBalanceMock
                    }
                });
            }

            // Derive private key securely (do NOT store) if needed
            let privateKeyHex = wallet.private_key || null;
            if (!privateKeyHex && wallet.encrypted_seed_phrase) {
                try {
                    const EnhancedKeyManagementService = require('../services/enhancedKeyManagementService');
                    const kms = new EnhancedKeyManagementService();
                    // Use EVM derivation for ETH/BNB/USDT (BEP20/ ERC20 share EVM)
                    const derivationPath = "m/44'/60'/0'/0/0";
                    privateKeyHex = await kms.derivePrivateKey(
                        wallet.encrypted_seed_phrase,
                        userId,
                        currency.toUpperCase(),
                        derivationPath
                    );
                } catch (e) {
                    logger.error('Failed to derive private key from encrypted seed:', e);
                }
            }

            // Fallback: try encrypted_private_key column
            if (!privateKeyHex && wallet.encrypted_private_key) {
                try {
                    const raw = wallet.encrypted_private_key;
                    // Try JSON structure { privateKey: '0x...' } or array etc.
                    let candidate = null;
                    if (typeof raw === 'string') {
                        try {
                            const parsed = JSON.parse(raw);
                            if (parsed && typeof parsed.privateKey === 'string') candidate = parsed.privateKey;
                        } catch (_) {
                            candidate = raw;
                        }
                    }
                    if (candidate && typeof candidate === 'string') {
                        const hex = candidate.startsWith('0x') ? candidate.slice(2) : candidate;
                        if (/^[0-9a-fA-F]{64}$/.test(hex)) {
                            privateKeyHex = '0x' + hex;
                        }
                    }
                } catch (_) {}
            }

            if (!privateKeyHex) {
                return res.status(400).json({
                    success: false,
                    message: 'Wallet private material unavailable. Please regenerate wallet or contact support.'
                });
            }

            // Send transaction using TransactionService
			const transactionResult = await transactionService.sendCrypto(
				userId,
				currency.toUpperCase(),
				recipientAddress,
				sendAmount,
                privateKeyHex
			);

			logger.info(`✅ Real blockchain transaction sent: ${transactionResult.txHash}`);
			
			// Update wallet balance after successful transaction
			const newBalance = currentBalance - sendAmount;
			await db('wallets')
				.where({ id: wallet.id })
				.update({
					balance: newBalance.toString(),
					updated_at: new Date().toISOString()
				});
			
			logger.info(`💰 Updated wallet balance: ${newBalance} ${currency.toUpperCase()}`);
			
			res.json({
				success: true,
				data: {
					transactionId: transactionResult.txHash,
					blockchainTxHash: transactionResult.txHash,
					amount: sendAmount,
					currency: currency.toUpperCase(),
					recipientAddress: recipientAddress,
					fees: transactionResult.fees || { total: 0 },
					status: 'completed',
					confirmationTime: new Date().toISOString(),
					explorerUrl: transactionResult.explorerUrl,
					newBalance: newBalance
				}
			});

		} catch (blockchainError) {
			logger.error('❌ Blockchain transaction failed:', blockchainError);
			
			// If blockchain fails, still record the transaction as failed in DB
			await db('crypto_transactions').insert({
				user_id: userId,
				wallet_id: wallet.id,
				type: 'withdrawal',
				amount: String(amount),
				currency: currency.toUpperCase(),
				recipient_address: recipientAddress,
				status: 'failed',
				tx_hash: null,
				error_message: blockchainError.message,
				created_at: new Date(),
				updated_at: new Date()
			});

			return res.status(500).json({
				success: false,
				message: `Transaction failed: ${blockchainError.message}`,
				error: 'blockchain_error'
			});
		}
		
    } catch (error) {
        logger.error('Error in send endpoint:', {
            message: error.message,
            stack: error.stack
        });
        return res.status(500).json({
            success: false,
            message: error.message || 'Internal server error'
        });
    }
}));

// Swap cryptocurrency (legacy endpoint - redirects to new swap service)
router.post('/swap', 
  authenticateToken, 
  kycMiddleware.requireKYC('enhanced'),
  kycMiddleware.enforceTransactionLimits(),
  kycMiddleware.bypassKYC(),
  requireVerification, 
  async (req, res) => {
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

// Internal NGN deposit endpoint (idempotent via sourceTransactionId)
router.post('/ngn/deposit', authenticateToken, async (req, res) => {
    try {
        // Guard: internal use only in MVP; require header or env flag in production
        if (process.env.NODE_ENV === 'production') {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        const userId = req.user.id;
        const { amount, sourceTransactionId } = req.body;

        if (!amount || !sourceTransactionId) {
            return res.status(400).json({ success: false, message: 'amount and sourceTransactionId are required' });
        }

        // Ensure NGN wallet exists
        let ngnWallet = await db('wallets')
            .where({ user_id: userId })
            .andWhere(builder => builder.where('currency', 'NGN').orWhere('crypto_type', 'NGN'))
            .first();
        if (!ngnWallet) {
            const [created] = await db('wallets').insert({
                user_id: userId,
                wallet_type: 'fiat',
                currency: 'NGN',
                crypto_type: 'NGN',
                balance: '0',
                available_balance: 0,
                pending_balance: 0,
                total_balance: 0,
                status: 'active',
                created_at: new Date(),
                updated_at: new Date()
            }).returning('*');
            ngnWallet = created;
        }

        // Idempotency check: look up existing NGN ledger entry
        const existing = await db('ngn_transactions')
            .where({ user_id: userId, source_transaction_id: sourceTransactionId, type: 'deposit' })
            .first()
            .catch(() => null);
        if (existing) {
            return res.json({ success: true, data: { transactionId: existing.id, balance: ngnWallet.balance } });
        }

        // Update balance using decimal math in DB
        const newBalance = (parseFloat(ngnWallet.balance || '0') + parseFloat(amount)).toString();
        const [updated] = await db('wallets').where({ id: ngnWallet.id }).update({ balance: newBalance, updated_at: new Date() }).returning('*');

        // Write NGN ledger entry
        await db('ngn_transactions').insert({
            user_id: userId,
            wallet_id: ngnWallet.id,
            type: 'deposit',
            amount: amount.toString(),
            fee: '0',
            source_transaction_id: sourceTransactionId,
            created_at: new Date()
        }).catch(() => {});

        return res.json({ success: true, data: { transactionId: sourceTransactionId, balance: updated.balance } });
    } catch (error) {
        logger.error('NGN deposit failed:', error);
        return res.status(500).json({ success: false, message: error.message || 'Failed to deposit NGN' });
    }
});

// Record fiat transfer (cross-border) into NGN ledger so it appears in transactions
// router.post('/fiat/transfer', authenticateToken, async (req, res) => {
//     try {
//         const userId = req.user.id;
//         const { sendCurrency, receiveCurrency, amount, recipientAmount, transactionId, recipientName, fee } = req.body || {};
//
//         if (!sendCurrency || !receiveCurrency || !amount || !recipientAmount || !transactionId) {
//             return res.status(400).json({ success: false, message: 'Missing required fields' });
//         }
//
//         // Ensure NGN wallet exists for ledger balance view (no balance mutation here)
//         try {
//             let ngnWallet = await db('wallets')
//                 .where({ user_id: userId })
//                 .andWhere(builder => builder.where('currency', 'NGN').orWhere('crypto_type', 'NGN'))
//                 .first();
//             if (!ngnWallet) {
//                 const [created] = await db('wallets').insert({
//                     user_id: userId,
//                     wallet_type: 'fiat',
//                     currency: 'NGN',
//                     crypto_type: 'NGN',
//                     balance: '0',
//                     available_balance: 0,
//                     pending_balance: 0,
//                     total_balance: 0,
//                     status: 'active',
//                     created_at: new Date(),
//                     updated_at: new Date()
//                 }).returning('*');
//                 ngnWallet = created;
//             }
//         } catch (_) {}
//
//         // Insert NGN ledger entry (type: fiat_transfer)
//         try {
//             await db('ngn_transactions').insert({
//                 user_id: userId,
//                 type: 'fiat_transfer',
//                 amount: String(recipientAmount),
//                 fee: fee ? String(fee) : '0',
//                 source_transaction_id: String(transactionId),
//                 metadata: JSON.stringify({ sendCurrency, receiveCurrency, grossSendAmount: amount, recipientName }),
//                 created_at: new Date(),
//                 status: 'completed'
//             });
//         } catch (e) {
//             return res.status(500).json({ success: false, message: 'Failed to record fiat transfer', error: e.message });
//         }
//
//         return res.json({ success: true, data: { transactionId } });
//     } catch (error) {
//         logger.error('Record fiat transfer failed:', error);
//         return res.status(500).json({ success: false, message: error.message || 'Failed to record fiat transfer' });
//     }
// });

// NGN withdraw endpoint (validates balance, simple MVP flow)
router.post('/ngn/withdraw', authenticateToken, kycMiddleware.requireKYC('enhanced'), async (req, res) => {
    try {
        const userId = req.user.id;
        const { amount, bankDetails, otp } = req.body;
        if (!amount || !bankDetails) {
            return res.status(400).json({ success: false, message: 'amount and bankDetails are required' });
        }

        // TODO: validate OTP / 2FA (stub for MVP)
        const ngnWallet = await db('wallets')
            .where({ user_id: userId })
            .andWhere(builder => builder.where('currency', 'NGN').orWhere('crypto_type', 'NGN'))
            .first();
        if (!ngnWallet) return res.status(404).json({ success: false, message: 'NGN wallet not found' });

        const current = parseFloat(ngnWallet.balance || '0');
        const amt = parseFloat(amount);
        if (amt <= 0 || current < amt) {
            return res.status(400).json({ success: false, message: 'Insufficient balance or invalid amount' });
        }

        const newBalance = (current - amt).toString();
        const [updated] = await db('wallets').where({ id: ngnWallet.id }).update({ balance: newBalance, updated_at: new Date() }).returning('*');

        // Ledger entry
        await db('ngn_transactions').insert({
            user_id: userId,
            wallet_id: ngnWallet.id,
            type: 'withdrawal',
            amount: amount.toString(),
            fee: '0',
            bank_details: JSON.stringify(bankDetails),
            created_at: new Date(),
            status: 'pending'
        }).catch(() => {});

        // Respond immediately; actual bank transfer handled asynchronously (stub)
        return res.json({ success: true, data: { newBalance: updated.balance, status: 'pending' } });
    } catch (error) {
        logger.error('NGN withdraw failed:', error);
        return res.status(500).json({ success: false, message: error.message || 'Failed to withdraw NGN' });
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
		const wallet = await db('wallets')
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
		const existing = await db('wallets').where({ user_id: userId, crypto_type: cryptoType }).first();
		if (!existing) {
			const walletData = await walletService.generateWallet(cryptoType, userId);
			await db('wallets').insert({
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
			await db('wallets').insert({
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
		const existing = await db('wallets').where('user_id', userId);
		if (!existing || existing.length === 0) {
			await walletService.createDefaultWallets(userId);
		}
		
		// Ensure permanent addresses for all crypto wallets
		const allWallets = await db('wallets').where('user_id', userId);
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
		const existing = await db('wallets').where('user_id', userId);
		if (!existing || existing.length === 0) {
			// Create crypto wallets directly with mock addresses for now
			const defaultCryptos = [
				{ cryptoType: 'BTC', network: 'bitcoin' },
				{ cryptoType: 'ETH', network: 'ethereum' },
				{ cryptoType: 'BNB', network: 'bsc' },
				{ cryptoType: 'LTC', network: 'litecoin' },
				{ cryptoType: 'USDT', network: 'ethereum' },
				{ cryptoType: 'XRP', network: 'ripple' },
				{ cryptoType: 'SOL', network: 'solana' }
			];
			
			for (const crypto of defaultCryptos) {
				try {
					// Generate a real address
					const walletData = await simpleWalletService.generateWallet(crypto.cryptoType);
					
					await db('wallets').insert({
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
					await db('wallets').insert({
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
		const cryptoTypes = ['BTC','ETH','BNB','USDT','SOL','XRP','LTC'];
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
		'LTC': 'L',
		'TRX': 'T',
		'BNB': '0x'
	};
	
	const prefix = prefixes[cryptoType] || '0x';
	const randomPart = Math.random().toString(36).substring(2, 42);
	return prefix + randomPart;
}

module.exports = router;
