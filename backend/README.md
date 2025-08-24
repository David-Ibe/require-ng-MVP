# RequireNG Backend API

A comprehensive backend API for RequireNG - Nigeria's premier cross-border money transfer platform using cryptocurrency arbitrage.

## 🏗️ Architecture Overview

RequireNG implements a sophisticated financial infrastructure that enables lightning-fast international money transfers through cryptocurrency arbitrage:

### Core Components

1. **Fiat On-Ramp** - Nigerian payment gateways (Paystack/Flutterwave)
2. **Crypto Exchange Integration** - Binance/Coinbase APIs for trading
3. **Blockchain Networks** - TRON (TRC20) and Ethereum (ERC20) for USDT transfers
4. **Settlement System** - NIBSS integration via payment gateways
5. **KYC/Compliance** - Youverify integration for identity verification
6. **Security Layer** - JWT authentication, 2FA, encryption

### Transfer Flow Architecture

```
User Funds (NGN) → Paystack/Flutterwave → Binance (Buy USDT) → 
Blockchain Transfer (TRC20/ERC20) → Destination Exchange → 
Local Payment Rails → Recipient Bank Account
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL 13+
- Redis (for session management and caching)
- Cloudinary account (for file storage)

### Environment Setup

1. **Clone and Install**
```bash
cd backend
npm install
```

2. **Environment Configuration**
```bash
cp env.example .env
# Configure all required environment variables
```

3. **Database Setup**
```bash
# Create PostgreSQL database
createdb requireng_db

# Run migrations
npm run migrate

# Optional: Seed database
npm run seed
```

4. **Start Development Server**
```bash
npm run dev
```

The API will be available at `http://localhost:3001`

## 📚 API Documentation

### Authentication Endpoints

#### POST `/api/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe",
  "phoneNumber": "+2348012345678",
  "country": "NG",
  "dateOfBirth": "1990-01-01"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "kycStatus": "pending",
      "status": "active"
    },
    "token": "jwt_token_here"
  }
}
```

#### POST `/api/auth/login`
Authenticate user and get access token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "twoFactorCode": "123456" // Optional, required if 2FA enabled
}
```

#### POST `/api/auth/setup-2fa`
Setup two-factor authentication.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "data": {
    "secret": "base32_secret",
    "qrCode": "data:image/png;base64,...",
    "manualEntryKey": "base32_secret"
  }
}
```

### Payment Endpoints

#### POST `/api/payments/deposit/initialize`
Initialize wallet deposit.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "amount": 10000,
  "gateway": "paystack", // or "flutterwave"
  "currency": "NGN"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transaction_id": "uuid",
    "reference": "DEP_1234567890_abcd1234",
    "payment_url": "https://checkout.paystack.com/...",
    "gateway_reference": "gateway_ref"
  }
}
```

#### POST `/api/payments/verify/:reference`
Verify payment transaction.

**Headers:** `Authorization: Bearer <token>`

#### POST `/api/payments/withdrawal/initialize`
Initialize wallet withdrawal.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "amount": 50000,
  "bank_code": "058",
  "account_number": "1234567890",
  "account_name": "John Doe"
}
```

#### GET `/api/payments/banks`
Get list of supported banks.

#### POST `/api/payments/resolve-account`
Resolve bank account details.

**Request Body:**
```json
{
  "account_number": "1234567890",
  "bank_code": "058"
}
```

### Cryptocurrency Endpoints

#### GET `/api/crypto/prices`
Get current cryptocurrency prices.

**Query Parameters:**
- `symbols` (optional): Comma-separated list of trading pairs

#### GET `/api/crypto/stats/:symbol?`
Get 24-hour trading statistics.

#### POST `/api/crypto/wallet/create`
Create cryptocurrency wallet.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "currency": "USDT",
  "network": "TRC20" // or "ERC20"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "wallet_id": "uuid",
    "address": "blockchain_address",
    "currency": "USDT",
    "network": "TRC20",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

#### GET `/api/crypto/wallets`
Get user's cryptocurrency wallets.

**Headers:** `Authorization: Bearer <token>`

#### POST `/api/crypto/send`
Send cryptocurrency to another address.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "wallet_id": "uuid",
  "to_address": "recipient_address",
  "amount": 100.50,
  "description": "Payment description"
}
```

