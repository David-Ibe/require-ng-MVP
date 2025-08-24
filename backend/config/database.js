const knex = require('knex');
const knexConfig = require('../knexfile');
const logger = require('../utils/logger');

const environment = process.env.NODE_ENV || 'development';
const config = knexConfig[environment];

// Create database connection
const db = knex(config);

// Test database connection
const testConnection = async () => {
  try {
    await db.raw('SELECT 1');
    logger.info('Database connection successful');
    return true;
  } catch (error) {
    logger.error('Database connection failed:', error);
    return false;
  }
};

// Initialize database (run migrations)
const initializeDatabase = async () => {
  try {
    await db.migrate.latest();
    logger.info('Database migrations completed');
    return true;
  } catch (error) {
    logger.error('Database migration failed:', error);
    return false;
  }
};

// Graceful shutdown
const closeConnection = async () => {
  try {
    await db.destroy();
    logger.info('Database connection closed');
  } catch (error) {
    logger.error('Error closing database connection:', error);
  }
};

module.exports = {
  db,
  testConnection,
  initializeDatabase,
  closeConnection
};
