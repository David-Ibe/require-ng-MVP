# RequireNG Technical Implementation Guide

## System Architecture Overview

### High-Level Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API   │    │   Database      │
│   (React/TS)    │◄──►│   (Node.js)     │◄──►│   (PostgreSQL)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Payment       │    │   KYC/AML       │    │   Monitoring    │
│   Processors    │    │   Services      │    │   & Logging     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Technology Stack Details

#### Frontend Architecture
```typescript
// Core Technologies
- React 18.2+ with TypeScript 5.0+
- Vite 5.0+ for build tooling
- Tailwind CSS 3.3+ for styling
- Shadcn/ui + Radix UI for components
- React Query 5.0+ for state management
- React Router 6.8+ for routing
- Sonner for toast notifications
- Framer Motion for animations

// Development Tools
- ESLint + Prettier for code quality
- Husky for git hooks
- Vitest for unit testing
- Playwright for E2E testing
- Storybook for component documentation
```

#### Backend Architecture
```javascript
// Core Technologies
- Node.js 18.17+ LTS
- Express.js 4.18+ for API framework
- PostgreSQL 15+ for primary database
- Redis 7.0+ for caching and sessions
- Knex.js for database migrations and queries
- JWT for authentication
- bcrypt for password hashing
- helmet for security headers

// Development Tools
- Jest for unit testing
- Supertest for API testing
- Swagger/OpenAPI for API documentation
- Winston for logging
- PM2 for process management
```

## Database Schema Design

### Core Tables

#### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    nationality VARCHAR(50),
    bvn VARCHAR(11) UNIQUE,
    kyc_status ENUM('pending', 'verified', 'rejected') DEFAULT 'pending',
    kyc_verified_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_bvn ON users(bvn);
CREATE INDEX idx_users_kyc_status ON users(kyc_status);
```

#### Transactions Table
```sql
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    transaction_type ENUM('transfer', 'crypto_sale', 'crypto_purchase') NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    
    -- Transfer Details
    sender_currency VARCHAR(3),
    sender_amount DECIMAL(20,8),
    recipient_currency VARCHAR(3),
    recipient_amount DECIMAL(20,8),
    exchange_rate DECIMAL(20,8),
    transfer_fee DECIMAL(20,8),
    
    -- Recipient Details
    recipient_name VARCHAR(255),
    recipient_bank VARCHAR(100),
    recipient_account VARCHAR(50),
    recipient_bank_code VARCHAR(10),
    
    -- Crypto Details
    crypto_currency VARCHAR(10),
    crypto_amount DECIMAL(20,8),
    crypto_network VARCHAR(20),
    deposit_address VARCHAR(255),
    
    -- Payment Processor Details
    payment_processor VARCHAR(50),
    processor_transaction_id VARCHAR(255),
    processor_fee DECIMAL(20,8),
    
    -- Metadata
    reference VARCHAR(255) UNIQUE,
    description TEXT,
    metadata JSONB,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);
CREATE INDEX idx_transactions_reference ON transactions(reference);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
```

#### Bank Accounts Table
```sql
CREATE TABLE bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    account_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    bank_code VARCHAR(10) NOT NULL,
    is_verified BOOLEAN DEFAULT false,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bank_accounts_user_id ON bank_accounts(user_id);
CREATE INDEX idx_bank_accounts_account_number ON bank_accounts(account_number);
```

#### KYC Documents Table
```sql
CREATE TABLE kyc_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    document_type ENUM('national_id', 'passport', 'drivers_license', 'utility_bill', 'bank_statement') NOT NULL,
    document_number VARCHAR(100),
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER,
    mime_type VARCHAR(100),
    verification_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    rejection_reason TEXT,
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_kyc_documents_user_id ON kyc_documents(user_id);
CREATE INDEX idx_kyc_documents_status ON kyc_documents(verification_status);
```

#### Payment Processors Table
```sql
CREATE TABLE payment_processors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    type ENUM('local', 'international', 'crypto') NOT NULL,
    supported_currencies TEXT[],
    api_credentials JSONB,
    is_active BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Webhook Logs Table
```sql
CREATE TABLE webhook_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    processor_name VARCHAR(100) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    response_status INTEGER,
    response_body TEXT,
    processing_time INTEGER,
    is_successful BOOLEAN DEFAULT false,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_webhook_logs_processor ON webhook_logs(processor_name);
CREATE INDEX idx_webhook_logs_event_type ON webhook_logs(event_type);
CREATE INDEX idx_webhook_logs_created_at ON webhook_logs(created_at);
```

## API Design

### Authentication Endpoints

#### POST /api/auth/register
```javascript
// Request Body
{
  "email": "user@example.com",
  "phone": "+2348012345678",
  "password": "securePassword123",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-01",
  "nationality": "Nigerian"
}

// Response
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "phone": "+2348012345678",
      "firstName": "John",
      "lastName": "Doe",
      "kycStatus": "pending"
    },
    "token": "jwt_token_here"
  }
}
```

