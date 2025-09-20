const express = require('express');
const dotenv = require('dotenv');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { execFile } = require('child_process');
dotenv.config({ path: './backend/.env' });
const cors = require('cors');
const axios = require('axios');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const { MultiBlockchainWallet, BLOCKCHAIN_NETWORKS, CURRENCY_NETWORKS } = require('./multi-blockchain-integration.cjs');

// Import exchange rate service for direct access
const exchangeRateService = require('./backend/services/exchange-rates.js');
// Optional Postgres repo layer (for phased migration)
const { UserRepo, WalletRepo, TransactionRepo, RevenueRepo } = (() => {
  try { return require('./backend/db/repos.js'); } catch (_) { return {}; }
})();

// Data source mode: json | dual | pg (we start with json or dual)
const DATA_SOURCE = process.env.DATA_SOURCE || 'json';
const dualWrite = DATA_SOURCE === 'dual';
const READ_SOURCE_TRANSACTIONS = process.env.READ_SOURCE_TRANSACTIONS || 'json';
const READ_SOURCE_WALLETS = process.env.READ_SOURCE_WALLETS || 'json';
const READ_SOURCE_USERS = process.env.READ_SOURCE_USERS || 'json';

// Helper to resolve Postgres user UUID from legacy JWT (numeric id) using email
async function getPgUserUuidByEmail(email) {
  try {
    if (UserRepo && typeof UserRepo.findByEmail === 'function') {
      const row = await UserRepo.findByEmail(email);
      return row?.id || null;
    }
    const { db } = require('./backend/db/pg');
    const row = await db('users').where({ email }).first();
    return row?.id || null;
  } catch (_) {
    return null;
  }
}

const app = express();
const PORT = 5000;

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secure-jwt-secret-key-here-minimum-32-characters-long';
const JWT_EXPIRES_IN = '24h';

// In-memory user storage (in production, use a real database)
let users = [];
let userIdCounter = 1;

// In-memory wallet storage with persistent file storage
let wallets = [];
let walletIdCounter = 1;

// In-memory transaction storage with persistent file storage
let transactions = [];
let transactionIdCounter = 1;

// Revenue tracking
let revenue = {
  totalFees: 0,
  transactionCount: 0,
  feesByType: {
    crypto_sell: 0,
    crypto_buy: 0,
    crypto_send: 0,
    crypto_swap: 0,
    fiat_withdrawal: 0
  },
  lastUpdated: new Date().toISOString()
};

// Platform profit accounting
let platformProfits = {
  totalProfitNGN: 0,
  totalProfitUSD: 0,
  profitWallet: {
    ngnBalance: 0,
    usdBalance: 0,
    lastUpdated: new Date().toISOString()
  },
  withdrawals: [],
  withdrawalIdCounter: 1,
  lastUpdated: new Date().toISOString()
};

// Fee configuration
const FEE_CONFIG = {
  crypto_sell: { percentage: 0.5, min: 0.01, max: 10 }, // 0.5% with min/max
  crypto_buy: { percentage: 0.3, min: 0.01, max: 5 },
  crypto_send: { percentage: 0.1, min: 0.001, max: 2 },
  crypto_swap: { percentage: 0.4, min: 0.01, max: 8 },
  fiat_withdrawal: { fixed: 50 }, // Fixed NGN fee
  gas_markup: 0.1 // 10% markup on gas fees
};

// Initialize multi-blockchain wallet manager
const blockchainWallet = new MultiBlockchainWallet();

// File paths for persistent storage
const USERS_FILE = 'users.json';
const WALLETS_FILE = 'wallets.json';
const TRANSACTIONS_FILE = 'transactions.json';
const REVENUE_FILE = 'revenue.json';
const PROFITS_FILE = 'platform-profits.json';

// Supported currencies and their configurations (crypto + fiat)
const SUPPORTED_CRYPTOCURRENCIES = {
  'NGN': { name: 'Nigerian Naira', network: 'fiat', decimals: 2, type: 'fiat' },
  'BTC': { name: 'Bitcoin', network: 'bitcoin', decimals: 8, type: 'crypto' },
  'ETH': { name: 'Ethereum', network: 'ethereum', decimals: 18, type: 'crypto' },
  'BNB': { name: 'BNB Smart Chain', network: 'bsc', decimals: 18, type: 'crypto' },
  'USDT': { name: 'Tether USD', network: 'ethereum', decimals: 6, type: 'crypto' },
  'USDC': { name: 'USD Coin', network: 'ethereum', decimals: 6, type: 'crypto' },
  'XRP': { name: 'XRP', network: 'xrpl', decimals: 6, type: 'crypto' },
  'DOGE': { name: 'Dogecoin', network: 'dogecoin', decimals: 8, type: 'crypto' },
  'ADA': { name: 'Cardano', network: 'cardano', decimals: 6, type: 'crypto' },
  'SOL': { name: 'Solana', network: 'solana', decimals: 9, type: 'crypto' },
  'MATIC': { name: 'Polygon', network: 'polygon', decimals: 18, type: 'crypto' },
  'AVAX': { name: 'Avalanche', network: 'avalanche', decimals: 18, type: 'crypto' },
  'DOT': { name: 'Polkadot', network: 'polkadot', decimals: 10, type: 'crypto' }
};

// Load users from file if exists

async function loadUsers() {
  try {
    const data = await fs.readFile(USERS_FILE, 'utf8');
    const userData = JSON.parse(data);
    users = userData.users || [];
    userIdCounter = userData.nextId || 1;
    console.log(`📂 Loaded ${users.length} users from storage`);
  } catch (error) {
    console.log('📂 No existing users file, starting fresh');
    users = [];
    userIdCounter = 1;
  }
}

async function saveUsers() {
  try {
    const userData = {
      users: users,
      nextId: userIdCounter
    };
    await fs.writeFile(USERS_FILE, JSON.stringify(userData, null, 2));
    console.log(`💾 Saved ${users.length} users to storage`);

    // Dual-write to Postgres (idempotent upsert by email)
    if (dualWrite && UserRepo && typeof UserRepo.upsert === 'function') {
      for (const u of users) {
        try {
          await UserRepo.upsert({
            email: u.email,
            phone_number: null,
            password_hash: u.password || '',
            first_name: u.firstName || 'User',
            last_name: u.lastName || 'User',
            country: 'NG',
            status: 'active',
            created_at: u.createdAt ? new Date(u.createdAt) : new Date(),
            updated_at: new Date()
          });
        } catch (e) {
          console.warn('⚠️ Dual-write user failed:', u.email, e.message);
        }
      }
    }
  } catch (error) {
    console.error('❌ Error saving users:', error.message);
  }
}

// Save wallets to file
async function saveWallets() {
  try {
    const walletData = {
      wallets: wallets,
      nextId: walletIdCounter
    };
    await fs.writeFile(WALLETS_FILE, JSON.stringify(walletData, null, 2));
    console.log(`🏦 Saved ${wallets.length} wallets to storage`);

    // Dual-write to Postgres (upsert by user, crypto_type, network, address)
    if (dualWrite && WalletRepo && typeof WalletRepo.upsert === 'function') {
      for (const w of wallets) {
        try {
          await WalletRepo.upsert({
            user_id: w.userId, // relies on legacyId mapping via import; acceptable for dual phase
            crypto_type: w.currency,
            network: w.network || 'ethereum',
            address: w.address,
            private_key: w.privateKey || '',
            balance: String(w.availableBalance ?? w.balance ?? 0),
            is_active: true,
            updated_at: new Date()
          });
        } catch (e) {
          console.warn('⚠️ Dual-write wallet failed:', w.currency, w.address, e.message);
        }
      }
    }
  } catch (error) {
    console.error('❌ Error saving wallets:', error.message);
  }
}

// Load wallets from file
async function loadWallets() {
  try {
    if (await fs.access(WALLETS_FILE).then(() => true).catch(() => false)) {
      const data = await fs.readFile(WALLETS_FILE, 'utf8');
      const walletData = JSON.parse(data);
      wallets = (walletData.wallets || []).map(w => ({
        ...w,
        availableBalance: (typeof w.availableBalance === 'number') ? w.availableBalance : (w.balance || 0)
      }));
      walletIdCounter = walletData.nextId || 1;
      console.log(`🏦 Loaded ${wallets.length} wallets from storage`);
    } else {
      console.log('🏦 No existing wallets file found, starting fresh');
    }
  } catch (error) {
    console.error('❌ Error loading wallets:', error.message);
    wallets = []; // Reset to empty array on error
  }
}

// Load transactions from persistent storage
async function loadTransactions() {
  try {
    const data = await fs.readFile(TRANSACTIONS_FILE, 'utf8');
    const parsed = JSON.parse(data);
    transactions = parsed.transactions || [];
    transactionIdCounter = parsed.nextId || 1;
    console.log(`📜 Loaded ${transactions.length} transactions from storage`);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('❌ Error loading transactions:', error);
    }
    transactions = [];
    transactionIdCounter = 1;
  }
}

// Load revenue from persistent storage
async function loadRevenue() {
  try {
    const data = await fs.readFile(REVENUE_FILE, 'utf8');
    const parsed = JSON.parse(data);
    revenue = parsed.revenue || revenue;
    console.log(`💰 Loaded revenue data: ₦${revenue.totalFees.toFixed(2)} total fees`);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('❌ Error loading revenue:', error);
    }
    // Keep default revenue object
  }
}

// Save transactions to persistent storage
async function saveTransactions() {
  try {
    const data = {
      transactions: transactions,
      nextId: transactionIdCounter
    };
    await fs.writeFile(TRANSACTIONS_FILE, JSON.stringify(data, null, 2));
    console.log(`📜 Saved ${transactions.length} transactions to storage`);
  } catch (error) {
    console.error('❌ Error saving transactions:', error);
  }
}

