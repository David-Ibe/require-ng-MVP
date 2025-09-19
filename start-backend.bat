@echo off
echo Starting RequireNG Backend Server...
echo.

cd /d "%~dp0backend"

echo Setting environment variables...
set MASTER_ENCRYPTION_KEY=requireng-master-encryption-key-2024-development-only-make-it-long-and-random
set JWT_SECRET=requireng-super-secret-jwt-key-2024-development-only-make-it-long-and-random
set ENCRYPTION_SECRET=requireng-encryption-secret-key-2024-development-only
set SMTP_HOST=smtp.gmail.com
set SMTP_USER=demo@gmail.com
set SMTP_PASSWORD=demo_password
set SMTP_FROM=demo@gmail.com
set BSC_RPC_URL=https://bsc-dataseed1.binance.org/
set ETHEREUM_RPC_URL=https://eth.llamarpc.com
set POLYGON_RPC_URL=https://polygon-rpc.com/

echo.
echo Environment variables set successfully!
echo.
echo Starting Node.js server...
echo.

node server.js

pause
