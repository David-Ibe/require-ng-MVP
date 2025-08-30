// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const TransactionMonitor = require('./services/transactionMonitor');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8080', 'http://127.0.0.1:5173'],
  credentials: true
}));

// Rate limiting - increased for development
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000 // limit each IP to 10000 requests per windowMs (increased for development)
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const { testConnection } = require('./config/database');
    const dbConnected = await testConnection();
    
    res.json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      service: 'Require.ng API',
      database: dbConnected ? 'connected' : 'disconnected'
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'ERROR', 
      timestamp: new Date().toISOString(),
      service: 'Require.ng API',
      database: 'error',
      error: error.message
    });
  }
});

// Basic routes
app.get('/', (req, res) => {
  res.json({ 
    message: 'Require.ng API Server',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth/*',
      wallets: '/api/wallets/*',
      exchangeRates: '/api/exchange-rates/*',
      transactions: '/api/transactions/*'
    }
  });
});

// API Routes
try {
  app.use('/api/auth', require('./routes/auth'));
  console.log('✅ Auth routes loaded');
} catch (error) {
  console.error('❌ Auth routes failed:', error.message);
}

try {
  app.use('/api/wallets', require('./routes/wallets'));
  console.log('✅ Wallet routes loaded');
} catch (error) {
  console.error('❌ Wallet routes failed:', error.message);
}

try {
  app.use('/api/exchange-rates', require('./routes/exchange-rates'));
  console.log('✅ Exchange rates routes loaded');
} catch (error) {
  console.error('❌ Exchange rates routes failed:', error.message);
}

try {
  app.use('/api/transactions', require('./routes/transactions'));
  console.log('✅ Transaction routes loaded');
} catch (error) {
  console.error('❌ Transaction routes failed:', error.message);
}

try {
  app.use('/api/crypto', require('./routes/crypto'));
  console.log('✅ Crypto routes loaded');
} catch (error) {
  console.error('❌ Crypto routes failed:', error.message);
}

try {
  app.use('/api/swap', require('./routes/swap'));
  console.log('✅ Swap routes loaded');
} catch (error) {
  console.error('❌ Swap routes failed:', error.message);
}

try {
  app.use('/api/payments', require('./routes/payments'));
  console.log('✅ Payment routes loaded');
} catch (error) {
  console.error('❌ Payment routes failed:', error.message);
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Require.ng API server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Server accessible from: http://0.0.0.0:${PORT}`);
  
  // Start transaction monitor
  try {
    const transactionMonitor = new TransactionMonitor();
    transactionMonitor.start();
    console.log('✅ Transaction monitor started');
  } catch (error) {
    console.error('❌ Failed to start transaction monitor:', error.message);
  }
});

module.exports = app;
