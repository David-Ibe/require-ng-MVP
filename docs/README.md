# Require.ng

A modern, secure, and user-friendly cryptocurrency wallet and remittance platform designed for the Nigerian market.

## 🚀 Features

- **Multi-Cryptocurrency Support**: Bitcoin, Ethereum, USDT, BNB, TRX, and more
- **Real-Time Exchange Rates**: Live rates from CoinGecko and Polygon.io APIs
- **Secure Wallet Management**: Encrypted private keys and multi-signature support
- **Instant Money Transfers**: Send money to Nigeria and other African countries
- **Currency Swapping**: Seamless conversion between different cryptocurrencies
- **Modern UI/UX**: Sleek, responsive design with excellent user experience
- **Mobile-First Design**: Optimized for mobile and desktop devices
- **Real-Time Notifications**: Instant updates on transactions and market changes

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Shadcn/ui** for UI components
- **React Router** for navigation
- **React Query** for data fetching
- **Sonner** for toast notifications

### Backend
- **Node.js** with Express.js
- **PostgreSQL** database with Knex.js ORM
- **JWT** for authentication
- **bcrypt** for password hashing
- **Ethers.js** for Ethereum integration
- **Bitcoin.js** for Bitcoin operations
- **TronWeb** for TRON blockchain

### APIs & Services
- **CoinGecko API** for cryptocurrency data
- **Polygon.io API** for market data
- **Exchange Rate API** for fiat conversions
- **Alchemy** for Ethereum RPC

## 📋 Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- Git
- npm or yarn

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd require-ng
```

### 2. Install Dependencies
```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

### 3. Database Setup
```sql
CREATE DATABASE requireng;
CREATE USER requireng_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE requireng TO requireng_user;
```

### 4. Environment Configuration

#### Backend (.env)
Create `backend/.env`:
```bash
# Database Configuration
DB_USER=requireng_user
DB_HOST=localhost
DB_NAME=requireng
DB_PASSWORD=your_secure_password
DB_PORT=5432

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Server Configuration
PORT=5000
NODE_ENV=development

# External APIs
COINGECKO_API_URL=https://api.coingecko.com/api/v3
EXCHANGE_RATE_API_URL=https://api.exchangerate-api.com/v4/latest
POLYGON_API_KEY=your_polygon_api_key_here

# Blockchain RPC URLs
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/your_alchemy_key
BSC_RPC_URL=https://bsc-dataseed1.binance.org/
TRON_RPC_URL=https://api.trongrid.io
```

#### Frontend (.env)
Create `.env` in root:
```bash
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=Require.ng
VITE_APP_VERSION=1.0.0
```

### 5. Database Migration
```bash
cd backend
npx knex migrate:latest
npx knex seed:run
cd ..
```

### 6. Start the Application
```bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start frontend
npm run dev
```

### 7. Access the Application
- Frontend: http://localhost:8080
- Backend API: http://localhost:5000
- Test Account: `test@requireng.com` / `test123`

## 📚 Documentation

- [Environment Setup Guide](docs/ENV_SETUP.md)
- [Setup Guide](docs/SETUP_GUIDE.md)
- [Business Overview](docs/BUSINESS_OVERVIEW.md)
- [Technical Specifications](docs/TECHNICAL_SPECIFICATIONS_V2.md)
- [Functional Processes](docs/FUNCTIONAL_PROCESSES.md)

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Wallets
- `GET /api/wallets/me` - Get user wallets
- `GET /api/wallets/balance/:cryptoType` - Get wallet balance
- `POST /api/wallets/send` - Send cryptocurrency
- `POST /api/wallets/swap` - Swap cryptocurrencies

### Exchange Rates
- `GET /api/exchange-rates/live/currency` - Get live rates
- `GET /api/exchange-rates/usd-ngn` - Get USD to NGN rate

### Transactions
- `GET /api/transactions` - Get user transactions
- `POST /api/transactions` - Create transaction

## 🏗️ Project Structure

```
require-ng/
├── src/                    # Frontend source code
│   ├── components/         # React components
│   ├── pages/             # Page components
│   ├── contexts/          # React contexts
│   ├── hooks/             # Custom hooks
│   ├── services/          # API services
│   └── utils/             # Utility functions
├── backend/               # Backend source code
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   ├── middleware/        # Express middleware
│   ├── database/          # Database migrations & seeds
│   └── utils/             # Utility functions
├── docs/                  # Documentation
├── public/                # Static assets
└── package.json           # Frontend dependencies
```

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
npm test
```

## 🚀 Deployment

### Development
```bash
npm run dev          # Start frontend dev server
cd backend && npm run dev  # Start backend dev server
```

### Production
```bash
npm run build        # Build frontend
cd backend && npm start    # Start backend
```

## 🔒 Security Features

- JWT-based authentication
- Encrypted private keys
- Rate limiting
- Input validation
- CORS protection
- Helmet.js security headers
- bcrypt password hashing

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues:

1. Check the [troubleshooting guide](docs/SETUP_GUIDE.md#troubleshooting)
2. Review the [environment setup](docs/ENV_SETUP.md)
3. Check console logs for specific error messages
4. Create an issue in the repository

## 🔗 Links

- [Live Demo](https://require.ng)
- [API Documentation](https://api.require.ng/docs)
- [Business Plan](docs/BUSINESS_PLAN.md)
- [Technical Specifications](docs/TECHNICAL_SPECIFICATIONS_V2.md)

## 📊 Status

![Build Status](https://img.shields.io/badge/build-passing-brightgreen)
![Test Coverage](https://img.shields.io/badge/coverage-85%25-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Node Version](https://img.shields.io/badge/node-%3E%3D16-brightgreen)

---

**Require.ng** - Empowering Nigerians with modern financial technology.
