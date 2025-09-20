const express = require('express');
const router = express.Router();
const EnhancedKeyManagementService = require('../services/enhancedKeyManagementService');
const EnhancedBlockchainService = require('../services/enhancedBlockchainService');
const DEXIntegrationService = require('../services/dexIntegrationService');
const FiatOnRampService = require('../services/fiatOnRampService');
const SecureLoggingService = require('../services/secureLoggingService');
const { authenticateToken } = require('../middleware/auth');
const { errorHandler } = require('../middleware/errorHandler');
const { inputSanitizer } = require('../middleware/inputSanitizer');

// Initialize services
const keyManagement = new EnhancedKeyManagementService();
const blockchainService = new EnhancedBlockchainService();
const dexService = new DEXIntegrationService();
const fiatOnRampService = new FiatOnRampService();
const secureLogger = new SecureLoggingService();

/**
 * POST /api/wallets/create
 * Creates a new wallet with encrypted seed phrase
 */
router.post('/create', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { cryptoType } = req.body;
    const userId = req.user.id;
    
    // Validate input
    if (!cryptoType) {
      return res.status(400).json({
        success: false,
        message: 'Cryptocurrency type is required'
      });
    }

    // Check if wallet already exists
    const existingWallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType.toUpperCase() })
      .first();
    
    if (existingWallet) {
      return res.status(409).json({
        success: false,
        message: `Wallet for ${cryptoType} already exists`
      });
    }

    // Generate new wallet
    const walletData = await keyManagement.generateWallet(cryptoType, userId);
    
    // Save to database
    const [wallet] = await knex('wallets').insert({
      user_id: userId,
      crypto_type: walletData.cryptoType,
      address: walletData.address,
      encrypted_seed_phrase: walletData.encryptedSeedPhrase,
      network: walletData.network,
      derivation_path: walletData.derivationPath,
      public_key: walletData.publicKey,
      balance: '0',
      wallet_type: 'crypto',
      currency: walletData.cryptoType,
      status: 'active',
      is_permanent: true,
      created_at: new Date(),
      updated_at: new Date()
    }).returning('*');

    secureLogger.wallet('WALLET_CREATED', userId, {
      cryptoType: walletData.cryptoType,
      address: walletData.address.substring(0, 8) + '...'
    });

    res.status(201).json({
      success: true,
      message: `${cryptoType} wallet created successfully`,
      data: {
        id: wallet.id,
        cryptoType: wallet.crypto_type,
        address: wallet.address,
        network: wallet.network,
        balance: wallet.balance,
        createdAt: wallet.created_at
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * GET /api/wallets/balance/:cryptoType
 * Retrieves on-chain balance for specified cryptocurrency
 */
router.get('/balance/:cryptoType', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { cryptoType } = req.params;
    const userId = req.user.id;
    
    // Find user's wallet
    const wallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType.toUpperCase() })
      .first();
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: `${cryptoType} wallet not found`
      });
    }

    // Get real-time balance from blockchain
    const realBalance = await blockchainService.getBalance(wallet.address, cryptoType.toUpperCase());
    
    // Update database with latest balance
    await knex('wallets')
      .where({ id: wallet.id })
      .update({ 
        balance: realBalance.toString(),
        updated_at: new Date()
      });

    res.json({
      success: true,
      data: {
        cryptoType: wallet.crypto_type,
        address: wallet.address,
        balance: realBalance,
        network: wallet.network,
        lastUpdated: new Date().toISOString()
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * POST /api/transactions/send
 * Sends cryptocurrency from user's wallet to recipient
 */
router.post('/send', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { cryptoType, recipientAddress, amount } = req.body;
    const userId = req.user.id;
    
    // Validate input
    if (!cryptoType || !recipientAddress || !amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Cryptocurrency type, recipient address, and valid amount are required'
      });
    }

    // Find user's wallet
    const wallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType.toUpperCase() })
      .first();
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: `${cryptoType} wallet not found`
      });
    }

    // Check sufficient balance
    const currentBalance = await blockchainService.getBalance(wallet.address, cryptoType.toUpperCase());
    if (currentBalance < parseFloat(amount)) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Available: ${currentBalance} ${cryptoType}`,
        availableBalance: currentBalance,
        requestedAmount: parseFloat(amount)
      });
    }

    // Send transaction
    const transactionResult = await blockchainService.sendTransaction(
      userId,
      cryptoType.toUpperCase(),
      recipientAddress,
      parseFloat(amount),
      wallet.encrypted_seed_phrase,
      wallet.derivation_path
    );

    // Record transaction in database
    await knex('crypto_transactions').insert({
      user_id: userId,
      wallet_id: wallet.id,
      type: 'send',
      amount: amount,
      currency: cryptoType.toUpperCase(),
      recipient_address: recipientAddress,
      sender_address: wallet.address,
      transaction_hash: transactionResult.txHash,
      status: 'completed',
      created_at: new Date(),
      updated_at: new Date()
    });

    secureLogger.transaction('TRANSACTION_SENT', userId, {
      cryptoType: cryptoType.toUpperCase(),
      amount: parseFloat(amount),
      txHash: transactionResult.txHash
    });

    res.json({
      success: true,
      message: `Successfully sent ${amount} ${cryptoType}`,
      data: transactionResult
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * GET /api/transactions/history/:cryptoType
 * Fetches transaction history for user's wallet
 */
router.get('/history/:cryptoType', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { cryptoType } = req.params;
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;
    
    // Find user's wallet
    const wallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType.toUpperCase() })
      .first();
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: `${cryptoType} wallet not found`
      });
    }

    // Get transaction history
    const transactions = await knex('crypto_transactions')
      .where({ user_id: userId, currency: cryptoType.toUpperCase() })
      .orderBy('created_at', 'desc')
      .limit(limit);

    // Enhance with blockchain data
    const enhancedTransactions = await Promise.all(
      transactions.map(async (tx) => {
        const blockchainStatus = await blockchainService.getTransactionStatus(
          tx.transaction_hash,
          cryptoType.toUpperCase()
        );
        
        return {
          ...tx,
          blockchainStatus,
          confirmations: blockchainStatus.confirmations,
          explorerUrl: blockchainService.getExplorerUrl(
            wallet.network,
            tx.transaction_hash
          )
        };
      })
    );

    res.json({
      success: true,
      data: {
        cryptoType: cryptoType.toUpperCase(),
        walletAddress: wallet.address,
        transactions: enhancedTransactions,
        totalCount: transactions.length
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * POST /api/dex/swap
 * Facilitates crypto-to-crypto token swap via DEX
 */
router.post('/swap', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    const userId = req.user.id;
    
    // Validate input
    if (!fromCurrency || !toCurrency || !amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'From currency, to currency, and valid amount are required'
      });
    }

    if (fromCurrency.toUpperCase() === toCurrency.toUpperCase()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot swap to the same currency'
      });
    }

    // Find user's source wallet
    const fromWallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: fromCurrency.toUpperCase() })
      .first();
    
    if (!fromWallet) {
      return res.status(404).json({
        success: false,
        message: `${fromCurrency} wallet not found`
      });
    }

    // Check sufficient balance
    const currentBalance = await blockchainService.getBalance(fromWallet.address, fromCurrency.toUpperCase());
    if (currentBalance < parseFloat(amount)) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Available: ${currentBalance} ${fromCurrency}`,
        availableBalance: currentBalance,
        requestedAmount: parseFloat(amount)
      });
    }

    // Get swap quote from DEX
    const quote = await dexService.getSwapQuote(
      fromCurrency.toUpperCase(),
      toCurrency.toUpperCase(),
      parseFloat(amount),
      fromWallet.network
    );

    // Execute swap
    const swapResult = await dexService.executeSwap(
      userId,
      fromCurrency.toUpperCase(),
      toCurrency.toUpperCase(),
      parseFloat(amount),
      fromWallet.encrypted_seed_phrase,
      fromWallet.derivation_path,
      quote
    );

    // Find or create destination wallet
    let toWallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: toCurrency.toUpperCase() })
      .first();
    
    if (!toWallet) {
      // Create destination wallet
      const walletData = await keyManagement.generateWallet(toCurrency.toUpperCase(), userId);
      const [newWallet] = await knex('wallets').insert({
        user_id: userId,
        crypto_type: walletData.cryptoType,
        address: walletData.address,
        encrypted_seed_phrase: walletData.encryptedSeedPhrase,
        network: walletData.network,
        derivation_path: walletData.derivationPath,
        public_key: walletData.publicKey,
        balance: '0',
        wallet_type: 'crypto',
        currency: walletData.cryptoType,
        status: 'active',
        is_permanent: true,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');
      
      toWallet = newWallet;
    }

    // Record swap transaction
    await knex('crypto_transactions').insert({
      user_id: userId,
      wallet_id: fromWallet.id,
      type: 'swap',
      amount: amount,
      currency: fromCurrency.toUpperCase(),
      swap_to_currency: toCurrency.toUpperCase(),
      swap_rate: quote.exchangeRate,
      swap_fee: quote.fees.totalFee,
      swap_result: quote.outputAmount,
      transaction_hash: swapResult.txHash,
      status: 'completed',
      created_at: new Date(),
      updated_at: new Date()
    });

    secureLogger.transaction('DEX_SWAP_COMPLETED', userId, {
      fromCurrency: fromCurrency.toUpperCase(),
      toCurrency: toCurrency.toUpperCase(),
      amount: parseFloat(amount),
      outputAmount: quote.outputAmount,
      txHash: swapResult.txHash
    });

    res.json({
      success: true,
      message: `Successfully swapped ${amount} ${fromCurrency} to ${quote.outputAmount} ${toCurrency}`,
      data: {
        ...swapResult,
        quote: {
          inputAmount: amount,
          outputAmount: quote.outputAmount,
          exchangeRate: quote.exchangeRate,
          priceImpact: quote.priceImpact,
          fees: quote.fees
        }
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * POST /api/fiat/buy-crypto
 * Initiates crypto purchase using fiat currency
 */
router.post('/buy-crypto', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { cryptoType, fiatAmount, fiatCurrency, paymentMethod, userInfo } = req.body;
    const userId = req.user.id;
    
    // Validate input
    if (!cryptoType || !fiatAmount || !fiatCurrency || !paymentMethod || !userInfo) {
      return res.status(400).json({
        success: false,
        message: 'Cryptocurrency type, fiat amount, fiat currency, payment method, and user info are required'
      });
    }

    // Find or create crypto wallet
    let cryptoWallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType.toUpperCase() })
      .first();
    
    if (!cryptoWallet) {
      const walletData = await keyManagement.generateWallet(cryptoType.toUpperCase(), userId);
      const [newWallet] = await knex('wallets').insert({
        user_id: userId,
        crypto_type: walletData.cryptoType,
        address: walletData.address,
        encrypted_seed_phrase: walletData.encryptedSeedPhrase,
        network: walletData.network,
        derivation_path: walletData.derivationPath,
        public_key: walletData.publicKey,
        balance: '0',
        wallet_type: 'crypto',
        currency: walletData.cryptoType,
        status: 'active',
        is_permanent: true,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');
      
      cryptoWallet = newWallet;
    }

    // Add wallet address to user info
    const enhancedUserInfo = {
      ...userInfo,
      walletAddress: cryptoWallet.address
    };

    // Initiate fiat purchase
    const purchaseResult = await fiatOnRampService.initiatePurchase(
      userId,
      cryptoType.toUpperCase(),
      parseFloat(fiatAmount),
      fiatCurrency.toUpperCase(),
      paymentMethod,
      enhancedUserInfo
    );

    // Record purchase transaction
    await knex('crypto_transactions').insert({
      user_id: userId,
      wallet_id: cryptoWallet.id,
      type: 'deposit',
      amount: purchaseResult.estimatedCryptoAmount,
      currency: cryptoType.toUpperCase(),
      transaction_hash: purchaseResult.orderId,
      status: 'pending',
      notes: `Fiat purchase via ${purchaseResult.provider}`,
      created_at: new Date(),
      updated_at: new Date()
    });

    secureLogger.transaction('FIAT_PURCHASE_INITIATED', userId, {
      cryptoType: cryptoType.toUpperCase(),
      fiatAmount: parseFloat(fiatAmount),
      fiatCurrency: fiatCurrency.toUpperCase(),
      provider: purchaseResult.provider
    });

    res.json({
      success: true,
      message: `Purchase initiated successfully`,
      data: purchaseResult
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * GET /api/fiat/purchase-status/:orderId
 * Checks status of fiat purchase
 */
router.get('/purchase-status/:orderId', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;
    
    // Get transaction record
    const transaction = await knex('crypto_transactions')
      .where({ user_id: userId, transaction_hash: orderId })
      .first();
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Purchase order not found'
      });
    }

    // Check status with provider
    const statusResult = await fiatOnRampService.checkPurchaseStatus(
      orderId,
      transaction.notes?.split(' ').pop() || 'transak'
    );

    // Update transaction status if changed
    if (statusResult.status !== transaction.status) {
      await knex('crypto_transactions')
        .where({ id: transaction.id })
        .update({
          status: statusResult.status,
          updated_at: new Date()
        });
    }

    res.json({
      success: true,
      data: {
        orderId,
        status: statusResult.status,
        cryptoAmount: statusResult.cryptoAmount,
        fiatAmount: statusResult.fiatAmount,
        transactionHash: statusResult.transactionHash,
        completedAt: statusResult.completedAt
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * GET /api/wallets/gas-estimate/:cryptoType/:to/:amount
 * Estimates gas fees for transaction
 */
router.get('/gas-estimate/:cryptoType/:to/:amount', authenticateToken, errorHandler.asyncHandler(async (req, res) => {
  try {
    const { cryptoType, to, amount } = req.params;
    const userId = req.user.id;
    
    // Find user's wallet
    const wallet = await knex('wallets')
      .where({ user_id: userId, crypto_type: cryptoType.toUpperCase() })
      .first();
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: `${cryptoType} wallet not found`
      });
    }

    // Get gas estimate
    const gasEstimate = await blockchainService.estimateGasFees(
      cryptoType.toUpperCase(),
      wallet.address,
      to,
      parseFloat(amount)
    );

    res.json({
      success: true,
      data: {
        cryptoType: cryptoType.toUpperCase(),
        fromAddress: wallet.address,
        toAddress: to,
        amount: parseFloat(amount),
        gasEstimate: gasEstimate.estimatedGas,
        gasPrice: gasEstimate.gasPrice,
        estimatedFee: gasEstimate.estimatedFee,
        network: gasEstimate.network
      }
    });

  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
}));

/**
 * GET /api/wallets/supported-cryptos
 * Returns list of supported cryptocurrencies
 */
router.get('/supported-cryptos', authenticateToken, (req, res) => {
  try {
    const supportedCryptos = keyManagement.getSupportedCryptos();
    
    res.json({
      success: true,
      data: supportedCryptos
    });
  } catch (error) {
    errorHandler.handleError(error, req, res);
  }
});

module.exports = router;
