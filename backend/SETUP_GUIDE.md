# RequireNG Backend Setup Guide

This guide will walk you through setting up the RequireNG backend infrastructure from scratch.

## 📋 Prerequisites Checklist

Before starting, ensure you have access to:

- [ ] Ubuntu 20.04+ server or local development machine
- [ ] Domain name with SSL certificate capability
- [ ] Nigerian business registration (for production payment gateways)
- [ ] Bank account for settlement (GTBank, First Bank, Access Bank recommended)

## 🏗️ Infrastructure Setup

### 1. Server Preparation

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version  # Should be v18+
npm --version   # Should be v8+

# Install PM2 for process management
sudo npm install -g pm2

# Install build tools
sudo apt-get install -y build-essential
```

### 2. Database Setup (PostgreSQL)

```bash
# Install PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql

-- In PostgreSQL shell:
CREATE DATABASE requireng_db;
CREATE USER requireng_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE requireng_db TO requireng_user;
ALTER USER requireng_user CREATEDB;
\q
```

### 3. Redis Setup (Session Storage)

```bash
# Install Redis
sudo apt-get install -y redis-server

# Configure Redis
sudo nano /etc/redis/redis.conf

# Add these configurations:
# maxmemory 256mb
# maxmemory-policy allkeys-lru
# requirepass your_redis_password

# Start Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Test Redis
redis-cli ping  # Should return PONG
```

## 🔧 Application Setup

### 1. Clone and Install Dependencies

```bash
# Clone repository
git clone https://github.com/your-org/requireng-backend.git
cd requireng-backend

# Install dependencies
npm install

# Install global tools
npm install -g knex
```

### 2. Environment Configuration

```bash
# Copy environment template
cp env.example .env

# Edit environment file
nano .env
```

### Required Environment Variables

#### Core Application Settings
```bash
# Server Configuration
PORT=3001
NODE_ENV=production
FRONTEND_URL=https://requireng.com

# Database Configuration
DATABASE_URL=postgresql://requireng_user:your_secure_password@localhost:5432/requireng_db
DB_HOST=localhost
DB_PORT=5432
DB_NAME=requireng_db
DB_USER=requireng_user
DB_PASSWORD=your_secure_password

# Security
JWT_SECRET=generate_strong_32_character_secret_key_here
JWT_REFRESH_SECRET=generate_another_32_character_secret_here
ENCRYPTION_KEY=your_32_character_encryption_key_here
```

#### Payment Gateway Configuration

**Paystack Setup:**
1. Visit [Paystack Dashboard](https://dashboard.paystack.com)
2. Complete business verification
3. Get your API keys from Settings > API Keys & Webhooks

```bash
# Paystack Configuration
PAYSTACK_SECRET_KEY=sk_live_your_secret_key  # Use sk_test_ for testing
PAYSTACK_PUBLIC_KEY=pk_live_your_public_key  # Use pk_test_ for testing
```

**Flutterwave Setup:**
1. Visit [Flutterwave Dashboard](https://dashboard.flutterwave.com)
2. Complete business verification
3. Get your API keys from Settings > API

```bash
# Flutterwave Configuration
FLUTTERWAVE_SECRET_KEY=FLWSECK-your_secret_key
FLUTTERWAVE_PUBLIC_KEY=FLWPUBK-your_public_key
```

#### Crypto Exchange Configuration

**Binance Setup:**
1. Create Binance account and complete verification
2. Enable API access in Security settings
3. Create API key with Spot Trading permissions

```bash
# Binance Configuration
BINANCE_API_KEY=your_binance_api_key
BINANCE_SECRET_KEY=your_binance_secret_key
```

**Coinbase Pro Setup:**
1. Create Coinbase Pro account
2. Complete institutional verification
3. Generate API credentials

```bash
# Coinbase Configuration
COINBASE_API_KEY=your_coinbase_api_key
COINBASE_SECRET=your_coinbase_secret
COINBASE_PASSPHRASE=your_coinbase_passphrase
```

#### Blockchain Configuration

```bash
# TRON Network (for TRC20 USDT transfers)
TRON_NETWORK_URL=https://api.trongrid.io
TRON_PRIVATE_KEY=your_main_tron_wallet_private_key
USDT_CONTRACT_ADDRESS_TRC20=TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t

