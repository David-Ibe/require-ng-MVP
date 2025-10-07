# 🚀 Require.ng MVP - Server Management Scripts

This directory contains convenient PowerShell scripts to manage all development servers with a single command.

## 📋 Available Commands

### Single Line Commands

```powershell
# Restart all servers (recommended)
npm run restart
# or
.\restart-servers.ps1

# Stop all servers
npm run stop  
# or
.\stop-servers.ps1

# View server logs
npm run logs
# or
.\view-logs.ps1
```

### What Each Script Does

#### 🔄 `restart-servers.ps1`
- **Stops** all existing servers (Backend, Frontend, Admin)
- **Starts** all servers in background jobs
- **Checks** server health status
- **Provides** quick links to all services
- **Monitors** servers and reports failures

#### 🛑 `stop-servers.ps1`
- **Kills** all processes on server ports (5000, 8080, 3001)
- **Stops** PowerShell background jobs
- **Cleans up** job tracking files
- **Confirms** all servers are stopped

#### 📋 `view-logs.ps1`
- **Shows** logs from all running servers
- **Checks** server status if jobs not found
- **Provides** troubleshooting information

## 🎯 Quick Start

1. **Restart everything:**
   ```powershell
   npm run restart
   ```

2. **Access your applications:**
   - Frontend: http://localhost:8080
   - Backend: http://localhost:5000  
   - Admin: http://localhost:3001

3. **Stop everything:**
   ```powershell
   npm run stop
   ```

## 🔧 Troubleshooting

### PowerShell Execution Policy Error
If you get execution policy errors, run:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Port Already in Use
The scripts automatically kill existing processes on the required ports. If you still get port conflicts:
```powershell
# Manual port cleanup
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

### Servers Not Starting
1. Check logs: `npm run logs`
2. Verify Node.js and npm are installed
3. Ensure all dependencies are installed in each directory:
   ```powershell
   cd backend && npm install
   cd ../admin && npm install  
   cd .. && npm install
   ```

## 📊 Server Status

The restart script checks and reports the status of:
- ✅ **Backend API** (Port 5000) - Main API server
- ✅ **Frontend App** (Port 8080) - React application  
- ✅ **Admin Dashboard** (Port 3001) - Admin interface

## 💡 Pro Tips

- **Use `npm run restart`** for the fastest way to restart everything
- **Monitor logs** with `npm run logs` if servers fail
- **Stop cleanly** with `npm run stop` before closing terminal
- **Background jobs** allow you to continue using the terminal while servers run

## 🔗 Integration

These scripts integrate with:
- **Backend**: Express.js server with WebSocket support
- **Frontend**: Vite + React development server
- **Admin**: Next.js development server
- **Database**: SQLite with automatic migrations
- **Real-time**: WebSocket connections for live updates

---

**Happy Coding! 🎉**