#### POST /api/auth/login
```javascript
// Request Body
{
  "email": "user@example.com",
  "password": "securePassword123"
}

// Response
{
  "success": true,
  "data": {
    "user": { /* user object */ },
    "token": "jwt_token_here"
  }
}
```

### Transfer Endpoints

#### POST /api/transfers/initiate
```javascript
// Request Body
{
  "senderCurrency": "NGN",
  "senderAmount": 100000,
  "recipientCurrency": "USD",
  "recipientName": "Jane Smith",
  "recipientBank": "Chase Bank",
  "recipientAccount": "1234567890",
  "recipientBankCode": "021000021",
  "description": "Family support"
}

// Response
{
  "success": true,
  "data": {
    "transactionId": "uuid",
    "reference": "TXN123456789",
    "status": "pending",
    "exchangeRate": 0.0012,
    "recipientAmount": 120.00,
    "transferFee": 1500.00,
    "estimatedDelivery": "24 hours"
  }
}
```

#### GET /api/transfers/:id
```javascript
// Response
{
  "success": true,
  "data": {
    "transaction": {
      "id": "uuid",
      "status": "completed",
      "senderAmount": 100000,
      "recipientAmount": 120.00,
      "exchangeRate": 0.0012,
      "transferFee": 1500.00,
      "recipientName": "Jane Smith",
      "recipientBank": "Chase Bank",
      "recipientAccount": "1234567890",
      "createdAt": "2024-01-15T10:30:00Z",
      "completedAt": "2024-01-15T11:45:00Z"
    }
  }
}
```

### Crypto Endpoints

#### POST /api/crypto/sell
```javascript
// Request Body
{
  "cryptoCurrency": "USDT",
  "cryptoAmount": 100,
  "network": "TRC20",
  "recipientName": "John Doe",
  "recipientBank": "Access Bank",
  "recipientAccount": "0005569445",
  "recipientBankCode": "044"
}

// Response
{
  "success": true,
  "data": {
    "transactionId": "uuid",
    "depositAddress": "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
    "status": "awaiting_deposit",
    "expectedPayout": 150000,
    "exchangeRate": 1500,
    "fees": 0,
    "expiresAt": "2024-01-16T10:30:00Z",
    "instructions": {
      "message": "Send exactly 100 USDT to the address below",
      "network": "TRC20",
      "address": "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
      "amount": 100,
      "currency": "USDT"
    }
  }
}
```

## Payment Processor Integration

### Paystack Integration
```javascript
// services/paystack.js
const paystack = require('paystack')(process.env.PAYSTACK_SECRET_KEY);

class PaystackService {
  async resolveAccountNumber(accountNumber, bankCode) {
    try {
      const response = await paystack.misc.resolve_account_number({
        account_number: accountNumber,
        bank_code: bankCode
      });
      
      return {
        accountName: response.data.account_name,
        accountNumber: response.data.account_number,
        bankId: response.data.bank_id
      };
    } catch (error) {
      throw new Error(`Paystack account resolution failed: ${error.message}`);
    }
  }

  async initiateTransfer(recipient, amount, reason) {
    try {
      const transfer = await paystack.transfer.create({
        source: 'balance',
        amount: amount * 100, // Convert to kobo
        recipient: recipient,
        reason: reason
      });
      
      return {
        transferId: transfer.data.id,
        status: transfer.data.status,
        reference: transfer.data.reference
      };
    } catch (error) {
      throw new Error(`Paystack transfer failed: ${error.message}`);
    }
  }

  async createRecipient(accountNumber, bankCode, accountName) {
    try {
      const recipient = await paystack.transferrecipient.create({
        type: 'nuban',
        name: accountName,
        account_number: accountNumber,
        bank_code: bankCode,
        currency: 'NGN'
      });
      
      return {
        recipientId: recipient.data.id,
        recipientCode: recipient.data.recipient_code
      };
    } catch (error) {
      throw new Error(`Recipient creation failed: ${error.message}`);
    }
  }
}

module.exports = PaystackService;
```

### Flutterwave Integration
```javascript
// services/flutterwave.js
const Flutterwave = require('flutterwave-node-v3');

class FlutterwaveService {
  constructor() {
    this.flutterwave = new Flutterwave(
      process.env.FLUTTERWAVE_PUBLIC_KEY,
      process.env.FLUTTERWAVE_SECRET_KEY
    );
  }

  async initiateTransfer(recipient, amount, narration) {
    try {
      const transfer = await this.flutterwave.Transfer.initiate({
        account_bank: recipient.bankCode,
        account_number: recipient.accountNumber,
        amount: amount,
        narration: narration,
        currency: 'NGN',
        reference: `TXN_${Date.now()}`,
        callback_url: `${process.env.BASE_URL}/api/webhooks/flutterwave`
      });
      
      return {
        transferId: transfer.data.id,
        status: transfer.data.status,
        reference: transfer.data.reference
      };
    } catch (error) {
      throw new Error(`Flutterwave transfer failed: ${error.message}`);
    }
  }

  async verifyTransfer(transferId) {
    try {
      const transfer = await this.flutterwave.Transfer.get_a_transfer({
        id: transferId
      });
      
      return {
        status: transfer.data.status,
        amount: transfer.data.amount,
        currency: transfer.data.currency,
        narration: transfer.data.narration
      };
    } catch (error) {
      throw new Error(`Transfer verification failed: ${error.message}`);
    }
  }
}

module.exports = FlutterwaveService;
```

