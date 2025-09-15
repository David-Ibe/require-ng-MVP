@echo off
echo 🚀 Starting Require.ng Development Environment...
echo.

:: Kill any existing node processes
echo 🔄 Cleaning up existing processes...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 >nul

:: Start backend in a new window
echo 🔧 Starting Backend Server...
start "Require.ng Backend" cmd /k "echo Backend Server Starting... && node simple-backend.cjs"

:: Wait a moment for backend to start
timeout /t 3 >nul

:: Start frontend in a new window
echo 🎨 Starting Frontend Server...
start "Require.ng Frontend" cmd /k "echo Frontend Server Starting... && npm run dev"

echo.
echo ✅ Development environment started!
echo 📍 Frontend: http://localhost:8080
echo 📍 Backend:  http://localhost:5000
echo.
echo 💡 Both servers are running in separate windows
echo 💡 Close the command windows to stop the servers
echo.
pause
