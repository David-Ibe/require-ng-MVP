const fs = require('fs');
const path = require('path');

console.log('🔧 Setting up development environment...\n');

// Development environment configuration
const devEnvContent = `# DEVELOPMENT ENVIRONMENT CONFIGURATION
NODE_ENV=development
PORT=5000
HOST=localhost

# Database Configuration (PostgreSQL)
DATABASE_URL=postgresql://postgres:password@localhost:5432/requireng_dev
DB_HOST=localhost
DB_PORT=5432
DB_NAME=requireng_dev
DB_USER=postgres
DB_PASSWORD=password

# Security Configuration
JWT_SECRET=development-jwt-secret-key-minimum-32-characters-long
MASTER_ENCRYPTION_KEY=development-master-encryption-key-32-chars-long
ENCRYPTION_SECRET=development-encryption-secret-key-here

# Mock Blockchain Configuration (for development)
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/demo
BSC_RPC_URL=https://bsc-dataseed.binance.org/
POLYGON_RPC_URL=https://polygon-rpc.com/
ARBITRUM_RPC_URL=https://arb1.arbitrum.io/rpc
OPTIMISM_RPC_URL=https://mainnet.optimism.io
BASE_RPC_URL=https://mainnet.base.org
LINEA_RPC_URL=https://rpc.linea.build
AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
CELO_RPC_URL=https://forno.celo.org
ZKSYNC_RPC_URL=https://mainnet.era.zksync.io
MANTLE_RPC_URL=https://rpc.mantle.xyz
OPBNB_RPC_URL=https://opbnb-mainnet-rpc.bnbchain.org
SCROLL_RPC_URL=https://rpc.scroll.io
SEI_RPC_URL=https://evm-rpc.sei-apis.com
SWELLCHAIN_RPC_URL=https://rpc.swellnetwork.io
UNICHAIN_RPC_URL=https://rpc.unichain.org

# Mock Payment Provider Configuration (for development)
PAYSTACK_SECRET_KEY=sk_test_development_key
PAYSTACK_PUBLIC_KEY=pk_test_development_key
FLUTTERWAVE_SECRET_KEY=FLWSECK_TEST_development_key
FLUTTERWAVE_PUBLIC_KEY=FLWPUBK_TEST_development_key

# Email Configuration (for development)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=development@example.com
SMTP_PASSWORD=development_password
SMTP_FROM=development@example.com

# Optional Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Logging Configuration
LOG_LEVEL=debug
LOG_FILE=logs/combined.log

# Monitoring Configuration
MONITORING_ENABLED=true
METRICS_ENABLED=true

# Rate Limiting Configuration
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Feature Flags
FEATURE_CRYPTO_TRADING=true
FEATURE_FIAT_TRADING=true
FEATURE_SWAP=true
FEATURE_STAKING=false

# Maintenance Mode
MAINTENANCE_MODE=false
`;

// Create .env file in backend directory
const envPath = path.join(__dirname, 'backend', '.env');

try {
  fs.writeFileSync(envPath, devEnvContent);
  console.log('✅ Created backend/.env file for development');
  console.log('📝 Environment configured with development settings');
  console.log('\n🔧 Next steps:');
  console.log('1. Make sure PostgreSQL is running on localhost:5432');
  console.log('2. Create database: CREATE DATABASE requireng_dev;');
  console.log('3. Run: cd backend && npm run migrate');
  console.log('4. Run: cd backend && npm start');
  console.log('\nOr simply run: node start-backend.js');
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
  console.log('\n📝 Please manually create backend/.env with the above configuration');
}

