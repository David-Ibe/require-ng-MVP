# Require.ng Setup Guide

## Quick Start

### 1. Development Setup
```bash
# Clone and setup
git clone https://github.com/your-org/require-ng.git
cd require-ng
npm install

# Backend setup
cd backend
npm install
cp .env.example .env
# Configure .env with your settings
npm run dev
```

### 2. Environment Variables
```bash
# Frontend (.env)
VITE_API_BASE_URL=http://localhost:5000/api

# Backend (.env)
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:pass@localhost:5432/require_ng_db
JWT_SECRET=your_secret_key
PAYSTACK_SECRET_KEY=sk_test_...
FLUTTERWAVE_SECRET_KEY=FLWSECK_TEST_...
BINANCE_API_KEY=your_key
BINANCE_SECRET_KEY=your_secret
```

### 3. Database Setup
```bash
# PostgreSQL
sudo -u postgres createdb require_ng_db
sudo -u postgres createuser require_ng_user
sudo -u postgres psql -c "ALTER USER require_ng_user WITH PASSWORD 'password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE require_ng_db TO require_ng_user;"

# Run migrations
cd backend
npm run migrate
```

### 4. Production Deployment
```bash
# Build applications
npm run build
cd backend && npm run build

# Deploy to cloud (AWS/Google Cloud/Azure)
# Use Docker containers for consistency
```

### 5. Integrations
- **Payment Gateways**: Paystack, Flutterwave
- **Crypto Exchanges**: Binance API
- **Banking APIs**: Nigerian bank integrations
- **KYC Services**: Document verification APIs

### 6. Security
- JWT authentication
- Rate limiting
- Input validation
- HTTPS enforcement
- Regular security audits

### 7. Monitoring
- Application health checks
- Error logging
- Performance monitoring
- Transaction tracking

### 8. Compliance
- AML/KYC implementation
- Regulatory reporting
- Data protection
- Audit trails

## Complete Documentation
- Business Overview: `docs/BUSINESS_OVERVIEW.md`
- Business Plan: `docs/BUSINESS_PLAN.md`
- Functional Processes: `docs/FUNCTIONAL_PROCESSES.md`
- Technical Specifications: `docs/TECHNICAL_SPECIFICATIONS_V2.md`
