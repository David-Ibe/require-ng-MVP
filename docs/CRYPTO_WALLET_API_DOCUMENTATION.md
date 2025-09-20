# Comprehensive Crypto Wallet Backend API Documentation

## Overview

This document describes the comprehensive crypto wallet backend API that implements all core cryptocurrency functionalities including wallet creation, sending, receiving, buying, selling, and swapping cryptocurrencies. The system is built with security-first principles and supports real blockchain transactions.

## Architecture

### Core Components

1. **Enhanced Key Management Service** - Handles secure wallet generation with encrypted seed phrases
2. **Enhanced Blockchain Service** - Manages real blockchain transactions with fallback RPC providers
3. **DEX Integration Service** - Facilitates decentralized exchange swaps
4. **Fiat On-Ramp Service** - Integrates with payment providers for fiat-to-crypto purchases
5. **Secure Logging Service** - Provides comprehensive audit logging

### Supported Blockchains

- **Ethereum** (ETH, USDT, USDC, LINK, UNI, AAVE)
- **Binance Smart Chain** (BNB, USDT, USDC)
- **Polygon** (MATIC, USDT, USDC)
- **Bitcoin** (BTC)
- **Solana** (SOL)
- **Avalanche** (AVAX)
- **Cardano** (ADA)
- **Polkadot** (DOT)
- **Tron** (TRX)
- **Stellar** (XLM)
- **Ripple** (XRP)

## API Endpoints

### Authentication

All endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### 1. Wallet Creation

#### POST /api/wallets/create

Creates a new cryptocurrency wallet with encrypted seed phrase storage.

**Request Body:**
```json
{
  "cryptoType": "BTC"
}
```

