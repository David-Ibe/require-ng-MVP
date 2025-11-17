const winston = require('winston');
const fs = require('fs');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
try {
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }
} catch (err) {
  // If we can't create logs directory (e.g., OneDrive sync issue), continue without file logging
  console.warn('⚠️  Could not create logs directory, using console logging only:', err.message);
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'requireng-backend' },
  transports: [
    // Console transport (always available)
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Add file transports only if logs directory is accessible
try {
  if (fs.existsSync(logsDir)) {
    // Write all logs with importance level of `error` or less to `error.log`
    logger.add(new winston.transports.File({ 
      filename: path.join(logsDir, 'error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }));
    
    // Write all logs with importance level of `info` or less to `combined.log`
    logger.add(new winston.transports.File({ 
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }));
  }
} catch (err) {
  // If file logging fails (e.g., OneDrive sync issue), continue with console logging only
  console.warn('⚠️  File logging unavailable, using console logging only:', err.message);
}

// Console logging is already added above, so this section is removed

module.exports = logger;
