# RequireNG Technical Implementation Guide - Part 1: Architecture & Database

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

### Technology Stack

#### Frontend Stack
- **Framework**: React 18.2+ with TypeScript 5.0+
- **Build Tool**: Vite 5.0+ for fast development
- **Styling**: Tailwind CSS 3.3+ with custom design system
- **UI Components**: Shadcn/ui + Radix UI
- **State Management**: React Query 5.0+ + Context API
- **Routing**: React Router 6.8+
- **Notifications**: Sonner for toast notifications
- **Animations**: Framer Motion

#### Backend Stack
- **Runtime**: Node.js 18.17+ LTS
- **Framework**: Express.js 4.18+
- **Database**: PostgreSQL 15+ with Knex.js ORM
- **Caching**: Redis 7.0+ for sessions and caching
- **Authentication**: JWT with bcrypt for password hashing
- **Security**: Helmet for security headers
- **Testing**: Jest + Supertest
- **Documentation**: Swagger/OpenAPI

#### Infrastructure
- **Cloud Platform**: AWS/Azure for scalability
- **CDN**: Cloudflare for global performance
- **Monitoring**: DataDog/New Relic
- **Security**: SSL/TLS, encryption at rest
- **Backup**: Automated daily backups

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

-- Indexes for performance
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

-- Indexes for performance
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

## Database Migrations

### Using Knex.js for Migrations
```javascript
// migrations/001_create_users_table.js
exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('email', 255).unique().notNullable();
    table.string('phone', 20).unique().notNullable();
    table.string('password_hash', 255).notNullable();
    table.string('first_name', 100).notNullable();
    table.string('last_name', 100).notNullable();
    table.date('date_of_birth');
    table.string('nationality', 50);
    table.string('bvn', 11).unique();
    table.enum('kyc_status', ['pending', 'verified', 'rejected']).defaultTo('pending');
    table.timestamp('kyc_verified_at');
    table.boolean('is_active').defaultTo(true);
    table.boolean('is_verified').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index('email');
    table.index('phone');
    table.index('bvn');
    table.index('kyc_status');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('users');
};
```

### Database Seeding
```javascript
// seeds/001_payment_processors.js
exports.seed = function(knex) {
  return knex('payment_processors').del()
    .then(function () {
      return knex('payment_processors').insert([
        {
          name: 'Paystack',
          type: 'local',
          supported_currencies: ['NGN'],
          api_credentials: {
            secret_key: process.env.PAYSTACK_SECRET_KEY,
            public_key: process.env.PAYSTACK_PUBLIC_KEY
          },
          is_active: true,
          priority: 1
        },
        {
          name: 'Flutterwave',
          type: 'local',
          supported_currencies: ['NGN', 'USD', 'EUR', 'GBP'],
          api_credentials: {
            secret_key: process.env.FLUTTERWAVE_SECRET_KEY,
            public_key: process.env.FLUTTERWAVE_PUBLIC_KEY
          },
          is_active: true,
          priority: 2
        },
        {
          name: 'Wise',
          type: 'international',
          supported_currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD'],
          api_credentials: {
            api_token: process.env.WISE_API_TOKEN
          },
          is_active: true,
          priority: 3
        }
      ]);
    });
};
```

## Environment Configuration

### Environment Variables
```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/requireng
REDIS_URL=redis://localhost:6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d

# Payment Processors
PAYSTACK_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
PAYSTACK_PUBLIC_KEY=pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FLUTTERWAVE_SECRET_KEY=FLWSECK_TEST_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FLUTTERWAVE_PUBLIC_KEY=FLWPUBK_TEST_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WISE_API_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# KYC Services
YOUVERIFY_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SMILE_IDENTITY_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Security
ENCRYPTION_KEY=your-32-character-encryption-key
WEBHOOK_SECRET=your-webhook-secret-key

# Application
NODE_ENV=development
PORT=3001
BASE_URL=http://localhost:3001
FRONTEND_URL=http://localhost:8080

# Monitoring
DATADOG_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
NEW_RELIC_LICENSE_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Configuration Management
```javascript
// config/database.js
const knex = require('knex');

const config = {
  development: {
    client: 'postgresql',
    connection: process.env.DATABASE_URL,
    migrations: {
      directory: './migrations'
    },
    seeds: {
      directory: './seeds'
    }
  },
  production: {
    client: 'postgresql',
    connection: process.env.DATABASE_URL,
    migrations: {
      directory: './migrations'
    },
    pool: {
      min: 2,
      max: 10
    }
  }
};

module.exports = config;
```

This completes Part 1 of the technical implementation guide, covering system architecture and database design. The next parts will cover API design, payment processor integration, security implementation, and deployment strategies.