**Response:**
```json
{
  "success": true,
  "message": "BTC wallet created successfully",
  "data": {
    "id": "uuid",
    "cryptoType": "BTC",
    "address": "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
    "network": "bitcoin",
    "balance": "0",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Balance Retrieval

#### GET /api/wallets/balance/:cryptoType

Retrieves real-time on-chain balance for a specific cryptocurrency.

**Response:**
```json
{
  "success": true,
  "data": {
    "cryptoType": "BTC",
    "address": "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
    "balance": "0.5",
    "network": "bitcoin",
    "lastUpdated": "2024-01-01T00:00:00.000Z"
  }
}
```

### 3. Send Cryptocurrency

#### POST /api/transactions/send

Sends cryptocurrency from user's wallet to a recipient address.

**Request Body:**
```json
{
  "cryptoType": "ETH",
  "recipientAddress": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
  "amount": "0.1"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully sent 0.1 ETH",
  "data": {
    "txHash": "0x1234567890abcdef...",
    "from": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
    "to": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
    "amount": "0.1",
    "currency": "ETH",
    "network": "ethereum",
    "blockNumber": 12345678,
    "gasUsed": "21000",
    "explorerUrl": "https://etherscan.io/tx/0x1234567890abcdef...",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. Transaction History

#### GET /api/transactions/history/:cryptoType

Retrieves transaction history for a specific cryptocurrency.

**Query Parameters:**
- `limit` (optional): Number of transactions to return (default: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "cryptoType": "ETH",
    "walletAddress": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
    "transactions": [
      {
        "id": "uuid",
        "type": "send",
        "amount": "0.1",
        "currency": "ETH",
        "recipient_address": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
        "sender_address": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
        "transaction_hash": "0x1234567890abcdef...",
        "status": "completed",
        "blockchainStatus": {
          "status": "confirmed",
          "confirmations": 12
        },
        "explorerUrl": "https://etherscan.io/tx/0x1234567890abcdef...",
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "totalCount": 1
  }
}
```

### 5. DEX Swap

#### POST /api/dex/swap

Facilitates crypto-to-crypto swaps via decentralized exchanges.

**Request Body:**
```json
{
  "fromCurrency": "ETH",
  "toCurrency": "USDT",
  "amount": "0.1"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully swapped 0.1 ETH to 250.5 USDT",
  "data": {
    "txHash": "0x1234567890abcdef...",
    "fromToken": "ETH",
    "toToken": "USDT",
    "inputAmount": "0.1",
    "outputAmount": "250.5",
    "dex": "uniswap",
    "network": "ethereum",
    "explorerUrl": "https://etherscan.io/tx/0x1234567890abcdef...",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "quote": {
      "inputAmount": "0.1",
      "outputAmount": "250.5",
      "exchangeRate": "2505",
      "priceImpact": "0.01",
      "fees": {
        "providerFee": "0.3%",
        "networkFee": "0.001",
        "totalFee": "0.301%"
      }
    }
  }
}
```

### 6. Fiat to Crypto Purchase

#### POST /api/fiat/buy-crypto

Initiates crypto purchase using fiat currency via payment providers.

**Request Body:**
```json
{
  "cryptoType": "BTC",
  "fiatAmount": "100",
  "fiatCurrency": "USD",
  "paymentMethod": "card",
  "userInfo": {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890",
    "country": "US",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "postalCode": "10001"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Purchase initiated successfully",
  "data": {
    "orderId": "order_123456",
    "provider": "transak",
    "paymentUrl": "https://global.transak.com/order/123456",
    "widgetUrl": "https://global.transak.com?orderId=123456",
    "cryptoType": "BTC",
    "fiatAmount": "100",
    "fiatCurrency": "USD",
    "estimatedCryptoAmount": "0.0025",
    "exchangeRate": "40000",
    "fees": {
      "providerFee": "2.99",
      "networkFee": "0.0001",
      "totalFee": "3.09"
    },
    "expiresAt": "2024-01-01T01:00:00.000Z",
    "status": "pending_payment"
  }
}
```

### 7. Purchase Status Check

#### GET /api/fiat/purchase-status/:orderId

Checks the status of a fiat purchase order.

**Response:**
```json
{
  "success": true,
  "data": {
    "orderId": "order_123456",
    "status": "completed",
    "cryptoAmount": "0.0025",
    "fiatAmount": "100",
    "transactionHash": "0x1234567890abcdef...",
    "completedAt": "2024-01-01T00:30:00.000Z"
  }
}
```

### 8. Gas Fee Estimation

#### GET /api/wallets/gas-estimate/:cryptoType/:to/:amount

Estimates gas fees for a transaction.

**Response:**
```json
{
  "success": true,
  "data": {
    "cryptoType": "ETH",
    "fromAddress": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
    "toAddress": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
    "amount": "0.1",
    "gasEstimate": "21000",
    "gasPrice": "20000000000",
    "estimatedFee": "0.00042",
    "network": "ethereum"
  }
}
```

### 9. Supported Cryptocurrencies

#### GET /api/wallets/supported-cryptos

Returns list of supported cryptocurrencies.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "symbol": "BTC",
      "network": "bitcoin",
      "coinType": 0,
      "decimals": 8
    },
    {
      "symbol": "ETH",
      "network": "ethereum",
      "coinType": 60,
      "decimals": 18
    }
  ]
}
```

## Security Features

### 1. Key Management
- **Encrypted Seed Phrases**: All seed phrases are encrypted using AES-256-GCM
- **No Private Key Storage**: Private keys are derived on-demand from encrypted seed phrases
- **BIP39/BIP44 Compliance**: Uses industry-standard wallet derivation paths
- **Secure Random Generation**: Cryptographically secure random number generation

### 2. Transaction Security
- **Input Validation**: Comprehensive input sanitization and validation
- **Balance Verification**: Real-time balance checking before transactions
- **Address Validation**: Cryptocurrency-specific address validation
- **Gas Estimation**: Accurate gas fee estimation to prevent failed transactions

### 3. Error Handling
- **Comprehensive Error Messages**: Detailed error messages for debugging
- **Fallback RPC Providers**: Multiple RPC endpoints for reliability
- **Transaction Monitoring**: Real-time transaction status monitoring
- **Audit Logging**: Complete audit trail of all operations

## Environment Configuration

### Required Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/crypto_wallet

# Encryption
ENCRYPTION_SECRET=your-32-character-encryption-key-here

# Blockchain RPC URLs
ETHEREUM_RPC_URL=https://eth.llamarpc.com
BSC_RPC_URL=https://bsc.publicnode.com
POLYGON_RPC_URL=https://polygon.llamarpc.com
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com

# Payment Providers
TRANSAK_API_KEY=your-transak-api-key
TRANSAK_SECRET_KEY=your-transak-secret-key
MOONPAY_API_KEY=your-moonpay-api-key
MOONPAY_SECRET_KEY=your-moonpay-secret-key
RAMP_API_KEY=your-ramp-api-key
RAMP_SECRET_KEY=your-ramp-secret-key

# Frontend
FRONTEND_URL=http://localhost:3000
```

## Database Schema

### Wallets Table
```sql
CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  crypto_type VARCHAR(10) NOT NULL,
  blockchain_network VARCHAR(50),
  wallet_address VARCHAR(255),
  encrypted_seed_phrase TEXT,
  derivation_path VARCHAR(100),
  public_key VARCHAR(255),
  balance DECIMAL(20, 8) DEFAULT 0,
  wallet_type ENUM('naira', 'crypto') NOT NULL,
  currency VARCHAR(10) NOT NULL,
  status ENUM('active', 'suspended', 'closed') DEFAULT 'active',
  is_permanent BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, crypto_type, wallet_type)
);
```

### Crypto Transactions Table
```sql
CREATE TABLE crypto_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  wallet_id UUID REFERENCES wallets(id) ON DELETE CASCADE,
  type ENUM('send', 'receive', 'swap', 'deposit', 'withdrawal') NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  currency VARCHAR(10) NOT NULL,
  recipient_address VARCHAR(255),
  sender_address VARCHAR(255),
  transaction_hash VARCHAR(255),
  swap_to_currency VARCHAR(10),
  swap_rate DECIMAL(20, 8),
  swap_fee DECIMAL(20, 8),
  swap_result DECIMAL(20, 8),
  status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Testing

### Test Endpoints

The API includes comprehensive error handling and validation. Test with various scenarios:

1. **Invalid Input**: Test with missing or invalid parameters
2. **Insufficient Balance**: Test transactions with insufficient funds
3. **Invalid Addresses**: Test with invalid cryptocurrency addresses
4. **Network Failures**: Test with network connectivity issues
5. **Rate Limiting**: Test API rate limiting functionality

### Example Test Cases

```bash
# Test wallet creation
curl -X POST http://localhost:5000/api/wallets/create \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"cryptoType": "ETH"}'

# Test balance retrieval
curl -X GET http://localhost:5000/api/wallets/balance/ETH \
  -H "Authorization: Bearer <token>"

# Test transaction sending
curl -X POST http://localhost:5000/api/transactions/send \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "cryptoType": "ETH",
    "recipientAddress": "0x742d35Cc6634C0532925a3b8D5C9E5e0c2F3C4e8",
    "amount": "0.1"
  }'
```

## Production Deployment

### Security Considerations

1. **Environment Variables**: Store all sensitive data in environment variables
2. **Database Security**: Use encrypted connections and proper access controls
3. **API Rate Limiting**: Implement rate limiting to prevent abuse
4. **Monitoring**: Set up comprehensive monitoring and alerting
5. **Backup**: Regular database backups and disaster recovery procedures

### Performance Optimization

1. **Connection Pooling**: Use database connection pooling
2. **Caching**: Implement Redis caching for frequently accessed data
3. **Load Balancing**: Use load balancers for high availability
4. **CDN**: Use CDN for static assets and API responses

## Support

For technical support or questions about the API, please refer to the comprehensive error messages returned by the API or contact the development team.

## Changelog

### Version 1.0.0
- Initial release with comprehensive crypto wallet functionality
- Support for multiple blockchain networks
- DEX integration for swaps
- Fiat on-ramp integration
- Secure key management with encrypted seed phrases
- Real-time blockchain monitoring
- Comprehensive error handling and logging