#### POST `/api/crypto/sell`
Sell cryptocurrency for fiat currency.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "wallet_id": "uuid",
  "amount": 100,
  "target_currency": "NGN"
}
```

### KYC Endpoints

#### GET `/api/kyc/status`
Get user's KYC verification status.

**Headers:** `Authorization: Bearer <token>`

#### POST `/api/kyc/submit-documents`
Submit KYC documents for verification.

**Headers:** `Authorization: Bearer <token>`
**Content-Type:** `multipart/form-data`

**Form Fields:**
- `identity_document` (file): Government-issued ID
- `proof_of_address` (file): Utility bill or bank statement
- `selfie` (file): Selfie photo
- `document_type`: Type of identity document
- `document_number`: Document number
- `first_name`: First name
- `last_name`: Last name
- `date_of_birth`: Date of birth (YYYY-MM-DD)
- `address`: Full address
- `city`: City
- `state`: State
- `bvn` (optional): Bank Verification Number
- `nin` (optional): National Identification Number

#### GET `/api/kyc/supported-documents`
Get list of supported identity documents.

#### POST `/api/kyc/resubmit`
Reset rejected KYC application for resubmission.

### User Management Endpoints

#### GET `/api/users/profile`
Get user profile information.

**Headers:** `Authorization: Bearer <token>`

#### PUT `/api/users/profile`
Update user profile.

#### GET `/api/users/wallets`
Get user's wallets (fiat and crypto).

#### GET `/api/users/transactions`
Get user's transaction history.

## 🔧 Configuration

### Required Environment Variables

```bash
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/requireng_db
DB_HOST=localhost
DB_PORT=5432
DB_NAME=requireng_db
DB_USER=username
DB_PASSWORD=password

# Server
PORT=3001
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-token-secret

# Payment Gateways
PAYSTACK_SECRET_KEY=sk_test_your_secret_key
PAYSTACK_PUBLIC_KEY=pk_test_your_public_key
FLUTTERWAVE_SECRET_KEY=FLWSECK_TEST-your_secret_key

# Crypto Exchanges
BINANCE_API_KEY=your_binance_api_key
BINANCE_SECRET_KEY=your_binance_secret_key
COINBASE_API_KEY=your_coinbase_api_key

# Blockchain Networks
TRON_NETWORK_URL=https://api.trongrid.io
ETHEREUM_NETWORK_URL=https://mainnet.infura.io/v3/your-project-id
USDT_CONTRACT_ADDRESS_TRC20=TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t
USDT_CONTRACT_ADDRESS_ERC20=0xdac17f958d2ee523a2206206994597c13d831ec7

# KYC Provider
YOUVERIFY_API_KEY=your_youverify_api_key

# File Storage
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Security
ENCRYPTION_KEY=your-32-character-encryption-key
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 🛡️ Security Features

### Authentication & Authorization
- JWT-based authentication
- Two-factor authentication (TOTP)
- Role-based access control
- Session management with Redis

### Data Protection
- Bcrypt password hashing (12 rounds)
- AES-256 encryption for sensitive data
- Private key encryption for crypto wallets
- Input validation and sanitization

### Rate Limiting & DDoS Protection
- Request rate limiting per IP
- API endpoint specific limits
- Sensitive operation throttling
- Failed login attempt lockouts

### Compliance & Monitoring
- Comprehensive audit logging
- Transaction monitoring
- AML/KYC compliance checks
- Real-time fraud detection

## 🏦 Financial Infrastructure

### Payment Gateway Integration

**Paystack Integration:**
- Transaction initialization and verification
- Bank transfers and card payments
- Transfer recipient management
- Webhook handling for real-time updates

**Flutterwave Integration:**
- Multi-currency payment processing
- Bank account resolution
- Virtual account creation
- International transfer capabilities

