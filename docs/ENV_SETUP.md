# Environment Setup Guide

## Overview
This guide will help you set up the environment variables and configuration needed to run the Require.ng application.

## Prerequisites
- Node.js (v16 or higher)
- PostgreSQL database
- Git

## Database Setup

### 1. Install PostgreSQL
- Download and install PostgreSQL from [postgresql.org](https://www.postgresql.org/download/)
- During installation, note down the password you set for the `postgres` user

### 2. Create Database
```sql
CREATE DATABASE requireng;
CREATE USER requireng_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE requireng TO requireng_user;
```

## Environment Configuration

### 1. Backend Environment (.env)

Create a `.env` file in the `backend/` directory:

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

# Firebase Configuration (if using Firebase)
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_PRIVATE_KEY=your_firebase_private_key
FIREBASE_CLIENT_EMAIL=your_firebase_client_email
```

### 2. Frontend Environment (.env)

Create a `.env` file in the root directory:

```bash
# API Configuration
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=Require.ng
VITE_APP_VERSION=1.0.0

# Firebase Configuration (if using Firebase)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## API Keys Setup

### 1. CoinGecko API
- Visit [coingecko.com](https://www.coingecko.com/en/api)
- Sign up for a free account
- No API key required for basic usage (rate limited)

### 2. Polygon.io API (Optional)
- Visit [polygon.io](https://polygon.io/)
- Sign up for a free account
- Get your API key from the dashboard
- Add to `POLYGON_API_KEY` in backend .env

### 3. Alchemy API (Optional)
- Visit [alchemy.com](https://www.alchemy.com/)
- Sign up for a free account
- Create an Ethereum app
- Get your API key and add to `ETHEREUM_RPC_URL`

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
```bash
cd backend

# Run database migrations
npx knex migrate:latest

# Seed the database with initial data
npx knex seed:run
```

### 4. Start the Application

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

### 3. API Endpoints Test
```bash
# Test authentication
curl http://localhost:5000/api/auth/register -X POST -H "Content-Type: application/json" -d '{"email":"test@example.com","password":"test123"}'

# Test exchange rates
curl http://localhost:5000/api/exchange-rates/live/currency
```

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

## Security Notes

### Production Deployment
1. **Change Default Passwords**: Update all default passwords
2. **Use Strong JWT Secret**: Generate a strong random string for JWT_SECRET
3. **Secure Database**: Use strong database passwords
4. **HTTPS**: Always use HTTPS in production
5. **Environment Variables**: Never commit .env files to version control

### API Key Security
- Store API keys in environment variables
- Never hardcode API keys in source code
- Use different API keys for development and production
- Regularly rotate API keys

## Support

If you encounter issues during setup:

1. Check the troubleshooting section above
2. Verify all environment variables are set correctly
3. Ensure all dependencies are installed
4. Check that PostgreSQL is running and accessible
5. Review the console logs for specific error messages

For additional support, please refer to the main documentation or create an issue in the repository.
