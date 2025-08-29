# Require.ng Setup Guide

## Quick Start

This guide will help you set up and run the Require.ng application on your local machine.

## Prerequisites

- **Node.js** (v16 or higher)
- **PostgreSQL** (v12 or higher)
- **Git**
- **npm** or **yarn**

## Installation Steps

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

#### Install PostgreSQL
- Download from [postgresql.org](https://www.postgresql.org/download/)
- Install with default settings
- Note down the password you set for the `postgres` user

#### Create Database
```sql
CREATE DATABASE requireng;
CREATE USER requireng_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE requireng TO requireng_user;
```

### 4. Environment Configuration

#### Backend Environment
Create `backend/.env` file:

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

#### Frontend Environment
Create `.env` file in the root directory:

```bash
# API Configuration
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=Require.ng
VITE_APP_VERSION=1.0.0
```

### 5. Database Migration

```bash
cd backend

# Run database migrations
npx knex migrate:latest

# Seed the database with initial data
npx knex seed:run

cd ..
```

### 6. Start the Application

#### Development Mode
```bash
# Terminal 1: Start backend server
cd backend
npm run dev

# Terminal 2: Start frontend development server
npm run dev
```

#### Production Mode
```bash
# Build frontend
npm run build

# Start backend
cd backend
npm start
```

## Verification

### 1. Backend Health Check
```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "Require.ng API"
}
```

### 2. Frontend Access
- Open your browser and navigate to `http://localhost:8080`
- You should see the Require.ng application

### 3. Test User Account
The database is seeded with a test account:
- **Email**: `test@requireng.com`
- **Password**: `test123`

## API Endpoints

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

## Troubleshooting

### Common Issues

#### 1. Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
**Solution:**
- Ensure PostgreSQL is running
- Check database credentials in `.env`
- Verify database exists

#### 2. Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:**
- Kill existing processes: `npx kill-port 5000`
- Or change PORT in `.env`

#### 3. Module Not Found Errors
```
Error: Cannot find module 'express'
```
**Solution:**
- Run `npm install` in the backend directory
- Check `package.json` for missing dependencies

#### 4. CORS Errors
```
Access to fetch at 'http://localhost:5000/api/...' from origin 'http://localhost:8080' has been blocked by CORS policy
```
**Solution:**
- Ensure backend CORS configuration includes frontend URL
- Check that both servers are running

### Environment Variables Checklist

#### Backend (.env)
- [ ] `DB_USER` - Database username
- [ ] `DB_HOST` - Database host (usually localhost)
- [ ] `DB_NAME` - Database name
- [ ] `DB_PASSWORD` - Database password
- [ ] `DB_PORT` - Database port (usually 5432)
- [ ] `JWT_SECRET` - Secret key for JWT tokens
- [ ] `PORT` - Backend server port (usually 5000)
- [ ] `NODE_ENV` - Environment (development/production)

#### Frontend (.env)
- [ ] `VITE_API_BASE_URL` - Backend API URL
- [ ] `VITE_APP_NAME` - Application name
- [ ] `VITE_APP_VERSION` - Application version

## Development Workflow

### 1. Making Changes
- Frontend changes are in the `src/` directory
- Backend changes are in the `backend/` directory
- Both servers support hot reloading in development

### 2. Database Changes
```bash
cd backend

# Create a new migration
npx knex migrate:make migration_name

# Run migrations
npx knex migrate:latest

# Rollback migrations
npx knex migrate:rollback
```

### 3. Testing
```bash
# Backend tests
cd backend
npm test

# Frontend tests
npm test
```

## Production Deployment

### 1. Environment Variables
- Update all environment variables for production
- Use strong passwords and secrets
- Enable HTTPS

### 2. Database
- Use a production PostgreSQL instance
- Set up proper backups
- Configure connection pooling

### 3. Security
- Change default passwords
- Use strong JWT secrets
- Enable rate limiting
- Set up proper CORS policies

## Support

If you encounter issues:

1. Check the troubleshooting section above
2. Verify all environment variables are set correctly
3. Ensure all dependencies are installed
4. Check that PostgreSQL is running and accessible
5. Review the console logs for specific error messages

For additional support, please refer to the main documentation or create an issue in the repository.