### Cryptocurrency Exchange Integration

**Binance API:**
- Spot trading for arbitrage
- Wallet management
- Deposit/withdrawal handling
- Real-time price feeds

### Blockchain Integration

**TRON Network (TRC20):**
- USDT transfers with low fees (~$1)
- Fast confirmation times (3 seconds)
- High throughput (2000 TPS)

**Ethereum Network (ERC20):**
- USDT transfers with high security
- Smart contract integration
- DeFi ecosystem compatibility

## 📊 Database Schema

### Core Tables

#### users
- User account information
- KYC status and verification data
- Security settings (2FA, login attempts)
- Profile and contact information

#### wallets
- Fiat and cryptocurrency wallets
- Balance tracking (available, pending, total)
- Blockchain addresses and encrypted keys
- Bank account information

#### transactions
- All financial transactions
- Cross-border transfer records
- Blockchain transaction hashes
- Payment gateway references

#### exchange_rates
- Real-time currency conversion rates
- Multi-source rate aggregation
- Historical rate data
- Spread and fee calculations

#### kyc_documents
- Identity verification documents
- File storage references
- Verification status and results
- Admin review notes

## 🚀 Deployment Guide

### Production Environment Setup

1. **Server Requirements:**
   - Ubuntu 20.04+ or CentOS 8+
   - 4+ CPU cores, 8GB+ RAM
   - 100GB+ SSD storage
   - SSL certificate for HTTPS

2. **Database Setup:**
   - PostgreSQL 13+ with automated backups
   - Connection pooling with pgBouncer
   - Read replicas for scaling

3. **Security Hardening:**
   - Firewall configuration (ports 80, 443, 22)
   - Fail2ban for intrusion prevention
   - Regular security updates
   - Encrypted file storage

4. **Monitoring & Logging:**
   - PM2 for process management
   - Winston for structured logging
   - Sentry for error tracking
   - Prometheus + Grafana for metrics

### Docker Deployment

```bash
# Build image
docker build -t requireng-backend .

# Run with environment variables
docker run -p 3001:3001 --env-file .env requireng-backend
```

### CI/CD Pipeline

1. **Testing:** Unit tests, integration tests, security scans
2. **Building:** Docker image creation and tagging
3. **Deployment:** Blue-green deployment strategy
4. **Monitoring:** Health checks and rollback capabilities

## 🧪 Testing

### Test Suites

```bash
# Run all tests
npm test

# Run specific test suite
npm run test:auth
npm run test:payments
npm run test:crypto
npm run test:kyc

# Generate coverage report
npm run test:coverage
```

### Test Categories

- **Unit Tests:** Individual function testing
- **Integration Tests:** API endpoint testing
- **Security Tests:** Authentication and authorization
- **Performance Tests:** Load and stress testing

## 📈 Performance Optimization

### Database Optimization
- Proper indexing strategy
- Query optimization
- Connection pooling
- Read replicas for scaling

### API Performance
- Response caching with Redis
- Database query optimization
- Async/await for concurrent operations
- Pagination for large datasets

### Security Performance
- Rate limiting to prevent abuse
- Input validation caching
- JWT token optimization
- Session store optimization

## 🆘 Support & Maintenance

### Health Monitoring

```bash
# Health check endpoint
GET /health

# Response
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00Z",
  "uptime": 3600,
  "environment": "production"
}
```

### Common Issues & Solutions

1. **Database Connection Issues**
   - Check PostgreSQL service status
   - Verify connection string
   - Check network connectivity

2. **Payment Gateway Failures**
   - Verify API keys and webhook URLs
   - Check rate limiting and quotas
   - Monitor gateway status pages

3. **Blockchain Network Issues**
   - Check node connectivity
   - Verify contract addresses
   - Monitor network congestion

## 📞 Contact & Support

- **Technical Support:** tech@requireng.com
- **API Questions:** api@requireng.com
- **Security Issues:** security@requireng.com
- **Documentation:** https://docs.requireng.com

---

**Built with ❤️ for Nigeria's financial future**
