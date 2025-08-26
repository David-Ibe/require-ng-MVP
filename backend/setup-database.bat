@echo off
echo ========================================
echo    Require.ng Database Setup Script
echo ========================================
echo.

echo Step 1: Creating .env file...
if not exist .env (
    copy env.example .env
    echo ✅ .env file created from env.example
) else (
    echo ⚠️  .env file already exists
)
echo.

echo Step 2: Installing dependencies...
npm install
echo.

echo Step 3: Initializing database...
node src/config/init-db.js
echo.

echo Step 4: Starting server...
echo Starting Require.ng backend server...
node server.js

pause