# Ethereum Network (for ERC20 USDT transfers)
ETHEREUM_NETWORK_URL=https://mainnet.infura.io/v3/your_infura_project_id
ETHEREUM_PRIVATE_KEY=your_main_ethereum_wallet_private_key
USDT_CONTRACT_ADDRESS_ERC20=0xdac17f958d2ee523a2206206994597c13d831ec7
```

#### KYC Provider Configuration

**Youverify Setup:**
1. Visit [Youverify](https://youverify.co)
2. Sign up for business account
3. Complete onboarding process
4. Get API key from dashboard

```bash
# Youverify Configuration
YOUVERIFY_API_KEY=your_youverify_api_key
```

#### File Storage Configuration

**Cloudinary Setup:**
1. Create account at [Cloudinary](https://cloudinary.com)
2. Get credentials from dashboard

```bash
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

#### Additional Services

```bash
# Email Service (SendGrid)
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=noreply@requireng.com

# SMS Service (Termii)
TERMII_API_KEY=your_termii_api_key

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
LOG_LEVEL=info
SENTRY_DSN=your_sentry_dsn

# Admin Configuration
ADMIN_EMAIL=admin@requireng.com
ADMIN_PHONE=+2348000000000

# Transaction Limits (in kobo for NGN)
MIN_TRANSFER_AMOUNT=100000     # ₦1,000
MAX_TRANSFER_AMOUNT=500000000  # ₦5,000,000
DAILY_TRANSFER_LIMIT=1000000000 # ₦10,000,000
```

### 3. Database Migration and Seeding

```bash
# Run database migrations
npm run migrate

# Optional: Seed database with initial data
npm run seed

# Verify database setup
psql $DATABASE_URL -c "SELECT table_name FROM information_schema.tables WHERE table_schema='public';"
```

### 4. SSL Certificate Setup (Production)

```bash
# Install Certbot
sudo apt-get install -y certbot

# Get SSL certificate
sudo certbot certonly --standalone -d api.requireng.com

# Set up auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 5. Nginx Configuration (Production)

```bash
# Install Nginx
sudo apt-get install -y nginx

# Create configuration file
sudo nano /etc/nginx/sites-available/requireng-api
```

```nginx
server {
    listen 80;
    server_name api.requireng.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.requireng.com;

    ssl_certificate /etc/letsencrypt/live/api.requireng.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.requireng.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req zone=api burst=20 nodelay;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeout settings
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Health check endpoint
    location /health {
        access_log off;
        proxy_pass http://localhost:3001/health;
    }

    # File upload limit
    client_max_body_size 10M;
}
```

```bash
# Enable site and restart Nginx
sudo ln -s /etc/nginx/sites-available/requireng-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 🚀 Application Deployment

### 1. Production Build

```bash
# Install production dependencies only
npm ci --only=production

# Run tests (optional)
npm test

# Start application with PM2
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save
pm2 startup
```

### 2. PM2 Configuration

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'requireng-api',
      script: 'server.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development'
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      log_file: './logs/combined.log',
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '1G',
      node_args: '--max-old-space-size=1024'
    }
  ]
};
```

### 3. Monitoring Setup

```bash
# Install monitoring tools
pm2 install pm2-server-monit

# Set up log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
pm2 set pm2-logrotate:compress true
```

## 🔒 Security Hardening

### 1. Firewall Configuration

```bash
# Install UFW
sudo apt-get install -y ufw

# Configure firewall rules
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable
```

### 2. Fail2Ban Setup

```bash
# Install Fail2Ban
sudo apt-get install -y fail2ban

# Configure Fail2Ban
sudo nano /etc/fail2ban/jail.local
```

```ini
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true

[nginx-http-auth]
enabled = true

[nginx-limit-req]
enabled = true
filter = nginx-limit-req
action = iptables-multiport[name=ReqLimit, port="http,https", protocol=tcp]
logpath = /var/log/nginx/error.log
findtime = 600
bantime = 7200
maxretry = 10
```

### 3. System Updates

```bash
# Set up automatic security updates
sudo apt-get install -y unattended-upgrades