// Save revenue to persistent storage
async function saveRevenue() {
  try {
    revenue.lastUpdated = new Date().toISOString();
    const data = {
      revenue,
      lastSaved: new Date().toISOString()
    };
    await fs.writeFile(REVENUE_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('❌ Error saving revenue:', error);
  }
}

// Load platform profits from persistent storage
async function loadPlatformProfits() {
  try {
    const data = await fs.readFile(PROFITS_FILE, 'utf8');
    const parsed = JSON.parse(data);
    platformProfits = parsed.platformProfits || platformProfits;
    console.log(`🏦 Loaded platform profits: ₦${platformProfits.totalProfitNGN.toFixed(2)} total, ₦${platformProfits.profitWallet.ngnBalance.toFixed(2)} available`);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('❌ Error loading platform profits:', error);
    }
    // Keep default platform profits object
  }
}

// Save platform profits to persistent storage
async function savePlatformProfits() {
  try {
    platformProfits.lastUpdated = new Date().toISOString();
    const data = {
      platformProfits,
      lastSaved: new Date().toISOString()
    };
    await fs.writeFile(PROFITS_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('❌ Error saving platform profits:', error);
  }
}

// Platform profit withdrawal functions
function createProfitWithdrawal(amount, currency, destination, description) {
  const withdrawal = {
    id: platformProfits.withdrawalIdCounter++,
    amount: parseFloat(amount),
    currency: currency.toUpperCase(),
    destination,
    description,
    status: 'pending',
    createdAt: new Date().toISOString(),
    processedAt: null
  };
  
  platformProfits.withdrawals.push(withdrawal);
  platformProfits.lastUpdated = new Date().toISOString();
  
  console.log(`💸 Profit withdrawal created: ${currency} ${amount} to ${destination}`);
  return withdrawal;
}

function processProfitWithdrawal(withdrawalId) {
  const withdrawal = platformProfits.withdrawals.find(w => w.id === withdrawalId);
  if (!withdrawal) {
    throw new Error('Withdrawal not found');
  }
  
  if (withdrawal.status !== 'pending') {
    throw new Error('Withdrawal already processed');
  }
  
  // Check sufficient balance
  if (withdrawal.currency === 'NGN' && withdrawal.amount > platformProfits.profitWallet.ngnBalance) {
    throw new Error('Insufficient NGN balance in profit wallet');
  }
  
  if (withdrawal.currency === 'USD' && withdrawal.amount > platformProfits.profitWallet.usdBalance) {
    throw new Error('Insufficient USD balance in profit wallet');
  }
  
  // Process withdrawal
  if (withdrawal.currency === 'NGN') {
    platformProfits.profitWallet.ngnBalance -= withdrawal.amount;
  } else if (withdrawal.currency === 'USD') {
    platformProfits.profitWallet.usdBalance -= withdrawal.amount;
  }
  
  withdrawal.status = 'completed';
  withdrawal.processedAt = new Date().toISOString();
  platformProfits.lastUpdated = new Date().toISOString();
  
  console.log(`✅ Profit withdrawal processed: ${withdrawal.currency} ${withdrawal.amount} to ${withdrawal.destination}`);
  return withdrawal;
}

// Fee calculation functions
function calculateFee(transactionType, amount, currency = 'USD') {
  const config = FEE_CONFIG[transactionType];
  if (!config) return 0;

  let fee = 0;
  
  if (config.percentage) {
    // Percentage-based fee
    fee = amount * (config.percentage / 100);
    // Apply min/max limits
    if (config.min) fee = Math.max(fee, config.min);
    if (config.max) fee = Math.min(fee, config.max);
  } else if (config.fixed) {
    // Fixed fee
    fee = config.fixed;
  }

  return Math.round(fee * 100) / 100; // Round to 2 decimal places
}

function addRevenue(transactionType, feeAmount) {
  revenue.totalFees += feeAmount;
  revenue.transactionCount += 1;
  revenue.feesByType[transactionType] = (revenue.feesByType[transactionType] || 0) + feeAmount;
  revenue.lastUpdated = new Date().toISOString();
  
  // Add to platform profits
  platformProfits.totalProfitNGN += feeAmount;
  platformProfits.profitWallet.ngnBalance += feeAmount;
  platformProfits.profitWallet.usdBalance += feeAmount / 1600; // Convert to USD
  platformProfits.lastUpdated = new Date().toISOString();
  
  console.log(`💰 Revenue added: ${transactionType} fee ₦${feeAmount.toFixed(2)} (Total: ₦${revenue.totalFees.toFixed(2)})`);
  console.log(`🏦 Platform profit: ₦${platformProfits.totalProfitNGN.toFixed(2)} (₦${platformProfits.profitWallet.ngnBalance.toFixed(2)} available)`);

  // Dual-write revenue
  if (dualWrite && RevenueRepo && typeof RevenueRepo.addFee === 'function') {
    try { RevenueRepo.addFee({ type: transactionType, amount_ngn: feeAmount }); } catch (e) {}
  }
}

// Create a new transaction record
function createTransaction(userId, type, data) {
  const transaction = {
    id: transactionIdCounter++,
    userId: userId,
    type: type,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  transactions.push(transaction);
  saveTransactions().catch(err => console.error('Error saving transactions:', err));

  // Dual-write transaction to Postgres (normalize type)
  if (dualWrite && TransactionRepo && typeof TransactionRepo.insert === 'function') {
    const normalizeType = (raw) => {
      const v = (raw || '').toString().toLowerCase();
      if (['sell','buy','swap','send','receive'].includes(v)) return v;
      if (v.includes('crypto_sell')) return 'sell';
      if (v.includes('crypto_buy')) return 'buy';
      if (v.includes('crypto_swap')) return 'swap';
      if (v.includes('withdraw') || v.includes('send')) return 'send';
      if (v.includes('deposit') || v.includes('receive')) return 'receive';
      return 'sell';
    };
    try {
      TransactionRepo.insert({
        user_id: userId,
        wallet_id: null,
        type: normalizeType(type),
        from_currency: data.fromCurrency || data.currency || null,
        to_currency: data.toCurrency || (type.includes('sell') ? 'NGN' : null),
        amount: String(data.cryptoAmount || data.amount || 0),
        rate: String(data.exchangeRate || 0),
        fee: String(data.platformFee || 0),
        recipient_address: data.toAddress || null,
        sender_address: data.fromAddress || null,
        transaction_hash: data.txHash || null,
        status: data.status || 'completed',
        notes: data.description || null,
        created_at: new Date(),
        updated_at: new Date()
      }).catch(() => {});
    } catch (e) {
      console.warn('⚠️ Dual-write transaction failed:', e.message);
    }
  }
  
  return transaction;
}

// Get transactions for a user
function getUserTransactions(userId, limit = 50) {
  return transactions
    .filter(tx => tx.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit);
}

// Import crypto libraries for real address generation
const bitcoin = require('bitcoinjs-lib');
const ECPair = require('ecpair').ECPairFactory(require('tiny-secp256k1'));
const { ethers } = require('ethers');
const { Keypair, Connection, PublicKey } = require('@solana/web3.js');
const crypto = require('crypto');
const Web3 = require('web3');
const cron = require('node-cron');

// Wallet management functions - DETERMINISTIC ADDRESS GENERATION
function generateWalletAddress(currency, userId) {
  try {
    // Handle fiat currencies differently
    if (SUPPORTED_CRYPTOCURRENCIES[currency]?.type === 'fiat') {
      console.log(`🏦 Generating ${currency} fiat wallet for user ${userId}...`);
      
      // Generate a unique account number for fiat wallets
      const hash = crypto.createHash('sha256')
        .update(`${userId}-${currency}-${process.env.MASTER_ENCRYPTION_KEY || 'fallback-key'}`)
        .digest('hex');
      
      if (currency === 'NGN') {
        // Generate a Nigerian bank account-style number
        return `30${hash.substring(0, 8).toUpperCase()}`;
      }
      
      return `FIAT-${hash.substring(0, 10).toUpperCase()}`;
    }
    
    console.log(`🔑 Generating REAL ${currency} wallet for user ${userId}...`);
    
    // Use the blockchain wallet manager to generate real addresses with private keys
    const walletInfo = blockchainWallet.generateWallet(userId, currency.toUpperCase());
    
    return walletInfo.address;
    
  } catch (error) {
    console.error(`❌ Error generating REAL ${currency} address for user ${userId}:`, error);
    // Fallback with deterministic mock address
    const fallbackSeed = crypto.createHash('sha256')
      .update(`${userId}-${currency}-fallback`)
      .digest('hex');
    const prefix = currency === 'BTC' ? '1' : '0x';
    return currency === 'BTC' ? 
      `1${fallbackSeed.substring(0, 33)}` : 
      `0x${fallbackSeed.substring(0, 40)}`;
  }
}

function createWallet(userId, currency, balance = 0) {
  // Check if wallet already exists for this user and currency
  const existingWallet = wallets.find(w => w.userId === userId && w.currency === currency);
  if (existingWallet) {
    console.log(`🏦 Found existing ${currency} wallet for user ${userId}: ${existingWallet.address}`);
    return existingWallet;
  }

  // Create new wallet with deterministic address
  const wallet = {
    id: walletIdCounter++,
    userId: userId,
    currency: currency,
    name: SUPPORTED_CRYPTOCURRENCIES[currency]?.name || currency,
    network: SUPPORTED_CRYPTOCURRENCIES[currency]?.network || 'unknown',
    address: generateWalletAddress(currency, userId),
    balance: balance, // on-chain observed balance
    availableBalance: balance, // platform ledger balance used for UI/operations
    balanceUSD: 0, // Will be calculated based on exchange rates
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  wallets.push(wallet);
  console.log(`🏦 Created ${currency} wallet for user ${userId}: ${wallet.address}`);
  
  // Save wallets to persistent storage
  saveWallets().catch(err => console.error('Error saving wallets:', err));
  
  return wallet;
}

// ===== BLOCKCHAIN MONITORING SYSTEM =====

// Web3 providers for different networks (env-overridable, default MAINNET)
const providers = {
  ethereum: new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC || 'https://eth.llamarpc.com'),
  bsc: new ethers.JsonRpcProvider(process.env.BSC_RPC || 'https://bsc-dataseed.binance.org/'),
  polygon: new ethers.JsonRpcProvider(process.env.POLYGON_RPC || 'https://polygon-rpc.com/'),
  solana: new Connection(process.env.SOLANA_RPC || 'https://api.mainnet-beta.solana.com', 'confirmed')
};

// Function to get real balance from blockchain
async function getRealBalance(address, currency) {
  try {
    switch (currency.toUpperCase()) {
      case 'BTC':
        // Bitcoin balance via BlockCypher API (free tier)
        const btcResponse = await axios.get(`https://api.blockcypher.com/v1/btc/main/addrs/${address}/balance`);
        return btcResponse.data.balance / 100000000; // Convert satoshis to BTC
        
      case 'ETH':
        const ethBalance = await providers.ethereum.getBalance(address);
        return parseFloat(ethers.formatEther(ethBalance));
        
      case 'BNB':
        const bnbBalance = await providers.bsc.getBalance(address);
        return parseFloat(ethers.formatEther(bnbBalance));
        
      case 'MATIC':
        const maticBalance = await providers.polygon.getBalance(address);
        return parseFloat(ethers.formatEther(maticBalance));
        
      case 'SOL':
        const solBalance = await providers.solana.getBalance(new PublicKey(address));
        return solBalance / 1000000000; // Convert lamports to SOL
        
      case 'USDT':
      case 'USDC':
        // Use multi-blockchain integration for ERC-20 tokens
        return await blockchainWallet.getRealBalance(address, currency);
        
      default:
        return 0;
    }
  } catch (error) {
    console.error(`❌ Error fetching ${currency} balance for ${address}:`, error.message);
    return 0;
  }
}

// Function to sync wallet balances with blockchain
async function syncWalletBalances() {
  console.log('🔄 Syncing wallet balances with blockchain...');
  
  for (const wallet of wallets) {
    try {
      const realBalance = await getRealBalance(wallet.address, wallet.currency);
      
      // Only treat INCREASES as deposits; do not overwrite local decrements
      // Note: We no longer block increases during cooldown; on-chain deposits must always be reflected

      if (realBalance > (wallet.balance ?? 0)) {
        const oldBalance = wallet.balance ?? 0;
        wallet.balance = realBalance;
        // Also lift availableBalance (ledger) up to realBalance when an external deposit is detected
        if ((wallet.availableBalance ?? 0) < realBalance) {
          wallet.availableBalance = realBalance;
        }
        wallet.updatedAt = new Date().toISOString();
        
        console.log(`💰 Balance updated for ${wallet.currency} wallet ${wallet.address}:`);
        console.log(`   Old: ${oldBalance} ${wallet.currency}`);
        console.log(`   New: ${realBalance} ${wallet.currency}`);
        console.log(`   Deposit detected: +${realBalance - oldBalance} ${wallet.currency}`);

        // Persist JSON change
        try { await saveWallets(); } catch (_) {}

        // Persist to Postgres by address if present
        try {
          const { db } = require('./backend/db/pg');
          await db('wallets')
            .where({ address: wallet.address })
            .update({ balance: realBalance, updated_at: new Date() });
        } catch (_) { /* optional */ }
      }
    } catch (error) {
      console.error(`❌ Error syncing ${wallet.currency} wallet ${wallet.address}:`, error.message);
    }
  }
  
  console.log('✅ Wallet balance sync complete');
}

// Start blockchain monitoring
function startBlockchainMonitoring() {
  console.log('🚀 Starting blockchain monitoring...');
  
  // Sync balances every 30 seconds (more frequent for demo purposes)
  cron.schedule('*/30 * * * * *', async () => {
    await syncWalletBalances();
  });
  
  // Also sync on startup after 10 seconds
  setTimeout(async () => {
    await syncWalletBalances();
  }, 10000);
  
  console.log('✅ Blockchain monitoring started - checking balances every 30 seconds');
}

function getUserWallets(userId) {
  return wallets.filter(wallet => wallet.userId === userId);
}

function getWalletByUserAndCurrency(userId, currency) {
  return wallets.find(wallet => wallet.userId === userId && wallet.currency === currency);
}

function createDefaultWallets(userId) {
  const defaultCurrencies = ['NGN', 'BTC', 'ETH', 'BNB', 'USDT', 'USDC'];
  const createdWallets = [];
  
  for (const currency of defaultCurrencies) {
    const existingWallet = getWalletByUserAndCurrency(userId, currency);
    if (!existingWallet) {
      // All wallets start with 0 balance - real amounts only
      const wallet = createWallet(userId, currency, 0);
      createdWallets.push(wallet);
    }
  }
  
  return createdWallets;
}

function updateWalletBalance(userId, currency, newBalance) {
  const wallet = getWalletByUserAndCurrency(userId, currency);
  if (wallet) {
    wallet.balance = newBalance;
    wallet.updatedAt = new Date().toISOString();
    console.log(`💰 Updated ${currency} wallet balance for user ${userId}: ${newBalance}`);
    return wallet;
  }
  return null;
}

// Function to automatically create wallet when crypto is deposited
function handleCryptoDeposit(userId, currency, amount) {
  let wallet = getWalletByUserAndCurrency(userId, currency);
  
  if (!wallet) {
    // Auto-create wallet if it doesn't exist
    wallet = createWallet(userId, currency, amount);
    console.log(`🚀 Auto-created ${currency} wallet for deposit: ${amount}`);
  } else {
    // Update existing wallet balance
    wallet.balance += amount;
    wallet.updatedAt = new Date().toISOString();
    console.log(`💰 Added ${amount} ${currency} to existing wallet`);
  }
  
  return wallet;
}

// Load users on startup
loadUsers();

// Enable CORS for all routes with explicit configuration
app.use(cors({
  origin: ['http://localhost:8080', 'http://localhost:3000', 'http://127.0.0.1:8080', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Length', 'X-Foo', 'X-Bar'],
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

app.use(express.json());

// Security & rate limiting
app.use(helmet());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

// Disable HTTP caching for dynamic APIs to avoid 304 stale responses
app.set('etag', false);
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Basic request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} in ${ms}ms`);
  });
  next();
});

// JWT Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  console.log('🔍 DEBUG: Auth header:', authHeader);
  console.log('🔍 DEBUG: Extracted token:', token ? 'Present' : 'Missing');

  if (!token) {
    console.log('❌ No token provided');
    return res.status(401).json({ 
      success: false, 
      message: 'Access token required' 
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log('❌ JWT verification failed:', err.message);
      console.log('🔍 DEBUG: JWT_SECRET:', JWT_SECRET.substring(0, 10) + '...');
      return res.status(403).json({ 
        success: false, 
        message: 'Invalid or expired token',
        debug: err.message
      });
    }
    console.log('✅ JWT verified successfully for user:', user.email);
    req.user = user;
    next();
  });
}

// Helper function to generate JWT token
function generateToken(user) {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      firstName: user.firstName, 
      lastName: user.lastName 
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Helper function to find user by email
function findUserByEmail(email) {
  return users.find(user => user.email.toLowerCase() === email.toLowerCase());
}

// Helper function to find user by ID
function findUserById(id) {
  return users.find(user => user.id === id);
}

// Cache for rates to avoid hitting APIs too frequently
let ratesCache = null;
let lastFetch = null;
const CACHE_DURATION = 60000; // 1 minute cache

// Function to fetch real fiat exchange rates
async function fetchFiatRates() {
  try {
    console.log('🔄 Fetching live fiat rates from ExchangeRate-API...');
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD');
    const rates = response.data.rates;
    
    // Convert to our format with NGN rates
    const fiatRates = {};
    const usdToNgn = rates.NGN || 1600; // Fallback if NGN not available
    
    // Major fiat currencies
    const fiatCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY'];
    
    fiatCurrencies.forEach(currency => {
      if (currency === 'USD') {
        fiatRates[currency] = { ngn: Math.round(usdToNgn), timestamp: new Date().toISOString() };
      } else if (rates[currency]) {
        // Convert other currencies to NGN via USD
        const currencyToUsd = 1 / rates[currency];
        const currencyToNgn = currencyToUsd * usdToNgn;
        fiatRates[currency] = { ngn: Math.round(currencyToNgn), timestamp: new Date().toISOString() };
      }
    });
    
    console.log('✅ Live fiat rates fetched successfully');
    return fiatRates;
  } catch (error) {
    console.error('❌ Error fetching fiat rates:', error.message);
    return null;
  }
}

// Function to fetch real crypto rates
async function fetchCryptoRates() {
  try {
    console.log('🔄 Fetching live crypto rates from CoinGecko...');
    const cryptoIds = [
      'bitcoin', 'ethereum', 'tether', 'usd-coin', 'binancecoin', 'cardano', 'solana', 
      'polkadot', 'polygon', 'chainlink', 'litecoin'
    ];
    
    const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
      params: {
        ids: cryptoIds.join(','),
        vs_currencies: 'ngn',
        include_last_updated_at: true
      }
    });
    
    const data = response.data;
    const cryptoRates = {};
    
    // Map CoinGecko IDs to our currency codes
    const cryptoMapping = {
      'bitcoin': 'BTC',
      'ethereum': 'ETH',
      'tether': 'USDT',
      'usd-coin': 'USDC',
      'binancecoin': 'BNB',
      'cardano': 'ADA',
      'solana': 'SOL',
      'polkadot': 'DOT',
      'polygon': 'MATIC',
      'chainlink': 'LINK',
      'litecoin': 'LTC'
    };
    
    Object.entries(data).forEach(([coinId, priceData]) => {
      const symbol = cryptoMapping[coinId];
      if (symbol && priceData.ngn) {
        cryptoRates[symbol] = {
          ngn: Math.round(priceData.ngn),
          timestamp: new Date(priceData.last_updated_at * 1000).toISOString()
        };
      }
    });
    
    console.log('✅ Live crypto rates fetched successfully');
    return cryptoRates;
  } catch (error) {
    console.error('❌ Error fetching crypto rates:', error.message);
    return null;
  }
}

// Function to get combined live rates
async function getLiveRates() {
  const now = Date.now();
  
  // Return cached data if still fresh
  if (ratesCache && lastFetch && (now - lastFetch) < CACHE_DURATION) {
    console.log('📦 Returning cached rates');
    return ratesCache;
  }
  
  console.log('🚀 Fetching fresh live rates...');
  
  // Fetch both fiat and crypto rates in parallel
  const [fiatRates, cryptoRates] = await Promise.all([
    fetchFiatRates(),
    fetchCryptoRates()
  ]);
  
  // Combine the rates in the format expected by frontend
  const combinedRates = {
    success: true,
    data: {
      fiat: fiatRates || {},
      crypto: cryptoRates || {},
      live: {
        ...fiatRates,
        ...cryptoRates
      }
    },
    timestamp: new Date().toISOString(),
    source: 'live_apis'
  };
  
  // Update cache
  ratesCache = combinedRates;
  lastFetch = now;
  
  return combinedRates;
}

// Mock exchange rates data (fallback)
const mockFiatRates = {
  USD: { ngn: 1600, timestamp: new Date().toISOString() },
  EUR: { ngn: 1750, timestamp: new Date().toISOString() },
  GBP: { ngn: 2000, timestamp: new Date().toISOString() },
  JPY: { ngn: 11, timestamp: new Date().toISOString() },
  CAD: { ngn: 1200, timestamp: new Date().toISOString() },
  AUD: { ngn: 1100, timestamp: new Date().toISOString() },
  CHF: { ngn: 1800, timestamp: new Date().toISOString() },
  CNY: { ngn: 220, timestamp: new Date().toISOString() }
};

const mockCryptoRates = {
  BTC: { ngn: 65000000, timestamp: new Date().toISOString() },
  ETH: { ngn: 4200000, timestamp: new Date().toISOString() },
  BNB: { ngn: 800000, timestamp: new Date().toISOString() },
  ADA: { ngn: 600, timestamp: new Date().toISOString() },
  SOL: { ngn: 180000, timestamp: new Date().toISOString() },
  DOT: { ngn: 8000, timestamp: new Date().toISOString() },
  MATIC: { ngn: 1200, timestamp: new Date().toISOString() }
};

const mockRates = {
  success: true,
  data: {
    fiat: mockFiatRates,
    crypto: mockCryptoRates,
    live: {
      ...mockFiatRates,
      ...mockCryptoRates
    }
  },
  timestamp: new Date().toISOString()
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Require.ng Backend is running',
    timestamp: new Date().toISOString()
  });
});

// Exchange rates endpoint
app.get('/api/exchange-rates/live', async (req, res) => {
  console.log('🔄 Fetching live exchange rates...');
  
  try {
    // Try to get real live rates first
    const liveRates = await getLiveRates();
    
    if (liveRates && liveRates.data && liveRates.data.live && Object.keys(liveRates.data.live).length > 0) {
      console.log('✅ Live exchange rates sent from APIs');
      res.json(liveRates);
    } else {
      // Fallback to mock data if APIs fail
      console.log('⚠️ Using fallback mock data');
      const rates = { ...mockRates };
      rates.timestamp = new Date().toISOString();
      rates.source = 'fallback_mock';
      res.json(rates);
    }
  } catch (error) {
    console.error('❌ Error in exchange rates endpoint:', error.message);
    
    // Fallback to mock data on error
    const rates = { ...mockRates };
    rates.timestamp = new Date().toISOString();
    rates.source = 'error_fallback';
    res.json(rates);
  }
});

// Auth endpoints
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      });
    }

    // Check if user already exists
    if (findUserByEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create new user
    const newUser = {
      id: userIdCounter++,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    users.push(newUser);
    await saveUsers();

    // Generate JWT token
    const token = generateToken(newUser);

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = newUser;

    console.log(`👤 New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: userWithoutPassword,
      token: token
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user (JSON or Postgres based on flag), with shadow read compare
    let user = findUserByEmail(email);
    if (UserRepo && typeof UserRepo.findByEmail === 'function') {
      (async () => {
        try {
          const pgUser = await UserRepo.findByEmail(email);
          if (pgUser && user) {
            if (pgUser.email !== user.email) console.warn('⚠️ Shadow user diff: email mismatch');
          } else if (!!pgUser !== !!user) {
            console.warn('⚠️ Shadow user diff: presence mismatch');
          }
        } catch (e) {
          console.warn('⚠️ Shadow read failed (user):', e.message);
        }
      })();
      if (READ_SOURCE_USERS === 'pg') {
        const pgUser = await UserRepo.findByEmail(email);
        if (pgUser) {
          // Map pg row to JSON-like shape minimally for auth
          user = {
            id: pgUser.id,
            email: pgUser.email,
            firstName: pgUser.first_name || 'User',
            lastName: pgUser.last_name || 'User',
            password: pgUser.password_hash
          };
        } else {
          user = undefined;
        }
      }
    }
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = generateToken(user);

    // Update last login
    user.lastLogin = new Date().toISOString();
    await saveUsers();

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    console.log(`🔐 User logged in: ${email}`);

    res.json({
      success: true,
      message: 'Login successful',
      user: userWithoutPassword,
      token: token
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user profile (protected route)
app.get('/api/auth/profile', authenticateToken, (req, res) => {
  try {
    const user = findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('❌ Profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update user profile (protected route)
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { firstName, lastName } = req.body;
    
    const user = findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update user data
    if (firstName) user.firstName = firstName.trim();
    if (lastName) user.lastName = lastName.trim();
    user.updatedAt = new Date().toISOString();

    await saveUsers();

    // Return updated user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    console.log(`👤 Profile updated: ${user.email}`);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('❌ Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// ===== WALLET ENDPOINTS =====

// Manual deposit confirmation endpoint
app.post('/api/wallets/confirm-deposit', authenticateToken, (req, res) => {
  try {
    const { currency, amount, txHash } = req.body;
    const userId = req.user.id;

    console.log(`💰 Manual deposit confirmation: ${amount} ${currency} for user ${userId}`);
    console.log(`📝 Transaction hash: ${txHash || 'Not provided'}`);

    if (!currency || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Currency and valid amount are required' 
      });
    }

    // Find or create wallet
    let wallet = wallets.find(w => w.userId === userId && w.currency === currency.toUpperCase());
    
    if (!wallet) {
      wallet = createWallet(userId, currency.toUpperCase());
    }

    // Add the deposit amount
    const depositAmount = parseFloat(amount);
    wallet.balance += depositAmount;
    wallet.updatedAt = new Date().toISOString();

    console.log(`✅ Deposit confirmed: ${depositAmount} ${currency} added to wallet ${wallet.address}`);
    console.log(`💼 New balance: ${wallet.balance} ${currency}`);

    res.json({ 
      success: true, 
      message: `Deposit of ${depositAmount} ${currency} confirmed successfully`,
      wallet: wallet,
      transaction: {
        amount: depositAmount,
        currency: currency.toUpperCase(),
        txHash: txHash || null,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Error confirming deposit:', error);
    res.status(500).json({ success: false, error: 'Failed to confirm deposit' });
  }
});

// Get user's wallets
app.get('/api/wallets/me', authenticateToken, async (req, res) => {
  try {
    const jsonWallets = getUserWallets(req.user.id).map(w => ({
      id: w.id,
      userId: w.userId,
      currency: w.currency,
      name: w.name,
      network: w.network,
      address: w.address,
      onChainBalance: w.balance ?? 0,
      balance: (w.availableBalance ?? w.balance ?? 0),
      availableBalance: (w.availableBalance ?? w.balance ?? 0),
      createdAt: w.createdAt,
      updatedAt: w.updatedAt
    }));

    // Shadow read from Postgres in background
    if (WalletRepo && typeof WalletRepo.upsert === 'function') {
      (async () => {
        try {
          const pgUserId = await getPgUserUuidByEmail(req.user.email);
          if (!pgUserId) throw new Error('pg user id not found');
          const { db } = require('./backend/db/pg');
          const rows = await db('wallets').where({ user_id: pgUserId }).orderBy('created_at', 'desc');
          const diffs = [];
          if (rows.length !== jsonWallets.length) {
            diffs.push(`count mismatch pg=${rows.length} json=${jsonWallets.length}`);
          }
          const sample = Math.min(5, Math.min(rows.length, jsonWallets.length));
          for (let i = 0; i < sample; i++) {
            const a = rows[i];
            const b = jsonWallets[i];
            const acur = (a.crypto_type || '').toString().toUpperCase();
            const bcur = (b.currency || '').toString().toUpperCase();
            const aamt = String(a.balance || 0);
            const bamt = String(b.availableBalance || 0);
            if (acur !== bcur || aamt !== bamt) {
              diffs.push(`idx ${i} currency/balance mismatch pg(${acur},${aamt}) != json(${bcur},${bamt})`);
            }
          }
          if (diffs.length) console.warn('⚠️ Shadow read diff (wallets):', diffs.join(' | '));
          else console.log('✅ Shadow read clean (wallets)');
        } catch (e) {
          console.warn('⚠️ Shadow read failed (wallets):', e.message);
        }
      })();
    }

    if (READ_SOURCE_WALLETS === 'pg' && WalletRepo) {
      const pgUserId = await getPgUserUuidByEmail(req.user.email);
      if (!pgUserId) throw new Error('pg user id not found');
      const { db } = require('./backend/db/pg');
      const rows = await db('wallets').where({ user_id: pgUserId }).orderBy('created_at', 'desc');
      const mapped = rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        currency: r.crypto_type,
        name: r.crypto_type,
        network: r.network,
        address: r.address,
        onChainBalance: Number(r.balance || 0),
        balance: Number(r.balance || 0),
        availableBalance: Number(r.balance || 0),
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
      return res.json({ success: true, wallets: mapped });
    }

    // Always return fresh data (avoid conditional 304)
    res.status(200).json({ success: true, wallets: jsonWallets });
  } catch (error) {
    console.error('Get wallets error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user transactions
app.get('/api/transactions/me', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const jsonTransactions = getUserTransactions(req.user.id, limit);

    // Shadow read from Postgres in background if repos exist
    if (TransactionRepo && typeof TransactionRepo.insert === 'function') {
      (async () => {
        try {
          // fetch from pg using mapped UUID
          const pgUserId = await getPgUserUuidByEmail(req.user.email);
          if (!pgUserId) throw new Error('pg user id not found');
          const { db } = require('./backend/db/pg');
          const rows = await db('transactions').where({ user_id: pgUserId }).orderBy('created_at', 'desc').limit(limit);
          // compare counts and simple fields
          const diffs = [];
          if (rows.length !== jsonTransactions.length) {
            diffs.push(`count mismatch pg=${rows.length} json=${jsonTransactions.length}`);
          }
          // spot check first 5 by amount/type
          const sample = Math.min(5, Math.min(rows.length, jsonTransactions.length));
          for (let i = 0; i < sample; i++) {
            const a = rows[i];
            const b = jsonTransactions[i];
            const atype = (a.type || '').toString().toLowerCase();
            const btype = (b.type || '').toString().toLowerCase();
            const aamt = String(a.amount || a.cryptoAmount || 0);
            const bamt = String(b.amount || b.cryptoAmount || 0);
            if (atype !== btype || aamt !== bamt) {
              diffs.push(`idx ${i} type/amount mismatch pg(${atype},${aamt}) != json(${btype},${bamt})`);
            }
          }
          if (diffs.length) {
            console.warn('⚠️ Shadow read diff (transactions):', diffs.join(' | '));
          } else {
            console.log('✅ Shadow read clean (transactions)');
          }
        } catch (e) {
          console.warn('⚠️ Shadow read failed (transactions):', e.message);
        }
      })();
    }

    // Optionally flip reads to Postgres
    if (READ_SOURCE_TRANSACTIONS === 'pg' && TransactionRepo) {
      const pgUserId = await getPgUserUuidByEmail(req.user.email);
      if (!pgUserId) throw new Error('pg user id not found');
      const { db } = require('./backend/db/pg');
      const rows = await db('transactions').where({ user_id: pgUserId }).orderBy('created_at', 'desc').limit(limit);
      return res.status(200).json({ success: true, transactions: rows });
    }

    // Default: return JSON transactions
    res.status(200).json({ success: true, transactions: jsonTransactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ===== ADMIN ACCOUNTING ENDPOINTS =====
// NOTE: In production, restrict to admin users only
app.get('/api/admin/revenue', authenticateToken, (req, res) => {
  try {
    return res.json({
      success: true,
      revenue: {
        ...revenue,
        totalFeesNGN: revenue.totalFees,
        totalFeesUSD: Math.round((revenue.totalFees / 1600) * 100) / 100,
        averageFeePerTransaction: revenue.transactionCount > 0 
          ? Math.round((revenue.totalFees / revenue.transactionCount) * 100) / 100 
          : 0
      },
      profits: platformProfits
    });
  } catch (error) {
    console.error('❌ Error fetching revenue/profits:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch accounting data' });
  }
});

app.post('/api/admin/profits/withdraw', authenticateToken, async (req, res) => {
  try {
    const { amount, currency = 'NGN', destination, description } = req.body || {};
    if (!amount || amount <= 0 || !destination) {
      return res.status(400).json({ success: false, error: 'amount>0 and destination are required' });
    }

    const withdrawal = createProfitWithdrawal(amount, currency, destination, description || 'Owner withdrawal');
    const processed = processProfitWithdrawal(withdrawal.id);
    await savePlatformProfits();

    return res.json({ success: true, withdrawal: processed, profits: platformProfits });
  } catch (error) {
    console.error('❌ Profit withdrawal error:', error);
    return res.status(400).json({ success: false, error: error.message || 'Withdrawal failed' });
  }
});

// Get platform revenue (admin endpoint)
app.get('/api/admin/revenue', authenticateToken, (req, res) => {
  try {
    // In a real app, you'd check if user is admin
    res.json({
      success: true,
      revenue: {
        ...revenue,
        totalFeesNGN: revenue.totalFees,
        totalFeesUSD: revenue.totalFees / 1600, // Convert to USD
        averageFeePerTransaction: revenue.transactionCount > 0 ? revenue.totalFees / revenue.transactionCount : 0
      }
    });
  } catch (error) {
    console.error('❌ Error fetching revenue:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch revenue data' 
    });
  }
});

// Create default wallets for user
app.post('/api/wallets/create-defaults', authenticateToken, (req, res) => {
  try {
    const createdWallets = createDefaultWallets(req.user.id);
    res.json({
      success: true,
      message: `Created ${createdWallets.length} default wallets`,
      wallets: createdWallets
    });
  } catch (error) {
    console.error('Create default wallets error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a specific wallet
app.post('/api/wallets/create', authenticateToken, (req, res) => {
  try {
    const { currency } = req.body;
    
    if (!currency) {
      return res.status(400).json({ error: 'Currency is required' });
    }
    
    if (!SUPPORTED_CRYPTOCURRENCIES[currency]) {
      return res.status(400).json({ error: 'Unsupported currency' });
    }
    
    // Check if wallet already exists
    const existingWallet = getWalletByUserAndCurrency(req.user.id, currency);
    if (existingWallet) {
      return res.status(409).json({ error: 'Wallet already exists for this currency' });
    }
    
    const wallet = createWallet(req.user.id, currency);
    res.json({
      success: true,
      message: `${currency} wallet created successfully`,
      wallet: wallet
    });
  } catch (error) {
    console.error('Create wallet error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Simulate a crypto deposit (for testing auto-wallet creation)
app.post('/api/wallets/simulate-deposit', authenticateToken, (req, res) => {
  try {
    const { currency, amount } = req.body;
    
    if (!currency || !amount) {
      return res.status(400).json({ error: 'Currency and amount are required' });
    }
    
    if (!SUPPORTED_CRYPTOCURRENCIES[currency]) {
      return res.status(400).json({ error: 'Unsupported currency' });
    }
    
    const wallet = handleCryptoDeposit(req.user.id, currency, parseFloat(amount));
    res.json({
      success: true,
      message: `Deposited ${amount} ${currency} successfully`,
      wallet: wallet
    });
  } catch (error) {
    console.error('Simulate deposit error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// NGN Wallet Operations - Fiat deposit/withdrawal
app.post('/api/wallets/ngn/deposit', authenticateToken, (req, res) => {
  try {
    const { amount, paymentMethod, reference } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }
    
    // Find or create NGN wallet
    let wallet = getWalletByUserAndCurrency(req.user.id, 'NGN');
    if (!wallet) {
      wallet = createWallet(req.user.id, 'NGN');
    }
    
    // Add the deposit amount
    wallet.balance += parseFloat(amount);
    wallet.updatedAt = new Date().toISOString();
    
    // Save wallets to persistent storage
    saveWallets().catch(err => console.error('Error saving wallets:', err));
    
    console.log(`💰 NGN Deposit: ₦${amount} added to user ${req.user.id} wallet`);
    
    res.json({
      success: true,
      message: `Successfully deposited ₦${amount} to your NGN wallet`,
      wallet: wallet,
      transaction: {
        type: 'deposit',
        amount: parseFloat(amount),
        currency: 'NGN',
        paymentMethod: paymentMethod || 'bank_transfer',
        reference: reference || `DEP-${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'completed'
      }
    });
  } catch (error) {
    console.error('NGN deposit error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/wallets/ngn/withdraw', authenticateToken, (req, res) => {
  try {
    const { amount, bankAccount, accountNumber } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }
    
    // Find NGN wallet
    const wallet = getWalletByUserAndCurrency(req.user.id, 'NGN');
    if (!wallet) {
      return res.status(404).json({ error: 'NGN wallet not found' });
    }
    
    // Check sufficient balance
    if (wallet.balance < parseFloat(amount)) {
      return res.status(400).json({ 
        error: 'Insufficient balance',
        availableBalance: wallet.balance,
        requestedAmount: parseFloat(amount)
      });
    }
    
    // Deduct the withdrawal amount
    wallet.balance -= parseFloat(amount);
    wallet.updatedAt = new Date().toISOString();
    
    // Save wallets to persistent storage
    saveWallets().catch(err => console.error('Error saving wallets:', err));
    
    console.log(`🏦 NGN Withdrawal: ₦${amount} withdrawn from user ${req.user.id} wallet`);
    
    res.json({
      success: true,
      message: `Successfully withdrew ₦${amount} from your NGN wallet`,
      wallet: wallet,
      transaction: {
        type: 'withdrawal',
        amount: parseFloat(amount),
        currency: 'NGN',
        bankAccount: bankAccount || 'Default Account',
        accountNumber: accountNumber || 'XXXX-XXXX-XXXX',
        reference: `WTH-${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'processing'
      }
    });
  } catch (error) {
    console.error('NGN withdrawal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get wallet by currency
app.get('/api/wallets/:currency', authenticateToken, (req, res) => {
  try {
    const { currency } = req.params;
    const wallet = getWalletByUserAndCurrency(req.user.id, currency.toUpperCase());
    
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }
    
    res.json({
      success: true,
      wallet: wallet
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update wallet balance (admin/testing endpoint)
app.put('/api/wallets/:currency/balance', authenticateToken, (req, res) => {
  try {
    const { currency } = req.params;
    const { balance } = req.body;
    
    if (balance === undefined) {
      return res.status(400).json({ error: 'Balance is required' });
    }
    
    const wallet = updateWalletBalance(req.user.id, currency.toUpperCase(), parseFloat(balance));
    
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }
    
    res.json({
      success: true,
      message: 'Wallet balance updated successfully',
      wallet: wallet
    });
  } catch (error) {
    console.error('Update wallet balance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ===== SEND CRYPTO ENDPOINT =====
app.post('/api/wallets/send', authenticateToken, async (req, res) => {
  try {
    const { fromCurrency, toAddress, amount } = req.body;
    
    // Trim whitespace from recipient address
    const cleanToAddress = toAddress?.trim();
    const userId = req.user.id;

    if (!fromCurrency || !cleanToAddress || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Currency, recipient address, and valid amount are required' 
      });
    }

    // Find sender's wallet
    const senderWallet = getWalletByUserAndCurrency(userId, fromCurrency.toUpperCase());
    if (!senderWallet) {
      return res.status(404).json({ 
        success: false, 
        error: `${fromCurrency} wallet not found` 
      });
    }

    // Get both ledger and on-chain balances
    console.log(`🔍 Checking balances for ${fromCurrency} wallet: ${senderWallet.address}`);
    const realBalance = await blockchainWallet.getRealBalance(senderWallet.address, fromCurrency.toUpperCase());
    const ledgerBalance = senderWallet.availableBalance ?? 0;
    const totalAvailable = Math.max(realBalance, ledgerBalance);
    
    console.log(`💰 Ledger balance: ${ledgerBalance}, On-chain balance: ${realBalance}, Total available: ${totalAvailable}, Requested: ${amount}`);
    
    // Check sufficient balance (consider both ledger and on-chain)
    if (totalAvailable < parseFloat(amount)) {
      return res.status(400).json({ 
        success: false, 
        error: `Insufficient balance. Available: ${totalAvailable} ${fromCurrency}, Requested: ${amount} ${fromCurrency}`,
        availableBalance: totalAvailable,
        requestedAmount: parseFloat(amount)
      });
    }

    // If we need to settle from ledger to on-chain first
    console.log(`🔍 Auto-settlement check: ledgerBalance=${ledgerBalance}, realBalance=${realBalance}, ENABLE_AUTO_SETTLEMENT=${process.env.ENABLE_AUTO_SETTLEMENT}`);
    if (ledgerBalance > realBalance && process.env.ENABLE_AUTO_SETTLEMENT === 'true') {
      const hotWalletPrivateKey = process.env[`HOT_${fromCurrency.toUpperCase()}_PRIVATE_KEY`];
      console.log(`🔍 Hot wallet private key for ${fromCurrency}: ${hotWalletPrivateKey ? 'FOUND' : 'NOT FOUND'}`);
      if (hotWalletPrivateKey && ['ETH', 'BNB', 'MATIC'].includes(fromCurrency.toUpperCase())) {
        try {
          console.log(`🚀 Auto-settling ${ledgerBalance} ${fromCurrency} to on-chain wallet before send...`);
          // Create a temporary wallet object for the hot wallet
          const hotWallet = {
            address: process.env[`HOT_${fromCurrency.toUpperCase()}_ADDRESS`] || '0x0000000000000000000000000000000000000000',
            privateKey: hotWalletPrivateKey,
            currency: fromCurrency.toUpperCase()
          };
          
          const settlementResult = await blockchainWallet.sendTransaction(
            'platform_hot_wallet', // A dummy userId for the hot wallet
            fromCurrency.toUpperCase(),
            senderWallet.address, // User's on-chain address
            ledgerBalance,
            hotWallet // Pass the hot wallet object
          );
          if (settlementResult.success) {
            console.log(`✅ Auto-settlement successful for ${fromCurrency}. TxHash: ${settlementResult.txHash}`);
            // Update the on-chain balance
            senderWallet.balance = ledgerBalance;
            await saveWallets();
          } else {
            console.warn(`⚠️ Auto-settlement failed for ${fromCurrency}: ${settlementResult.error}`);
          }
        } catch (e) {
          console.error(`❌ Error during auto-settlement for ${fromCurrency}:`, e.message);
        }
      }
    }

    console.log(`🚀 Initiating REAL blockchain transaction: ${amount} ${fromCurrency} to ${cleanToAddress}`);

    // Send REAL blockchain transaction
    const transactionResult = await blockchainWallet.sendTransaction(
      userId, 
      fromCurrency.toUpperCase(), 
      cleanToAddress, 
      parseFloat(amount),
      senderWallet // Pass the wallet data directly
    );

    if (!transactionResult.success) {
      throw new Error('Blockchain transaction failed');
    }

    // Update local wallet balance after successful transaction
    // Deduct from both ledger and on-chain balances
    const newOnChainBalance = realBalance - parseFloat(amount);
    const newLedgerBalance = Math.max(0, ledgerBalance - parseFloat(amount));
    
    senderWallet.balance = newOnChainBalance;
    senderWallet.availableBalance = newLedgerBalance;
    senderWallet.updatedAt = new Date().toISOString();
    
    await saveWallets();

    console.log(`✅ REAL transaction completed! Hash: ${transactionResult.txHash}`);

    res.json({
      success: true,
      message: `Successfully sent ${amount} ${fromCurrency} on ${transactionResult.network} network`,
      transaction: {
        from: transactionResult.from,
        to: transactionResult.to,
        amount: transactionResult.amount,
        currency: transactionResult.currency,
        txHash: transactionResult.txHash,
        blockNumber: transactionResult.blockNumber,
        gasUsed: transactionResult.gasUsed,
        network: transactionResult.network,
        explorerUrl: transactionResult.explorerUrl,
        timestamp: new Date().toISOString(),
        status: 'confirmed'
      },
      wallet: senderWallet,
      realTransaction: true
    });

  } catch (error) {
    console.error('❌ Send crypto error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send cryptocurrency',
      details: error.message,
      realTransaction: true
    });
  }
});

// ===== TRANSACTION STATUS ENDPOINT =====
app.get('/api/transactions/status/:txHash/:currency', authenticateToken, async (req, res) => {
  try {
    const { txHash, currency } = req.params;
    
    console.log(`🔍 Checking transaction status: ${txHash} (${currency})`);
    
    const status = await blockchainWallet.getTransactionStatus(txHash, currency.toUpperCase());
    
    res.json({
      success: true,
      transaction: {
        hash: txHash,
        currency: currency.toUpperCase(),
        status: status.status,
        confirmations: status.confirmations,
        blockNumber: status.blockNumber,
        gasUsed: status.gasUsed
      }
    });
    
  } catch (error) {
    console.error('❌ Transaction status error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get transaction status',
      details: error.message
    });
  }
});

// ===== GAS FEE ESTIMATION ENDPOINT =====
app.get('/api/wallets/gas-estimate/:currency/:to/:amount', authenticateToken, async (req, res) => {
  try {
    const { currency, to, amount } = req.params;
    const userId = req.user.id;
    
    // Find sender's wallet
    const senderWallet = getWalletByUserAndCurrency(userId, currency.toUpperCase());
    if (!senderWallet) {
      return res.status(404).json({ 
        success: false, 
        error: `${currency} wallet not found` 
      });
    }
    
    console.log(`⛽ Estimating gas fees for ${amount} ${currency} transaction`);
    
    // Get gas estimation for all cryptocurrencies
    let gasEstimate = {
      currency: currency.toUpperCase(),
      network: CURRENCY_NETWORKS[currency.toUpperCase()],
      estimatedGas: '21000', // Standard transfer
      gasPrice: '5000000000', // 5 gwei
      estimatedFee: '0.000105',
      estimatedFeeUSD: 0.25
    };
    
    // Currency-specific gas fee adjustments
    switch (currency.toUpperCase()) {
      case 'BTC':
        gasEstimate.estimatedGas = 'N/A'; // Bitcoin uses different fee structure
        gasEstimate.gasPrice = 'N/A';
        gasEstimate.estimatedFee = '0.0001'; // BTC (typical fee)
        gasEstimate.estimatedFeeUSD = 4.50;
        gasEstimate.feeType = 'sat/vB';
        break;
      
      case 'ETH':
        gasEstimate.estimatedFee = '0.003'; // ETH
        gasEstimate.estimatedFeeUSD = 7.50;
        gasEstimate.gasPrice = '20000000000'; // 20 gwei
        break;
      
      case 'BNB':
        gasEstimate.estimatedFee = '0.0005'; // BNB
        gasEstimate.estimatedFeeUSD = 0.15;
        gasEstimate.gasPrice = '5000000000'; // 5 gwei
        break;
      
      case 'SOL':
        gasEstimate.estimatedGas = 'N/A'; // Solana uses different fee structure
        gasEstimate.gasPrice = 'N/A';
        gasEstimate.estimatedFee = '0.000005'; // SOL (typical fee)
        gasEstimate.estimatedFeeUSD = 0.0002;
        gasEstimate.feeType = 'lamports';
        break;
      
      case 'MATIC':
        gasEstimate.estimatedFee = '0.001'; // MATIC
        gasEstimate.estimatedFeeUSD = 0.0008;
        gasEstimate.gasPrice = '30000000000'; // 30 gwei
        break;
      
      case 'USDT':
      case 'USDC':
        gasEstimate.estimatedGas = '65000'; // ERC-20 transfer
        gasEstimate.estimatedFee = '0.013'; // ETH (for gas)
        gasEstimate.estimatedFeeUSD = 32.50;
        gasEstimate.gasPrice = '20000000000'; // 20 gwei
        break;
      
      case 'ADA':
        gasEstimate.estimatedGas = 'N/A';
        gasEstimate.gasPrice = 'N/A';
        gasEstimate.estimatedFee = '0.17'; // ADA (typical fee)
        gasEstimate.estimatedFeeUSD = 0.07;
        gasEstimate.feeType = 'ADA';
        break;
      
      case 'DOT':
        gasEstimate.estimatedGas = 'N/A';
        gasEstimate.gasPrice = 'N/A';
        gasEstimate.estimatedFee = '0.01'; // DOT (typical fee)
        gasEstimate.estimatedFeeUSD = 0.05;
        gasEstimate.feeType = 'DOT';
        break;
      
      case 'AVAX':
        gasEstimate.estimatedFee = '0.001'; // AVAX
        gasEstimate.estimatedFeeUSD = 0.025;
        gasEstimate.gasPrice = '25000000000'; // 25 gwei
        break;
    }
    
    res.json({
      success: true,
      gasEstimate: gasEstimate
    });
    
  } catch (error) {
    console.error('❌ Gas estimation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to estimate gas fees',
      details: error.message
    });
  }
});

// ===== BUY CRYPTO ENDPOINT =====
app.post('/api/crypto/buy', authenticateToken, async (req, res) => {
  try {
    const { currency, amount, paymentMethod } = req.body;
    const userId = req.user.id;
    // Resolve Postgres UUID for this user (needed when reads are from PG)
    const pgUserId = await getPgUserUuidByEmail(req.user.email).catch(() => null);

    if (!currency || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Currency and valid amount are required' 
      });
    }

    // Find or create crypto wallet
    let cryptoWallet = getWalletByUserAndCurrency(userId, currency.toUpperCase());
    if (!cryptoWallet) {
      cryptoWallet = createWallet(userId, currency.toUpperCase());
    }

    // Handle different payment methods
    if (paymentMethod === 'wallet') {
      // Ensure NGN wallet exists and has sufficient balance
      let ngnWallet = getWalletByUserAndCurrency(userId, 'NGN');
      if (!ngnWallet) {
        ngnWallet = createWallet(userId, 'NGN');
      }

      // Pricing (fallback for now)
      const fallbackRates = {
        'BTC': 95000,
        'ETH': 3500,
        'BNB': 600,
        'USDT': 1,
        'USDC': 1,
        'SOL': 200
      };
      const cryptoPriceUSD = fallbackRates[currency.toUpperCase()] || 600; // default BNB
      const usdToNgnRate = 1600;

      const purchaseAmount = parseFloat(amount); // crypto amount the user wants to buy
      const grossNgnCost = purchaseAmount * cryptoPriceUSD * usdToNgnRate;
      const feeAmount = calculateFee('crypto_buy', grossNgnCost, 'NGN');
      const totalNgnDebit = grossNgnCost + feeAmount;

      // Prefer Postgres balance if wallets are being read from PG
      let availableNgn = (ngnWallet.availableBalance ?? ngnWallet.balance) || 0;
      if (READ_SOURCE_WALLETS === 'pg' && pgUserId) {
        try {
          const { db } = require('./backend/db/pg');
          const row = await db('wallets').where({ user_id: pgUserId, crypto_type: 'NGN' }).first();
          if (row) {
            availableNgn = Number(row.available_balance ?? row.balance ?? availableNgn);
          }
        } catch (_) { /* fall back to JSON */ }
      }
      if (availableNgn < totalNgnDebit) {
        return res.status(400).json({
          success: false,
          error: `Insufficient NGN balance. Need ₦${Math.ceil(totalNgnDebit)}; Available ₦${availableNgn}`,
          required: Math.round(totalNgnDebit * 100) / 100,
          available: Math.round(availableNgn * 100) / 100
        });
      }

      // Apply ledger updates
      const oldNgn = availableNgn;
      ngnWallet.availableBalance = availableNgn - totalNgnDebit;
      ngnWallet.updatedAt = new Date().toISOString();

      const oldCrypto = (cryptoWallet.availableBalance ?? cryptoWallet.balance) || 0;
      cryptoWallet.availableBalance = oldCrypto + purchaseAmount;
      cryptoWallet.updatedAt = new Date().toISOString();

      // Record platform revenue from fee
      addRevenue('crypto_buy', feeAmount);

      await saveWallets();

      // Persist to Postgres if available to keep JSON/PG in sync
      if (pgUserId) {
        try {
          const { db } = require('./backend/db/pg');
          // Update balances in the "balance" column (ledger view)
          await db('wallets')
            .where({ user_id: pgUserId, crypto_type: 'NGN' })
            .update({ balance: ngnWallet.availableBalance, updated_at: new Date() });
          await db('wallets')
            .where({ user_id: pgUserId, crypto_type: currency.toUpperCase() })
            .update({ balance: cryptoWallet.availableBalance, updated_at: new Date() });

          // Insert transaction record into Postgres (if table exists)
          await db('transactions').insert({
            user_id: pgUserId,
            wallet_id: null,
            type: 'buy',
            from_currency: 'NGN',
            to_currency: currency.toUpperCase(),
            amount: String(purchaseAmount),
            rate: String(cryptoPriceUSD),
            fee: String(feeAmount),
            recipient_address: null,
            sender_address: null,
            transaction_hash: `BUY-${Date.now()}`,
            status: 'completed',
            notes: `Bought ${purchaseAmount} ${currency.toUpperCase()} for ₦${Math.round(totalNgnDebit)}`,
            created_at: new Date(),
            updated_at: new Date()
          });
        } catch (e) {
          console.warn('⚠️ PG update/insert (buy) failed:', e.message);
        }
      }
      await saveRevenue();
      await savePlatformProfits();

      // Optional: auto-settle native coins on-chain from a platform hot wallet
      // Requires env: ENABLE_AUTO_SETTLEMENT=true and HOT_*_PRIVATE_KEY set
      if (String(process.env.ENABLE_AUTO_SETTLEMENT).toLowerCase() === 'true') {
        const native = currency.toUpperCase();
        const isNative = ['ETH','BNB','MATIC'].includes(native);
        const toAddress = cryptoWallet.address;
        if (isNative && toAddress) {
          try {
            let pk = null, wallet = null;
            if (native === 'ETH') pk = process.env.HOT_ETH_PRIVATE_KEY || null;
            if (native === 'BNB') pk = process.env.HOT_BSC_PRIVATE_KEY || null;
            if (native === 'MATIC') pk = process.env.HOT_POLYGON_PRIVATE_KEY || null;
            if (pk && pk.length > 0) {
              const provider = native === 'ETH' ? providers.ethereum : native === 'BNB' ? providers.bsc : providers.polygon;
              wallet = new ethers.Wallet(pk, provider);
              const valueWei = ethers.parseEther(String(purchaseAmount));
              console.log(`🚚 Auto-settlement: sending ${purchaseAmount} ${native} to ${toAddress}...`);
              const tx = await wallet.sendTransaction({ to: toAddress, value: valueWei });
              console.log(`✅ Auto-settlement broadcast: ${tx.hash}`);
            } else {
              console.warn(`⚠️ Auto-settlement skipped: missing hot key for ${native}`);
            }
          } catch (e) {
            console.warn('⚠️ Auto-settlement failed:', e.message);
          }
        }
      }

      // Create transaction
      const transaction = createTransaction(userId, 'crypto_buy', {
        fromCurrency: 'NGN',
        toCurrency: currency.toUpperCase(),
        cryptoAmount: purchaseAmount,
        grossNgnCost: Math.round(grossNgnCost * 100) / 100,
        platformFee: feeAmount,
        totalNgnDebit: Math.round(totalNgnDebit * 100) / 100,
        exchangeRate: cryptoPriceUSD,
        usdToNgnRate: usdToNgnRate,
        paymentMethod: 'wallet',
        txHash: `BUY-${Date.now()}`,
        status: 'completed',
        description: `Bought ${purchaseAmount} ${currency.toUpperCase()} for ₦${Math.round(totalNgnDebit)} (incl. fee ₦${feeAmount.toFixed(2)})`
      });

      console.log(`🛒 Bought ${purchaseAmount} ${currency} for user ${userId} using NGN wallet`);

      return res.json({
        success: true,
        message: `Successfully purchased ${purchaseAmount} ${currency} using NGN wallet`,
        transaction,
        ngnWallet: { balance: ngnWallet.availableBalance },
        cryptoWallet: { currency: cryptoWallet.currency, balance: cryptoWallet.availableBalance },
        pricing: {
          cryptoPriceUSD,
          usdToNgnRate,
          grossNgnCost,
          feeAmount,
          totalNgnDebit
        }
      });
    } else {
      // For card/bank payments, simulate the purchase (in real app, integrate with payment processor)
      const purchaseAmount = parseFloat(amount);
      const oldCrypto = (cryptoWallet.availableBalance ?? cryptoWallet.balance) || 0;
      cryptoWallet.availableBalance = oldCrypto + purchaseAmount;
      cryptoWallet.updatedAt = new Date().toISOString();
      
      await saveWallets();

      const transaction = createTransaction(userId, 'crypto_buy', {
        fromCurrency: paymentMethod.toUpperCase(),
        toCurrency: currency.toUpperCase(),
        cryptoAmount: purchaseAmount,
        paymentMethod: paymentMethod,
        txHash: `BUY-${Date.now()}`,
        status: 'completed',
        description: `Bought ${purchaseAmount} ${currency.toUpperCase()} via ${paymentMethod}`
      });

      console.log(`🛒 Bought ${purchaseAmount} ${currency} for user ${userId} via ${paymentMethod}`);

      return res.json({
        success: true,
        message: `Successfully purchased ${purchaseAmount} ${currency} via ${paymentMethod}`,
        transaction,
        cryptoWallet: { currency: cryptoWallet.currency, balance: cryptoWallet.availableBalance }
      });
    }

  } catch (error) {
    console.error('❌ Buy crypto error:', error);
    res.status(500).json({ success: false, error: 'Failed to buy cryptocurrency' });
  }
});

// ===== SELL CRYPTO ENDPOINT =====
app.post('/api/crypto/sell', authenticateToken, async (req, res) => {
  try {
    const { currency, amount } = req.body;
    const userId = req.user.id;
    
    console.log(`🔄 Crypto sell request: ${amount} ${currency} for user ${userId}`);
    console.log(`🔍 Request body:`, req.body);

    if (!currency || !amount || amount <= 0) {
      console.log(`❌ Validation failed: currency=${currency}, amount=${amount}`);
      return res.status(400).json({ 
        success: false, 
        error: 'Currency and valid amount are required' 
      });
    }

    // Find seller's crypto wallet
    const cryptoWallet = getWalletByUserAndCurrency(userId, currency.toUpperCase());
    if (!cryptoWallet) {
      console.log(`❌ Wallet not found: ${currency} for user ${userId}`);
      return res.status(404).json({ 
        success: false, 
        error: `${currency} wallet not found` 
      });
    }

    const ledgerBalance = Number(cryptoWallet.availableBalance ?? cryptoWallet.balance ?? 0);
    const onChainBalance = Number(cryptoWallet.balance ?? 0);
    const effectiveAvailable = Math.max(ledgerBalance, onChainBalance);
    console.log(`✅ Found crypto wallet: ${currency}, balance: ${onChainBalance}, available: ${ledgerBalance}`);

    // Check sufficient balance using the greater of ledger vs on-chain (so external deposits are spendable)
    if (effectiveAvailable < parseFloat(amount)) {
      console.log(`❌ Insufficient balance: ${availableBalance} < ${amount}`);
      return res.status(400).json({ 
        success: false, 
        error: `Insufficient ${currency} balance. Available: ${effectiveAvailable}`,
        availableBalance: effectiveAvailable,
        requestedAmount: parseFloat(amount)
      });
    }

    // Use simple fallback rates for now
    const fallbackRates = {
      'BTC': 95000,
      'ETH': 3500, 
      'BNB': 600,
      'USDT': 1,
      'USDC': 1,
      'SOL': 200
    };
    
    const cryptoPriceUSD = fallbackRates[currency.toUpperCase()] || 600; // Default to BNB price
    const usdToNgnRate = 1600;
    
    console.log(`💱 Using rates: ${currency} = $${cryptoPriceUSD}, USD->NGN = ${usdToNgnRate}`);
    
    // Calculate NGN amount
    const sellAmount = parseFloat(amount);
    const grossNgnAmount = sellAmount * cryptoPriceUSD * usdToNgnRate;
    
    // Calculate platform fee (0.5% of NGN amount)
    const feeAmount = calculateFee('crypto_sell', grossNgnAmount, 'NGN');
    const ngnAmount = grossNgnAmount - feeAmount;
    
    console.log(`💰 Calculation: ${sellAmount} × ${cryptoPriceUSD} × ${usdToNgnRate} = ${grossNgnAmount}`);
    console.log(`💸 Platform fee: ₦${feeAmount.toFixed(2)} (0.5%)`);
    console.log(`💰 Net amount to user: ₦${ngnAmount.toFixed(2)}`);
    
    if (ngnAmount <= 0) {
      console.log(`❌ Invalid NGN amount: ${ngnAmount}`);
      return res.status(400).json({
        success: false,
        error: `Unable to calculate conversion for ${currency}`,
        debug: { cryptoPriceUSD, usdToNgnRate, ngnAmount }
      });
    }

    // Find or create NGN wallet
    let ngnWallet = getWalletByUserAndCurrency(userId, 'NGN');
    if (!ngnWallet) {
      ngnWallet = createWallet(userId, 'NGN', 0);
    }

    // Execute the conversion: Deduct crypto, Add NGN
    const oldCryptoBalance = effectiveAvailable;
    const oldNgnBalance = ngnWallet.availableBalance ?? ngnWallet.balance;
    
    // Deduct from available (ledger) balances only
    cryptoWallet.availableBalance = oldCryptoBalance - sellAmount;
    cryptoWallet.updatedAt = new Date().toISOString();
    
    ngnWallet.availableBalance = (ngnWallet.availableBalance ?? ngnWallet.balance) + ngnAmount;
    ngnWallet.updatedAt = new Date().toISOString();
    
    console.log(`💰 Available update: ${currency} ${oldCryptoBalance} → ${cryptoWallet.availableBalance} (-${sellAmount})`);
    console.log(`💰 Available update: NGN ${oldNgnBalance} → ${ngnWallet.availableBalance} (+${ngnAmount})`);
    
    // Prevent monitoring from overriding this deduction for 24 hours (until user deposits again)
    cryptoWallet.skipIncreaseUntil = Date.now() + 24 * 60 * 60 * 1000;
    
    // Add revenue from platform fee
    addRevenue('crypto_sell', feeAmount);
    await saveWallets();

    // Persist to Postgres if available
    try {
      const pgUserId = await getPgUserUuidByEmail(req.user.email).catch(() => null);
      if (pgUserId) {
        const { db } = require('./backend/db/pg');
        await db('wallets')
          .where({ user_id: pgUserId, crypto_type: currency.toUpperCase() })
          .update({ balance: cryptoWallet.availableBalance, updated_at: new Date() });
        await db('wallets')
          .where({ user_id: pgUserId, crypto_type: 'NGN' })
          .update({ balance: ngnWallet.availableBalance, updated_at: new Date() });
        await db('transactions').insert({
          user_id: pgUserId,
          wallet_id: null,
          type: 'sell',
          from_currency: currency.toUpperCase(),
          to_currency: 'NGN',
          amount: String(sellAmount),
          rate: String(cryptoPriceUSD),
          fee: String(feeAmount),
          recipient_address: null,
          sender_address: null,
          transaction_hash: `SELL-${Date.now()}`,
          status: 'completed',
          notes: `Sold ${sellAmount} ${currency.toUpperCase()} for NGN`,
          created_at: new Date(),
          updated_at: new Date()
        });
      }
    } catch (e) {
      console.warn('⚠️ PG update/insert (sell) failed:', e.message);
    }
    await saveRevenue();
    await savePlatformProfits();

    // Create transaction record
    const transaction = createTransaction(userId, 'crypto_sell', {
      fromCurrency: currency.toUpperCase(),
      toCurrency: 'NGN',
      cryptoAmount: sellAmount,
      grossNgnAmount: Math.round(grossNgnAmount * 100) / 100,
      ngnAmount: Math.round(ngnAmount * 100) / 100,
      platformFee: feeAmount,
      exchangeRate: cryptoPriceUSD,
      usdToNgnRate: usdToNgnRate,
      txHash: `SELL-${Date.now()}`,
      status: 'completed',
      description: `Sold ${sellAmount} ${currency.toUpperCase()} for ₦${ngnAmount.toFixed(2)} (Fee: ₦${feeAmount.toFixed(2)})`
    });

    console.log(`💱 Crypto-to-NGN conversion: ${sellAmount} ${currency} → ₦${ngnAmount.toFixed(2)} for user ${userId}`);

    res.json({
      success: true,
      message: `Successfully sold ${sellAmount} ${currency} for ₦${ngnAmount.toFixed(2)}`,
      transaction: {
        type: 'crypto_sell',
        fromCurrency: currency.toUpperCase(),
        toCurrency: 'NGN',
        cryptoAmount: sellAmount,
        grossNgnAmount: Math.round(grossNgnAmount * 100) / 100,
        ngnAmount: Math.round(ngnAmount * 100) / 100, // Net amount after fees
        platformFee: feeAmount,
        exchangeRate: cryptoPriceUSD,
        usdToNgnRate: usdToNgnRate,
        txHash: `SELL-${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'completed',
        fiatCurrency: 'NGN'
      },
      cryptoWallet: {
        currency: cryptoWallet.currency,
        balance: cryptoWallet.balance
      },
      ngnWallet: {
        currency: ngnWallet.currency,
        balance: ngnWallet.balance
      }
    });

  } catch (error) {
    console.error('❌ Sell crypto error:', error);
    res.status(500).json({ success: false, error: 'Failed to sell cryptocurrency' });
  }
});

// ===== SWAP CRYPTO ENDPOINT =====
app.post('/api/crypto/swap', authenticateToken, async (req, res) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    const userId = req.user.id;

    console.log(`🔄 Swap request: ${fromCurrency} → ${toCurrency}, amount: ${amount}, user: ${userId}`);
    console.log('📦 Request body:', req.body);

    if (!fromCurrency || !toCurrency || !amount || amount <= 0) {
      console.log('❌ Validation failed: missing or invalid parameters');
      return res.status(400).json({ 
        success: false, 
        error: 'From currency, to currency, and valid amount are required' 
      });
    }

    if (fromCurrency.toUpperCase() === toCurrency.toUpperCase()) {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot swap to the same currency' 
      });
    }

    // Find source wallet
    const fromWallet = getWalletByUserAndCurrency(userId, fromCurrency.toUpperCase());
    console.log(`🔍 Looking for ${fromCurrency} wallet for user ${userId}:`, fromWallet ? 'FOUND' : 'NOT FOUND');
    if (fromWallet) {
      console.log(`💰 ${fromCurrency} wallet balance:`, {
        balance: fromWallet.balance,
        availableBalance: fromWallet.availableBalance,
        address: fromWallet.address
      });
    }
    
    if (!fromWallet) {
      return res.status(404).json({ 
        success: false, 
        error: `${fromCurrency} wallet not found` 
      });
    }

    // Check sufficient balance (use availableBalance for ledger operations)
    const availableBalance = fromWallet.availableBalance ?? fromWallet.balance ?? 0;
    if (availableBalance < parseFloat(amount)) {
      return res.status(400).json({ 
        success: false, 
        error: `Insufficient balance. Available: ${availableBalance} ${fromCurrency}, Requested: ${amount} ${fromCurrency}`,
        availableBalance: availableBalance,
        requestedAmount: parseFloat(amount)
      });
    }

    // Find or create destination wallet
    let toWallet = getWalletByUserAndCurrency(userId, toCurrency.toUpperCase());
    if (!toWallet) {
      toWallet = createWallet(userId, toCurrency.toUpperCase());
    }

    // Simulate swap with 0.5% fee (simplified exchange rate)
    const swapAmount = parseFloat(amount);
    const fee = swapAmount * 0.005; // 0.5% fee
    const swapRate = 0.95; // Simplified swap rate
    const receiveAmount = (swapAmount - fee) * swapRate;

    // Update balances (use availableBalance for ledger operations)
    fromWallet.availableBalance = (fromWallet.availableBalance ?? fromWallet.balance ?? 0) - swapAmount;
    toWallet.availableBalance = (toWallet.availableBalance ?? toWallet.balance ?? 0) + receiveAmount;
    fromWallet.updatedAt = new Date().toISOString();
    toWallet.updatedAt = new Date().toISOString();
    
    await saveWallets();

    console.log(`🔄 Swapped ${amount} ${fromCurrency} to ${receiveAmount} ${toCurrency} for user ${userId}`);

    res.json({
      success: true,
      message: `Successfully swapped ${amount} ${fromCurrency} to ${receiveAmount.toFixed(6)} ${toCurrency}`,
      transaction: {
        type: 'swap',
        fromAmount: swapAmount,
        fromCurrency: fromCurrency.toUpperCase(),
        toAmount: receiveAmount,
        toCurrency: toCurrency.toUpperCase(),
        fee: fee,
        rate: swapRate,
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        timestamp: new Date().toISOString(),
        status: 'completed'
      },
      fromWallet: fromWallet,
      toWallet: toWallet
    });

  } catch (error) {
    console.error('❌ Swap crypto error:', error);
    res.status(500).json({ success: false, error: 'Failed to swap cryptocurrency' });
  }
});

// Catch all other API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not implemented yet`,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, async () => {
  console.log('🚀 Simple Backend Server Started');
  console.log(`📍 Server running on: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`💱 Exchange rates: http://localhost:${PORT}/api/exchange-rates/live`);
  console.log(`🔐 Auth endpoints: /api/auth/login, /api/auth/register`);
  console.log('✅ Ready to serve requests!');
  
  // Load persistent data
  await loadWallets();
  await loadTransactions();
  await loadRevenue();
  await loadPlatformProfits();
  
  // Start blockchain monitoring
  startBlockchainMonitoring();
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});