## Security Implementation

### Authentication Middleware
```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or inactive user'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
};

const requireVerification = (req, res, next) => {
  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Account verification required'
    });
  }
  next();
};

module.exports = { authenticateToken, requireVerification };
```

### Rate Limiting
```javascript
// middleware/rateLimit.js
const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs: windowMs,
    max: max,
    message: {
      success: false,
      message: message
    },
    standardHeaders: true,
    legacyHeaders: false
  });
};

const authLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many login attempts, please try again later'
);

const transferLimiter = createRateLimiter(
  60 * 60 * 1000, // 1 hour
  10, // 10 transfers
  'Transfer limit exceeded, please try again later'
);

module.exports = { authLimiter, transferLimiter };
```

### Input Validation
```javascript
// middleware/validation.js
const { body, validationResult } = require('express-validator');

const validateTransfer = [
  body('senderCurrency').isIn(['NGN', 'USD', 'EUR', 'GBP']),
  body('senderAmount').isFloat({ min: 1000, max: 10000000 }),
  body('recipientCurrency').isIn(['NGN', 'USD', 'EUR', 'GBP']),
  body('recipientName').isLength({ min: 2, max: 100 }),
  body('recipientBank').isLength({ min: 2, max: 100 }),
  body('recipientAccount').isLength({ min: 8, max: 20 }),
  body('recipientBankCode').isLength({ min: 3, max: 10 }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }
    next();
  }
];

module.exports = { validateTransfer };
```

## Testing Strategy

### Unit Tests
```javascript
// tests/unit/transferService.test.js
const TransferService = require('../../services/transferService');
const { mockTransaction, mockUser } = require('../mocks');

describe('TransferService', () => {
  describe('initiateTransfer', () => {
    it('should create a new transfer transaction', async () => {
      const transferData = {
        userId: mockUser.id,
        senderCurrency: 'NGN',
        senderAmount: 100000,
        recipientCurrency: 'USD',
        recipientName: 'John Doe',
        recipientBank: 'Chase Bank',
        recipientAccount: '1234567890'
      };

      const result = await TransferService.initiateTransfer(transferData);

      expect(result).toHaveProperty('transactionId');
      expect(result.status).toBe('pending');
      expect(result.senderAmount).toBe(100000);
    });

    it('should validate minimum transfer amount', async () => {
      const transferData = {
        senderAmount: 500 // Below minimum
      };

      await expect(TransferService.initiateTransfer(transferData))
        .rejects.toThrow('Minimum transfer amount is $10');
    });
  });
});
```

### Integration Tests
```javascript
// tests/integration/transferApi.test.js
const request = require('supertest');
const app = require('../../app');
const { createTestUser, createTestToken } = require('../helpers');

describe('Transfer API', () => {
  let testUser, authToken;

  beforeEach(async () => {
    testUser = await createTestUser();
    authToken = createTestToken(testUser.id);
  });

  describe('POST /api/transfers/initiate', () => {
    it('should initiate a transfer successfully', async () => {
      const transferData = {
        senderCurrency: 'NGN',
        senderAmount: 100000,
        recipientCurrency: 'USD',
        recipientName: 'John Doe',
        recipientBank: 'Chase Bank',
        recipientAccount: '1234567890',
        recipientBankCode: '021000021'
      };

      const response = await request(app)
        .post('/api/transfers/initiate')
        .set('Authorization', `Bearer ${authToken}`)
        .send(transferData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('transactionId');
      expect(response.body.data.status).toBe('pending');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/transfers/initiate')
        .send({});

      expect(response.status).toBe(401);
    });
  });
});
```

## Deployment Strategy

### Docker Configuration
```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3001

CMD ["npm", "start"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:password@db:5432/requireng
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=requireng
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test
      - run: npm run test:e2e

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to AWS
        uses: appleboy/ssh-action@v0.1.5
        with:
          host: ${{ secrets.HOST }}
          username: ${{ secrets.USERNAME }}
          key: ${{ secrets.KEY }}
          script: |
            cd /var/www/requireng
            git pull origin main
            npm ci --production
            pm2 restart requireng
```

## Monitoring and Logging

### Application Monitoring
```javascript
// utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'requireng-api' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

### Performance Monitoring
```javascript
// middleware/performance.js
const performance = require('perf_hooks').performance;

const performanceMiddleware = (req, res, next) => {
  const start = performance.now();
  
  res.on('finish', () => {
    const duration = performance.now() - start;
    logger.info('Request performance', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration.toFixed(2)}ms`
    });
  });
  
  next();
};

module.exports = performanceMiddleware;
```

This comprehensive technical implementation guide provides all the necessary details for building a robust, scalable, and secure fintech platform. Each section includes practical code examples and best practices for production deployment.
