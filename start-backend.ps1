# RequireNG Backend Server Startup Script
Write-Host "Starting RequireNG Backend Server..." -ForegroundColor Green
Write-Host ""

# Change to backend directory
Set-Location -Path "$PSScriptRoot\backend"

# Set environment variables
$env:MASTER_ENCRYPTION_KEY = "requireng-master-encryption-key-2024-development-only-make-it-long-and-random"
$env:JWT_SECRET = "requireng-super-secret-jwt-key-2024-development-only-make-it-long-and-random"
$env:ENCRYPTION_SECRET = "requireng-encryption-secret-key-2024-development-only"
$env:SMTP_HOST = "smtp.gmail.com"
$env:SMTP_USER = "demo@gmail.com"
$env:SMTP_PASSWORD = "demo_password"
$env:SMTP_FROM = "demo@gmail.com"
$env:BSC_RPC_URL = "https://bsc-dataseed1.binance.org/"
$env:ETHEREUM_RPC_URL = "https://eth.llamarpc.com"
$env:POLYGON_RPC_URL = "https://polygon-rpc.com/"

Write-Host "Environment variables set successfully!" -ForegroundColor Yellow
Write-Host ""
Write-Host "Starting Node.js server..." -ForegroundColor Cyan
Write-Host ""

# Start the server
node server.js
