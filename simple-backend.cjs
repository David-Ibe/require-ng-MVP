const express = require('express');
const cors = require('cors');
const axios = require('axios');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const { MultiBlockchainWallet, BLOCKCHAIN_NETWORKS, CURRENCY_NETWORKS } = require('./multi-blockchain-integration.cjs');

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

// Initialize multi-blockchain wallet manager
const blockchainWallet = new MultiBlockchainWallet();

// File paths for persistent storage
const USERS_FILE = 'users.json';
const WALLETS_FILE = 'wallets.json';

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
      wallets = walletData.wallets || [];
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
    balance: balance,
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

// Web3 providers for different networks
const providers = {
  ethereum: new ethers.JsonRpcProvider('https://eth.llamarpc.com'), // Free Ethereum RPC
  bsc: new ethers.JsonRpcProvider('https://bsc-dataseed1.binance.org/'), // BSC RPC
  polygon: new ethers.JsonRpcProvider('https://polygon-rpc.com/'), // Polygon RPC
  solana: new Connection('https://api.mainnet-beta.solana.com', 'confirmed') // Solana RPC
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
        // For ERC-20 tokens, we'd need contract addresses and ABI
        // For now, return 0 (would need token contract integration)
        return 0;
        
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
      
      if (realBalance > 0 && realBalance !== wallet.balance) {
        const oldBalance = wallet.balance;
        wallet.balance = realBalance;
        wallet.updatedAt = new Date().toISOString();
        
        console.log(`💰 Balance updated for ${wallet.currency} wallet ${wallet.address}:`);
        console.log(`   Old: ${oldBalance} ${wallet.currency}`);
        console.log(`   New: ${realBalance} ${wallet.currency}`);
        console.log(`   Deposit detected: +${realBalance - oldBalance} ${wallet.currency}`);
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
      // Give NGN wallets an initial balance for demo purposes
      const initialBalance = currency === 'NGN' ? 50000 : 0;
      const wallet = createWallet(userId, currency, initialBalance);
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

// JWT Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access token required' 
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        success: false, 
        message: 'Invalid or expired token' 
      });
    }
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
      'bitcoin', 'ethereum', 'binancecoin', 'cardano', 'solana', 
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

    // Find user
    const user = findUserByEmail(email);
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
app.get('/api/wallets/me', authenticateToken, (req, res) => {
  try {
    const userWallets = getUserWallets(req.user.id);
    res.json({
      success: true,
      wallets: userWallets
    });
  } catch (error) {
    console.error('Get wallets error:', error);
    res.status(500).json({ error: 'Internal server error' });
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
    const userId = req.user.id;

    if (!fromCurrency || !toAddress || !amount || amount <= 0) {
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

    // Get real balance from blockchain
    console.log(`🔍 Checking REAL blockchain balance for ${fromCurrency} wallet: ${senderWallet.address}`);
    const realBalance = await blockchainWallet.getRealBalance(senderWallet.address, fromCurrency.toUpperCase());
    
    console.log(`💰 Real ${fromCurrency} balance: ${realBalance}, Requested amount: ${amount}`);
    
    // Check sufficient balance on blockchain
    if (realBalance < parseFloat(amount)) {
      return res.status(400).json({ 
        success: false, 
        error: `Insufficient balance. Available: ${realBalance} ${fromCurrency}, Requested: ${amount} ${fromCurrency}`,
        availableBalance: realBalance,
        requestedAmount: parseFloat(amount)
      });
    }

    console.log(`🚀 Initiating REAL blockchain transaction: ${amount} ${fromCurrency} to ${toAddress}`);

    // Send REAL blockchain transaction
    const transactionResult = await blockchainWallet.sendTransaction(
      userId, 
      fromCurrency.toUpperCase(), 
      toAddress, 
      parseFloat(amount)
    );

    if (!transactionResult.success) {
      throw new Error('Blockchain transaction failed');
    }

    // Update local wallet balance after successful transaction
    senderWallet.balance = realBalance - parseFloat(amount);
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

    if (!currency || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Currency and valid amount are required' 
      });
    }

    // Find or create wallet
    let wallet = getWalletByUserAndCurrency(userId, currency.toUpperCase());
    if (!wallet) {
      wallet = createWallet(userId, currency.toUpperCase());
    }

    // Simulate buying (add to wallet balance)
    const purchaseAmount = parseFloat(amount);
    wallet.balance += purchaseAmount;
    wallet.updatedAt = new Date().toISOString();
    
    await saveWallets();

    console.log(`🛒 Bought ${amount} ${currency} for user ${userId} via ${paymentMethod}`);

    res.json({
      success: true,
      message: `Successfully purchased ${amount} ${currency}`,
      transaction: {
        type: 'buy',
        amount: purchaseAmount,
        currency: currency.toUpperCase(),
        paymentMethod: paymentMethod || 'card',
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        timestamp: new Date().toISOString(),
        status: 'completed'
      },
      wallet: wallet
    });

  } catch (error) {
    console.error('❌ Buy crypto error:', error);
    res.status(500).json({ success: false, error: 'Failed to buy cryptocurrency' });
  }
});

// ===== SELL CRYPTO ENDPOINT =====
app.post('/api/crypto/sell', authenticateToken, async (req, res) => {
  try {
    const { currency, amount, bankAccount } = req.body;
    const userId = req.user.id;

    if (!currency || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Currency and valid amount are required' 
      });
    }

    // Find seller's wallet
    const wallet = getWalletByUserAndCurrency(userId, currency.toUpperCase());
    if (!wallet) {
      return res.status(404).json({ 
        success: false, 
        error: `${currency} wallet not found` 
      });
    }

    // Check sufficient balance
    if (wallet.balance < parseFloat(amount)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Insufficient balance' 
      });
    }

    // Simulate selling (deduct from wallet balance)
    const sellAmount = parseFloat(amount);
    wallet.balance -= sellAmount;
    wallet.updatedAt = new Date().toISOString();
    
    await saveWallets();

    console.log(`💰 Sold ${amount} ${currency} for user ${userId}`);

    res.json({
      success: true,
      message: `Successfully sold ${amount} ${currency}`,
      transaction: {
        type: 'sell',
        amount: sellAmount,
        currency: currency.toUpperCase(),
        bankAccount: bankAccount || 'Default Account',
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        timestamp: new Date().toISOString(),
        status: 'completed',
        fiatAmount: sellAmount * 50000, // Simulated NGN conversion
        fiatCurrency: 'NGN'
      },
      wallet: wallet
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

    if (!fromCurrency || !toCurrency || !amount || amount <= 0) {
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
    if (!fromWallet) {
      return res.status(404).json({ 
        success: false, 
        error: `${fromCurrency} wallet not found` 
      });
    }

    // Check sufficient balance
    if (fromWallet.balance < parseFloat(amount)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Insufficient balance' 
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

    // Update balances
    fromWallet.balance -= swapAmount;
    toWallet.balance += receiveAmount;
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
  
  // Load persistent wallet data
  await loadWallets();
  
  // Start blockchain monitoring
  startBlockchainMonitoring();
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});
