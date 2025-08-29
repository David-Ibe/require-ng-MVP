# Deployment Guide

## Overview

This guide covers deploying the Require.ng application to production environments.

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL database
- Domain name and SSL certificate
- Server/VPS (AWS, DigitalOcean, etc.)

## Environment Setup

### 1. Production Environment Variables

#### Backend (.env)
```bash
# Database Configuration
DB_USER=requireng_prod_user
DB_HOST=your-db-host.com
DB_NAME=requireng_production
DB_PASSWORD=your_very_secure_password
DB_PORT=5432

# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-key-for-production

# Server Configuration
PORT=5000
NODE_ENV=production

# External APIs
COINGECKO_API_URL=https://api.coingecko.com/api/v3
EXCHANGE_RATE_API_URL=https://api.exchangerate-api.com/v4/latest
POLYGON_API_KEY=your_production_polygon_api_key

# Blockchain RPC URLs
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/your_production_alchemy_key
BSC_RPC_URL=https://bsc-dataseed1.binance.org/
TRON_RPC_URL=https://api.trongrid.io

# Security
CORS_ORIGIN=https://your-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
```

#### Frontend (.env)
```bash
VITE_API_BASE_URL=https://api.your-domain.com/api
VITE_APP_NAME=Require.ng
VITE_APP_VERSION=1.0.0
VITE_APP_ENV=production
```

### 2. Database Setup

#### Production Database
```sql
-- Create production database
CREATE DATABASE requireng_production;

-- Create production user
CREATE USER requireng_prod_user WITH PASSWORD 'your_very_secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE requireng_production TO requireng_prod_user;

-- Connect to the database
\c requireng_production

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO requireng_prod_user;
```

## Deployment Options

### Option 1: Traditional VPS Deployment

#### 1. Server Setup
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Install PM2 for process management
sudo npm install -g pm2

# Install Nginx
sudo apt install nginx -y
```

#### 2. Application Deployment
```bash
# Clone repository
git clone <repository-url>
cd require-ng

# Install dependencies
npm install
cd backend && npm install && cd ..

# Build frontend
npm run build

# Set up environment variables
cp backend/env.example backend/.env
# Edit backend/.env with production values

# Run database migrations
cd backend
npx knex migrate:latest
npx knex seed:run
cd ..
```

#### 3. PM2 Configuration
Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'requireng-backend',
    script: './backend/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

#### 4. Nginx Configuration
Create `/etc/nginx/sites-available/requireng`:
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    # SSL Configuration
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Frontend
    location / {
        root /var/www/require-ng/dist;
        try_files $uri $uri/ /index.html;
        
        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "no-referrer-when-downgrade" always;
        add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Security
    location ~ /\. {
        deny all;
    }
}
```

#### 5. Start Services
```bash
# Start backend with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save
pm2 startup

# Enable and start Nginx
sudo ln -s /etc/nginx/sites-available/requireng /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl start nginx
```

### Option 2: Docker Deployment

#### 1. Dockerfile
Create `Dockerfile`:
```dockerfile
# Multi-stage build
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/

# Install dependencies
RUN npm ci --only=production
RUN cd backend && npm ci --only=production

# Copy source code
COPY . .

# Build frontend
RUN npm run build

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Copy built frontend
COPY --from=builder /app/dist ./dist

# Copy backend
COPY --from=builder /app/backend ./backend

# Copy package files
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/backend/package*.json ./backend/

# Install production dependencies
RUN npm ci --only=production
RUN cd backend && npm ci --only=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app
USER nodejs

EXPOSE 5000

CMD ["node", "backend/server.js"]
```

#### 2. Docker Compose
Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_USER=requireng_user
      - DB_NAME=requireng
      - DB_PASSWORD=${DB_PASSWORD}
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - postgres
    restart: unless-stopped

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=requireng
      - POSTGRES_USER=requireng_user
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

### Option 3: Cloud Platform Deployment

#### AWS Deployment

##### 1. EC2 Setup
```bash
# Launch EC2 instance
# Install Node.js, PostgreSQL, PM2, Nginx
# Follow traditional VPS deployment steps
```

##### 2. RDS Database
```bash
# Create RDS PostgreSQL instance
# Update DB_HOST in environment variables
# Configure security groups
```

##### 3. Load Balancer
```bash
# Create Application Load Balancer
# Configure target groups
# Set up SSL certificate
```

#### Heroku Deployment

##### 1. Heroku Setup
```bash
# Install Heroku CLI
# Login to Heroku
heroku login

# Create app
heroku create your-app-name

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:hobby-dev

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret-key
```

##### 2. Deploy
```bash
# Deploy to Heroku
git push heroku main

# Run migrations
heroku run npx knex migrate:latest
```

## Security Configuration

### 1. SSL/TLS Setup
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 2. Firewall Configuration
```bash
# Configure UFW
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

### 3. Security Headers
Add to Nginx configuration:
```nginx
# Security headers
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

## Monitoring and Logging

### 1. PM2 Monitoring
```bash
# Monitor processes
pm2 monit

# View logs
pm2 logs

# Restart application
pm2 restart all
```

### 2. Nginx Logs
```bash
# Access logs
sudo tail -f /var/log/nginx/access.log

# Error logs
sudo tail -f /var/log/nginx/error.log
```

### 3. Database Monitoring
```bash
# Check database connections
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"

# Monitor database size
sudo -u postgres psql -c "SELECT pg_size_pretty(pg_database_size('requireng_production'));"
```

## Backup Strategy

### 1. Database Backups
```bash
# Create backup script
#!/bin/bash
BACKUP_DIR="/var/backups/postgresql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="requireng_production"

mkdir -p $BACKUP_DIR
pg_dump $DB_NAME > $BACKUP_DIR/backup_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
```

### 2. Application Backups
```bash
# Backup application files
tar -czf /var/backups/app/requireng_$(date +%Y%m%d_%H%M%S).tar.gz /var/www/requireng/
```

## Performance Optimization

### 1. Nginx Optimization
```nginx
# Enable gzip compression
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

# Cache static files
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 2. Node.js Optimization
```javascript
// Enable clustering
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  require('./server.js');
}
```

## Troubleshooting

### Common Issues

#### 1. Application Won't Start
```bash
# Check logs
pm2 logs
journalctl -u nginx

# Check port availability
sudo netstat -tlnp | grep :5000
```

#### 2. Database Connection Issues
```bash
# Test database connection
psql -h your-db-host -U requireng_user -d requireng_production

# Check PostgreSQL status
sudo systemctl status postgresql
```

#### 3. SSL Certificate Issues
```bash
# Test SSL configuration
sudo nginx -t
sudo certbot certificates

# Renew certificate
sudo certbot renew --dry-run
```

## Maintenance

### 1. Regular Updates
```bash
# Update system packages
sudo apt update && sudo apt upgrade

# Update Node.js
sudo npm update -g pm2

# Update application
git pull origin main
npm install
pm2 restart all
```

### 2. Database Maintenance
```bash
# Vacuum database
sudo -u postgres psql -d requireng_production -c "VACUUM ANALYZE;"

# Check for long-running queries
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"
```

## Support

For deployment issues:
1. Check logs for specific error messages
2. Verify environment variables are set correctly
3. Ensure all services are running
4. Test database connectivity
5. Verify SSL certificate is valid

Contact the development team for additional support.
