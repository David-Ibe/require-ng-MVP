const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const WalletServiceV2 = require('./backend/services/walletServiceV2');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware
app.use(cors());
app.use(express.json());

// Initialize the new wallet service
const walletService = new WalletServiceV2();

// In-memory storage (in production, use a proper database)
let users = [];
let wallets = [];
let transactions = [];

// Load data from files
async function loadData() {
  try {
    const usersData = await fs.readFile('users.json', 'utf8');
    users = JSON.parse(usersData);
    console.log(`📂 Loaded ${users.length} users`);
  } catch (error) {
    console.log('📂 No users.json found, starting with empty users array');
    users = [];
  }

  try {
    const walletsData = await fs.readFile('wallets.json', 'utf8');
    wallets = JSON.parse(walletsData);
    console.log(`📂 Loaded ${wallets.length} wallets`);
  } catch (error) {
    console.log('📂 No wallets.json found, starting with empty wallets array');
    wallets = [];
  }

  try {
    const transactionsData = await fs.readFile('transactions.json', 'utf8');
    transactions = JSON.parse(transactionsData);
    console.log(`📂 Loaded ${transactions.length} transactions`);
  } catch (error) {
    console.log('📂 No transactions.json found, starting with empty transactions array');
    transactions = [];
  }
}

// Save data to files
async function saveData() {
  try {
    await fs.writeFile('users.json', JSON.stringify(users, null, 2));
    await fs.writeFile('wallets.json', JSON.stringify(wallets, null, 2));
    await fs.writeFile('transactions.json', JSON.stringify(transactions, null, 2));
    console.log('💾 Data saved successfully');
  } catch (error) {
    console.error('❌ Failed to save data:', error.message);
  }
}

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// ===== HEALTH CHECK =====
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Require.ng Backend V2 is running',
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  });
});

