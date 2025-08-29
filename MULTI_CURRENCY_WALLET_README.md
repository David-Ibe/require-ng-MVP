# Require.ng Multi-Currency Digital Wallet

A secure, professional, and fully functional multi-currency digital wallet for the Require.ng platform. This wallet supports both local fiat currency (NGN) and multiple cryptocurrencies across different blockchain networks.

## 🚀 Features

### Supported Cryptocurrencies & Networks

The wallet supports the following cryptocurrencies across 4 major networks:

| Cryptocurrency | Networks | Symbol | Icon |
|----------------|----------|--------|------|
| **Bitcoin** | Bitcoin | BTC | ₿ |
| **Ethereum** | Ethereum | ETH | Ξ |
| **TRON** | TRON | TRX | ⚡ |
| **Binance Coin** | BSC | BNB | B |
| **USD Coin** | Ethereum, BSC, TRON, Bitcoin | USDC | ₵ |

### Core Functionality

- **Multi-Network Support**: Each cryptocurrency can be used across multiple blockchain networks
- **Real-Time Balances**: Live balance updates from blockchain networks
- **Send & Receive**: Secure cryptocurrency transactions
- **Swap Functionality**: Cross-network cryptocurrency swaps
- **Money Transfer**: International fiat currency transfers
- **Crypto-to-Fiat**: Sell cryptocurrencies for local currency
- **QR Code Generation**: Easy address sharing via QR codes
- **Transaction History**: Complete transaction tracking
- **Security**: Encrypted private key storage

## 🏗️ Architecture

### Three-Tier Architecture

1. **Frontend (React + TypeScript)**
   - Modern React with functional components and hooks
   - Tailwind CSS for responsive design
   - Real-time updates via Firebase Firestore
   - Secure API communication with Axios

2. **Backend (Node.js)**
   - Express.js REST API
   - Secure private key management
   - Blockchain integration (Ethereum, BSC, TRON, Bitcoin)
   - Real-time exchange rates
   - Transaction processing and validation

3. **Blockchain Networks**
   - Ethereum Mainnet
   - Binance Smart Chain (BSC)
   - TRON Network
   - Bitcoin Network

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **React Router** for navigation
- **Axios** for API communication
- **Firebase** for authentication and real-time data
- **React Query** for state management

### Backend
- **Node.js** with Express.js
- **Ethers.js** for Ethereum/BSC integration
- **Bitcoin.js** for Bitcoin integration
- **TronWeb** for TRON integration
- **Knex.js** for database operations
- **PostgreSQL** for data storage
- **JWT** for authentication
- **Winston** for logging

### Blockchain Integration
- **Ethereum RPC** (Alchemy/Infura)
- **BSC RPC** (Binance)
- **TRON API** (TronGrid)
- **Bitcoin API** (Blockstream)

## 📁 Project Structure

```
require-ng/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── wallets.js
│   │   ├── swap.js
│   │   ├── crypto.js
│   │   └── transactions.js
│   ├── services/
│   │   ├── walletService.js
│   │   ├── swapService.js
│   │   └── exchange-rates.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   └── server.js
├── src/
│   ├── components/
│   │   ├── DigitalWallet.tsx
│   │   ├── ReceiveCrypto.tsx
│   │   └── ui/
│   ├── pages/
│   │   ├── Wallet.tsx
│   │   └── Dashboard.tsx
│   ├── services/
│   │   └── api.ts
│   └── contexts/
│       ├── AuthContext.tsx
│       └── RealTimeRatesContext.tsx
└── docs/
```

## 🔧 Installation & Setup

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- npm or yarn

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd require-ng
   ```

2. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Environment Configuration**
   Create `.env` file in the backend directory:
   ```env
   # Database
   DATABASE_URL=postgresql://username:password@localhost:5432/requireng
   
   # JWT
   JWT_SECRET=your-jwt-secret-key
   
   # Encryption
   ENCRYPTION_SECRET=your-encryption-secret
   
   # Blockchain RPC URLs
   ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/your-api-key
   BSC_RPC_URL=https://bsc-dataseed1.binance.org/
   
   # Firebase
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_PRIVATE_KEY=your-private-key
   FIREBASE_CLIENT_EMAIL=your-client-email
   
   # API Keys
   COINGECKO_API_KEY=your-coingecko-api-key
   ```

4. **Database Setup**
   ```bash
   npm run migrate
   npm run seed
   ```

5. **Start the server**
   ```bash
   npm run dev
   ```

### Frontend Setup

1. **Install dependencies**
   ```bash
   cd ../
   npm install
   ```

2. **Environment Configuration**
   Create `.env` file in the root directory:
   ```env
   VITE_API_URL=http://localhost:5000
   VITE_FIREBASE_API_KEY=your-firebase-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

## 🔐 Security Features

### Private Key Management
- **Encryption**: All private keys are encrypted using AES-256-CBC
- **User-specific**: Each user's keys are encrypted with their unique identifier
- **Backend-only**: Private keys never leave the backend server
- **Secure storage**: Encrypted keys stored in PostgreSQL database

