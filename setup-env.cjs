const fs = require('fs');
const crypto = require('crypto');

/**
 * Environment Setup Script
 * Creates a secure .env file with proper secrets
 */

function generateSecureSecret(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

function generateEncryptionKey() {
  return crypto.randomBytes(16).toString('hex');
}

const envContent = `# Require.ng Environment Configuration
# SECURITY: Change these values in production!

# ===== SECURITY =====
JWT_SECRET=${generateSecureSecret(32)}
ENCRYPTION_KEY=${generateEncryptionKey()}

# ===== SERVER CONFIGURATION =====
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:8080

# ===== LOGGING =====
LOG_LEVEL=info
LOG_FILE=logs/app.log

# ===== RATE LIMITING =====
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# ===== MONITORING =====
MONITORING_ENABLED=true
HEALTH_CHECK_INTERVAL=30000
`;

try {
  fs.writeFileSync('.env', envContent);
  console.log('✅ Environment file created successfully!');
  console.log('🔐 Secure JWT secret and encryption key generated');
  console.log('📝 Please review the .env file and update any values as needed');
} catch (error) {
  console.error('❌ Error creating environment file:', error.message);
  process.exit(1);
}
