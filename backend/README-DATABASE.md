# Require.ng Database Setup Guide

## PostgreSQL Installation

### Windows
1. Download PostgreSQL from: https://www.postgresql.org/download/windows/
2. Run the installer and follow the setup wizard
3. Remember the password you set for the `postgres` user
4. Add PostgreSQL to your PATH environment variable

### macOS
```bash
# Using Homebrew
brew install postgresql
brew services start postgresql
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

## Database Setup

### 1. Install Dependencies
```bash
npm install pg bcryptjs jsonwebtoken express-validator
```

### 2. Set Environment Variables
Create a `.env` file in the backend directory:
```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=requireng
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=your-super-secret-jwt-key
```

### 3. Initialize Database
```bash
# Run the database initialization script
node src/config/init-db.js
```

### 4. Start the Server
```bash
node server.js
```

## Database Schema

The database includes the following tables:

- **users** - User accounts and authentication
- **bank_accounts** - User bank account information
- **crypto_transactions** - Require Trade transactions
- **money_transfers** - Require Pay transfers
- **exchange_rates** - Currency exchange rates
- **audit_logs** - System audit trail

## Features

- ✅ **Password Hashing** - bcrypt with 12 salt rounds
- ✅ **JWT Authentication** - Secure token-based auth
- ✅ **Input Validation** - Express-validator for data validation
- ✅ **ACID Compliance** - PostgreSQL ensures data integrity
- ✅ **Connection Pooling** - Efficient database connections
- ✅ **Audit Logging** - Track all user activities
- ✅ **UUID Primary Keys** - Secure, non-sequential IDs

## Testing

### Test Database Connection
```bash
curl http://localhost:5000/health
```

### Test User Registration
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@require.ng",
    "password": "test123456",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### Test User Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@require.ng",
    "password": "test123456"
  }'
```

## Production Considerations

1. **Change JWT Secret** - Use a strong, unique secret
2. **Database Security** - Use strong passwords and SSL connections
3. **Backup Strategy** - Implement regular database backups
4. **Monitoring** - Set up database monitoring and alerts
5. **Connection Limits** - Configure appropriate connection pool sizes
