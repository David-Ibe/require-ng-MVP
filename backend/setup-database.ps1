Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Require.ng Database Setup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Step 1: Creating .env file..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Copy-Item "env.example" ".env"
    Write-Host "✅ .env file created from env.example" -ForegroundColor Green
} else {
    Write-Host "⚠️  .env file already exists" -ForegroundColor Yellow
}
Write-Host ""

Write-Host "Step 2: Installing dependencies..." -ForegroundColor Yellow
npm install
Write-Host ""

Write-Host "Step 3: Initializing database..." -ForegroundColor Yellow
node src/config/init-db.js
Write-Host ""

Write-Host "Step 4: Starting server..." -ForegroundColor Yellow
Write-Host "Starting Require.ng backend server..." -ForegroundColor Green
node server.js