# Configure automatic updates
sudo nano /etc/apt/apt.conf.d/20auto-upgrades
```

```
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
```

## 🧪 Testing the Setup

### 1. Health Check

```bash
# Test application health
curl https://api.requireng.com/health

# Expected response:
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00Z",
  "uptime": 3600,
  "environment": "production"
}
```

### 2. Database Connection Test

```bash
# Test database connectivity
node -e "
const { db } = require('./config/database');
db.raw('SELECT NOW()')
  .then(result => {
    console.log('Database connected:', result.rows[0].now);
    process.exit(0);
  })
  .catch(err => {
    console.error('Database error:', err.message);
    process.exit(1);
  });
"
```

### 3. API Endpoint Tests

```bash
# Test user registration
curl -X POST https://api.requireng.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!",
    "firstName": "Test",
    "lastName": "User",
    "phoneNumber": "+2348012345678",
    "country": "NG"
  }'

# Test payment gateway integration
curl https://api.requireng.com/api/payments/banks
```

## 📊 Monitoring and Maintenance

### 1. Log Monitoring

```bash
# Monitor application logs
pm2 logs requireng-api

# Monitor Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Monitor system logs
sudo journalctl -fu nginx
sudo journalctl -fu postgresql
```

### 2. Performance Monitoring

```bash
# Monitor system resources
htop
iostat -x 1
free -h

# Monitor database performance
sudo -u postgres psql requireng_db -c "
SELECT 
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation 
FROM pg_stats 
WHERE schemaname = 'public';
"
```

### 3. Backup Strategy

```bash
# Database backup script
#!/bin/bash
BACKUP_DIR="/var/backups/requireng"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/requireng_db_$DATE.sql"

mkdir -p $BACKUP_DIR
pg_dump $DATABASE_URL > $BACKUP_FILE
gzip $BACKUP_FILE

# Keep only last 30 days of backups
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

# Add to crontab: 0 2 * * * /path/to/backup_script.sh
```

## 🆘 Troubleshooting

### Common Issues and Solutions

#### 1. Database Connection Issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check connection from application
psql $DATABASE_URL

# Common fixes:
sudo systemctl restart postgresql
sudo -u postgres psql -c "ALTER USER requireng_user WITH PASSWORD 'new_password';"
```

#### 2. Payment Gateway Integration Issues
```bash
# Test Paystack connectivity
curl -H "Authorization: Bearer $PAYSTACK_SECRET_KEY" \
  https://api.paystack.co/bank

# Test Flutterwave connectivity
curl -H "Authorization: Bearer $FLUTTERWAVE_SECRET_KEY" \
  https://api.flutterwave.com/v3/banks/NG
```

#### 3. Blockchain Network Issues
```bash
# Test TRON network connectivity
curl https://api.trongrid.io/v1/accounts/TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t

# Test Ethereum network connectivity
curl -X POST -H "Content-Type: application/json" \
  --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
  $ETHEREUM_NETWORK_URL
```

#### 4. High CPU/Memory Usage
```bash
# Restart application
pm2 restart requireng-api

# Scale application instances
pm2 scale requireng-api 4

# Monitor resource usage
pm2 monit
```

## 📞 Support and Documentation

### Getting Help
- **Technical Documentation:** [https://docs.requireng.com](https://docs.requireng.com)
- **API Reference:** [https://api.requireng.com/docs](https://api.requireng.com/docs)
- **Community Forum:** [https://community.requireng.com](https://community.requireng.com)
- **Email Support:** tech@requireng.com

### Next Steps
1. **Frontend Integration:** Connect your React frontend to the API
2. **Mobile App Development:** Use the API for mobile applications
3. **Webhook Setup:** Configure payment gateway webhooks
4. **Compliance Setup:** Implement additional regulatory requirements
5. **Scaling Preparation:** Set up load balancers and additional servers

---

🎉 **Congratulations!** Your RequireNG backend is now fully operational and ready to handle cross-border money transfers using cryptocurrency arbitrage.

Remember to:
- Keep all API keys secure and rotate them regularly
- Monitor transaction volumes and adjust rate limits accordingly
- Maintain regular backups and test disaster recovery procedures
- Stay updated with regulatory requirements in your operating jurisdictions
