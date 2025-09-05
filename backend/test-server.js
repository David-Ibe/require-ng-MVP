// Minimal test server to debug startup issues
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const logger = require('./utils/logger');

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json());

// Simple health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    message: 'Test server is running'
  });
});

// Test blockchain service import
app.get('/test-blockchain', (req, res) => {
  try {
    const blockchainService = require('./services/blockchainService');
    res.json({
      status: 'success',
      message: 'Blockchain service imported successfully',
      networks: Object.keys(blockchainService.networks)
    });
  } catch (error) {
    res.json({
      status: 'error',
      message: 'Blockchain service import failed',
      error: error.message
    });
  }
});

// Test deposit monitor import
app.get('/test-deposit', (req, res) => {
  try {
    const depositMonitor = require('./services/depositMonitorService');
    res.json({
      status: 'success',
      message: 'Deposit monitor imported successfully',
      isRunning: depositMonitor.isRunning
    });
  } catch (error) {
    res.json({
      status: 'error',
      message: 'Deposit monitor import failed',
      error: error.message
    });
  }
});

// Test database connection
app.get('/test-db', async (req, res) => {
  try {
    const { db } = require('./config/database');
    await db.raw('SELECT 1');
    res.json({
      status: 'success',
      message: 'Database connection successful'
    });
  } catch (error) {
    res.json({
      status: 'error',
      message: 'Database connection failed',
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  logger.info(`🧪 Test server running on port ${PORT}`);
  logger.info(`📊 Health check: http://localhost:${PORT}/health`);
  logger.info(`🔗 Blockchain test: http://localhost:${PORT}/test-blockchain`);
  logger.info(`💰 Deposit test: http://localhost:${PORT}/test-deposit`);
  logger.info(`🗄️ Database test: http://localhost:${PORT}/test-db`);
});