// ===== AUTH ENDPOINTS =====
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    // Find user (in production, hash passwords)
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    // Check if user already exists
    if (users.find(u => u.email === email)) {
      return res.status(409).json({ success: false, error: 'User already exists' });
    }

    // Create new user
    const newUser = {
      id: users.length + 1,
      email,
      password, // In production, hash this
      firstName,
      lastName,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await saveData();

    // Generate JWT token
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, firstName: newUser.firstName, lastName: newUser.lastName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// ===== WALLET ENDPOINTS =====
app.get('/api/wallets/me', authenticateToken, async (req, res) => {
  try {
    const userWallets = wallets.filter(w => w.userId === req.user.id);
    
    // Synchronize all wallets with blockchain
    for (let wallet of userWallets) {
      await walletService.synchronizeBalance(wallet);
    }
    
    await saveData();

    res.json({
      success: true,
      wallets: userWallets
    });
  } catch (error) {
    console.error('Get wallets error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.post('/api/wallets/create', authenticateToken, async (req, res) => {
  try {
    const { currency } = req.body;
    
    if (!currency) {
      return res.status(400).json({ success: false, error: 'Currency is required' });
    }

    // Check if wallet already exists for this user and currency
    const existingWallet = wallets.find(w => w.userId === req.user.id && w.currency === currency.toUpperCase());
    if (existingWallet) {
      return res.status(409).json({ success: false, error: `${currency} wallet already exists` });
    }

    // Create new test wallet
    const newWallet = walletService.generateTestWallet(currency);
    newWallet.userId = req.user.id;
    newWallet.id = wallets.length + 1;
    newWallet.name = `${currency.toUpperCase()} Wallet`;

    wallets.push(newWallet);
    await saveData();

    res.status(201).json({
      success: true,
      message: `${currency} wallet created successfully`,
      wallet: newWallet
    });
  } catch (error) {
    console.error('Create wallet error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.post('/api/wallets/fund', authenticateToken, async (req, res) => {
  try {
    const { currency, amount } = req.body;
    
    if (!currency || !amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Currency and valid amount are required' });
    }

    // Find user's wallet
    const wallet = wallets.find(w => w.userId === req.user.id && w.currency === currency.toUpperCase());
    if (!wallet) {
      return res.status(404).json({ success: false, error: `${currency} wallet not found` });
    }

    if (!wallet.isTestWallet) {
      return res.status(400).json({ success: false, error: 'Can only fund test wallets' });
    }

    // Fund the test wallet
    await walletService.fundTestWallet(wallet, amount);
    await saveData();

    res.json({
      success: true,
      message: `Funded ${currency} wallet with ${amount} ${currency}`,
      wallet: wallet
    });
  } catch (error) {
    console.error('Fund wallet error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.post('/api/wallets/send', authenticateToken, async (req, res) => {
  try {
    const { currency, toAddress, amount } = req.body;
    
    if (!currency || !toAddress || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Currency, recipient address, and valid amount are required' 
      });
    }

    // Find sender's wallet
    const senderWallet = wallets.find(w => w.userId === req.user.id && w.currency === currency.toUpperCase());
    if (!senderWallet) {
      return res.status(404).json({ 
        success: false, 
        error: `${currency} wallet not found` 
      });
    }

    // Validate transaction
    const validation = await walletService.validateTransaction(senderWallet, amount);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.reason,
        availableBalance: validation.availableBalance,
        requestedAmount: validation.requiredAmount
      });
    }

    // For test wallets, simulate the transaction
    if (senderWallet.isTestWallet) {
      // Deduct from test wallet balance
      senderWallet.balance -= parseFloat(amount);
      senderWallet.availableBalance = senderWallet.balance;
      senderWallet.onChainBalance = senderWallet.balance;

      // Create transaction record
      const transaction = {
        id: transactions.length + 1,
        userId: req.user.id,
        type: 'send',
        currency: currency.toUpperCase(),
        amount: parseFloat(amount),
        fromAddress: senderWallet.address,
        toAddress: toAddress.trim(),
        status: 'completed',
        txHash: `TEST_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString()
      };

      transactions.push(transaction);
      await saveData();

      res.json({
        success: true,
        message: `Successfully sent ${amount} ${currency} to ${toAddress}`,
        transaction: transaction,
        wallet: senderWallet
      });
    } else {
      // For real wallets, this would initiate actual blockchain transaction
      // For now, return an error indicating real transactions aren't implemented
      res.status(501).json({
        success: false,
        error: 'Real blockchain transactions not implemented yet. Use test wallets for now.',
        suggestion: 'Create a test wallet and fund it to test transactions'
      });
    }
  } catch (error) {
    console.error('Send transaction error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.get('/api/transactions/me', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const userTransactions = transactions
      .filter(t => t.userId === req.user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);

    res.json({
      success: true,
      transactions: userTransactions
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// ===== EXCHANGE RATES =====
app.get('/api/exchange-rates/live', async (req, res) => {
  try {
    // Mock exchange rates for now
    const rates = {
      'USD': 1,
      'NGN': 1600,
      'EUR': 0.92,
      'GBP': 0.79,
      'BTC': 0.000023,
      'ETH': 0.00038,
      'BNB': 0.0032,
      'MATIC': 1.2,
      'USDT': 1,
      'USDC': 1
    };

    res.json({
      success: true,
      rates: rates,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Exchange rates error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: error.message
  });
});

// Start server
async function startServer() {
  try {
    await loadData();
    
    app.listen(PORT, () => {
      console.log(`
🚀 REQUIRE.NG BACKEND V2 STARTED
📍 Server running on: http://localhost:${PORT}
🏥 Health check: http://localhost:${PORT}/health
🔐 Auth endpoints: /api/auth/login, /api/auth/register
💰 Wallet endpoints: /api/wallets/*
📊 Exchange rates: /api/exchange-rates/live
✅ Ready to serve requests!
      `);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server...');
  await saveData();
  process.exit(0);
});

startServer();







