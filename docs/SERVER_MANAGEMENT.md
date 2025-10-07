# 🚀 Require.ng Server Management

This guide shows you how to automatically start and manage both frontend and backend servers without manual restarts.

## 🎯 Quick Start Options

### Option 1: NPM Scripts (Recommended)
```bash
# Start both servers automatically
npm start

# Or use the alternative
npm run start:dev

# Kill all servers
npm run kill:servers

# Restart everything
npm run restart
```

### Option 2: Windows Batch File (Double-Click to Start)
```bash
# Just double-click this file:
start-servers.bat
```
- Opens both servers in separate windows
- Easy to close by closing the windows
- Perfect for daily development

### Option 3: PowerShell Script (Advanced)
```powershell
# Start servers
powershell .\start-servers.ps1

# Check server status
powershell .\start-servers.ps1 -Status

# Stop servers
powershell .\start-servers.ps1 -Stop

# Restart servers
powershell .\start-servers.ps1 -Restart
```

### Option 4: Node.js Development Script
```bash
# Start with auto-restart capability
node start-dev.js
```

## 🛠️ Available Commands

| Command | Description |
|---------|-------------|
| `npm start` | Start both servers with auto-restart |
| `npm run backend` | Start only backend server |
| `npm run frontend` | Start only frontend server |
| `npm run kill:servers` | Kill all Node.js processes |
| `npm run restart` | Kill servers and restart |

## 📍 Server URLs

- **Frontend**: http://localhost:8080
- **Backend**: http://localhost:5000
- **Backend Health**: http://localhost:5000/health

## 🔧 Features

### Auto-Restart
- Servers automatically restart if they crash
- Handles port conflicts by killing existing processes
- Graceful shutdown with Ctrl+C

### Process Management
- Cleans up existing processes before starting
- Prevents port conflicts
- Cross-platform support (Windows/Mac/Linux)

### Development Workflow
1. **Start**: Run `npm start` once
2. **Develop**: Both servers run automatically
3. **Stop**: Press Ctrl+C or close terminal
4. **Restart**: Run `npm restart` if needed

## 🚨 Troubleshooting

### Port Already in Use
```bash
# Kill all servers and restart
npm run restart
```

### Backend Not Responding
```bash
# Check if backend is running
curl http://localhost:5000/health

# Or check with PowerShell
powershell .\start-servers.ps1 -Status
```

### Frontend Not Loading
```bash
# Check if frontend is running
# Visit: http://localhost:8080
```

## 🎉 Best Practices

1. **Daily Development**: Use `npm start` - it handles everything
2. **Quick Testing**: Use `start-servers.bat` for quick double-click startup
3. **Advanced Management**: Use PowerShell script for status monitoring
4. **CI/CD**: Use individual `npm run backend` and `npm run frontend` commands

## 🔄 Auto-Start on System Boot (Optional)

### Windows
1. Create a shortcut to `start-servers.bat`
2. Place it in your Windows Startup folder:
   - Press `Win + R`, type `shell:startup`
   - Copy the shortcut there

### Mac/Linux
Add to your shell profile (`.bashrc`, `.zshrc`):
```bash
alias start-requireng="cd /path/to/require-ng && npm start"
```

## 📱 Mobile Development
Both servers support network access:
- Frontend: http://192.168.1.2:8080 (your local IP)
- Backend: http://192.168.1.2:5000

---

**💡 Tip**: Bookmark this file for quick reference to all server management commands!