### Authentication & Authorization
- **JWT Tokens**: Secure token-based authentication
- **Email Verification**: Required for sensitive operations
- **Rate Limiting**: API rate limiting to prevent abuse
- **Input Validation**: Comprehensive input validation and sanitization

### Transaction Security
- **Address Validation**: All addresses validated before transactions
- **Balance Verification**: Real-time balance checks
- **Transaction Signing**: Secure transaction signing on backend
- **Audit Trail**: Complete transaction logging

## 💰 Supported Operations

### Send Cryptocurrency
- Send any supported cryptocurrency to any valid address
- Real-time balance validation
- Transaction confirmation and tracking
- Support for all 4 networks (Bitcoin, Ethereum, TRON, BSC)

### Receive Cryptocurrency
- Generate QR codes for wallet addresses
- Display wallet addresses for each cryptocurrency
- Support for multiple networks per cryptocurrency
- Real-time balance updates

### Swap Cryptocurrencies
- Cross-network swaps between all supported cryptocurrencies
- Real-time exchange rates from CoinGecko API
- Transparent fee structure (0.25% fee)
- Minimum and maximum swap limits
- Estimated processing times

### Money Transfer
- International money transfers
- Support for NGN, USD, EUR, GBP
- Real-time exchange rates
- Multiple payment methods
- Recipient bank account integration

### Sell Cryptocurrency
- Convert cryptocurrencies to local currency (NGN)
- Direct bank account deposits
- Real-time pricing
- Multiple network support

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/verify-email` - Email verification

### Wallets
- `GET /api/wallets/me` - Get user wallets
- `POST /api/wallets/create` - Create new wallet
- `GET /api/wallets/balance/:cryptoType` - Get wallet balance
- `POST /api/wallets/send` - Send cryptocurrency
- `GET /api/wallets/supported-cryptos` - Get supported cryptocurrencies

### Swaps
- `GET /api/swap/rate/:fromCurrency/:toCurrency` - Get swap rate
- `POST /api/swap/calculate` - Calculate swap details
- `POST /api/swap/execute` - Execute swap
- `GET /api/swap/history` - Get swap history
- `GET /api/swap/pairs` - Get supported swap pairs

### Exchange Rates
- `GET /api/exchange-rates` - Get real-time rates
- `GET /api/crypto/prices` - Get cryptocurrency prices

## 🔄 Real-Time Data Flow

1. **User Action**: User initiates transaction (send, swap, etc.)
2. **Frontend Request**: Frontend sends secure API request to backend
3. **Backend Processing**: Backend validates, signs, and broadcasts transaction
4. **Blockchain Confirmation**: Transaction confirmed on blockchain
5. **Database Update**: Backend updates user balances and transaction history
6. **Real-Time Update**: Firebase Firestore triggers frontend update
7. **UI Refresh**: User sees updated balances and transaction status

## 🚀 Deployment

### Production Environment Variables
```env
NODE_ENV=production
PORT=5000
DATABASE_URL=your-production-database-url
JWT_SECRET=your-production-jwt-secret
ENCRYPTION_SECRET=your-production-encryption-secret
ETHEREUM_RPC_URL=your-production-ethereum-rpc
BSC_RPC_URL=your-production-bsc-rpc
FIREBASE_PROJECT_ID=your-production-firebase-project
```

### Docker Deployment
```bash
# Build the application
docker build -t requireng-wallet .

# Run the container
docker run -p 5000:5000 --env-file .env requireng-wallet
```

## 📈 Performance & Scalability

### Optimization Features
- **Connection Pooling**: Database connection pooling for high concurrency
- **Caching**: Redis caching for exchange rates and frequently accessed data
- **Rate Limiting**: API rate limiting to prevent abuse
- **Load Balancing**: Horizontal scaling support
- **CDN**: Static asset delivery via CDN

### Monitoring
- **Logging**: Comprehensive logging with Winston
- **Error Tracking**: Error monitoring and alerting
- **Performance Metrics**: API response time monitoring
- **Health Checks**: Application health monitoring

## 🔧 Development

### Running Tests
```bash
# Backend tests
cd backend
npm test

# Frontend tests
npm test
```

### Code Quality
```bash
# Linting
npm run lint

# Type checking
npm run type-check
```

### Database Migrations
```bash
# Create migration
npm run migrate:make migration_name

# Run migrations
npm run migrate

# Rollback
npm run migrate:rollback
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Email: support@require.ng
- Documentation: [docs.require.ng](https://docs.require.ng)
- Issues: [GitHub Issues](https://github.com/requireng/wallet/issues)

## 🔮 Roadmap

### Phase 1 (Current)
- ✅ Multi-currency wallet support
- ✅ Cross-network swaps
- ✅ Real-time balance updates
- ✅ Secure private key management

### Phase 2 (Next)
- 🔄 DeFi integration (yield farming, staking)
- 🔄 NFT support
- 🔄 Advanced trading features
- 🔄 Mobile app development

### Phase 3 (Future)
- 🔄 Layer 2 scaling solutions
- 🔄 Cross-chain bridges
- 🔄 Institutional features
- 🔄 Advanced analytics

---

**Built with ❤️ for the Require.ng community**
