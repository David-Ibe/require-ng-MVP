#!/bin/bash

echo "Starting RequireNG Backend Server..."
echo ""

# Change to backend directory
cd "$(dirname "$0")/backend"

# Set environment variables
export MASTER_ENCRYPTION_KEY="requireng-master-encryption-key-2024-development-only-make-it-long-and-random"
export JWT_SECRET="requireng-super-secret-jwt-key-2024-development-only-make-it-long-and-random"
export ENCRYPTION_SECRET="requireng-encryption-secret-key-2024-development-only"
export SMTP_HOST="smtp.gmail.com"
export SMTP_USER="demo@gmail.com"
export SMTP_PASSWORD="demo_password"
export SMTP_FROM="demo@gmail.com"

echo "Environment variables set successfully!"
echo ""
echo "Starting Node.js server..."
echo ""

# Start the server
node server.js


