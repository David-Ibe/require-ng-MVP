# Require.ng Development Environment Startup Script
# PowerShell script for advanced server management

param(
    [switch]$Restart,
    [switch]$Stop,
    [switch]$Status
)

$ErrorActionPreference = "SilentlyContinue"

# Configuration
$BackendPort = 5000
$FrontendPort = 8080
$BackendCommand = "cd backend && npm run dev"
$FrontendCommand = "cd frontend && npm run dev"

function Write-ColorOutput($ForegroundColor) {
    if ($Host.UI.RawUI.ForegroundColor) {
        $fc = $host.UI.RawUI.ForegroundColor
        $host.UI.RawUI.ForegroundColor = $ForegroundColor
        if ($args) {
            Write-Output $args
        } else {
            $input | Write-Output
        }
        $host.UI.RawUI.ForegroundColor = $fc
    } else {
        if ($args) {
            Write-Output $args
        } else {
            $input | Write-Output
        }
    }
}

function Test-Port($Port) {
    $connection = Test-NetConnection -ComputerName localhost -Port $Port -WarningAction SilentlyContinue
    return $connection.TcpTestSucceeded
}

function Stop-Servers {
    Write-ColorOutput Yellow "🛑 Stopping all servers..."
    
    # Kill node processes
    Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
    
    # Kill any processes using our ports
    $backendProcess = Get-NetTCPConnection -LocalPort $BackendPort -ErrorAction SilentlyContinue
    $frontendProcess = Get-NetTCPConnection -LocalPort $FrontendPort -ErrorAction SilentlyContinue
    
    if ($backendProcess) {
        Stop-Process -Id $backendProcess.OwningProcess -Force -ErrorAction SilentlyContinue
    }
    
    if ($frontendProcess) {
        Stop-Process -Id $frontendProcess.OwningProcess -Force -ErrorAction SilentlyContinue
    }
    
    Start-Sleep -Seconds 2
    Write-ColorOutput Green "✅ Servers stopped"
}

function Get-ServerStatus {
    Write-ColorOutput Cyan "📊 Server Status:"
    
    $backendStatus = if (Test-Port $BackendPort) { "✅ Running" } else { "❌ Stopped" }
    $frontendStatus = if (Test-Port $FrontendPort) { "✅ Running" } else { "❌ Stopped" }
    
    Write-Output "   Backend (port $BackendPort):  $backendStatus"
    Write-Output "   Frontend (port $FrontendPort): $frontendStatus"
    Write-Output ""
    
    if (Test-Port $BackendPort) {
        Write-Output "   🌐 Backend URL:  http://localhost:$BackendPort"
    }
    if (Test-Port $FrontendPort) {
        Write-Output "   🌐 Frontend URL: http://localhost:$FrontendPort"
    }
}

function Start-Servers {
    Write-ColorOutput Green "🚀 Starting Require.ng Development Environment..."
    Write-Output ""
    
    # Check if servers are already running
    if (Test-Port $BackendPort) {
        Write-ColorOutput Yellow "⚠️ Backend is already running on port $BackendPort"
    }
    if (Test-Port $FrontendPort) {
        Write-ColorOutput Yellow "⚠️ Frontend is already running on port $FrontendPort"
    }
    
    # Start backend
    if (-not (Test-Port $BackendPort)) {
        Write-ColorOutput Cyan "🔧 Starting Backend Server..."
        Start-Process -WindowStyle Minimized -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; npm run dev"
        
        # Wait for backend to start
        $timeout = 30
        $count = 0
        while (-not (Test-Port $BackendPort) -and $count -lt $timeout) {
            Start-Sleep -Seconds 1
            $count++
            Write-Host "." -NoNewline
        }
        Write-Output ""
        
        if (Test-Port $BackendPort) {
            Write-ColorOutput Green "✅ Backend started successfully"
        } else {
            Write-ColorOutput Red "❌ Backend failed to start"
            return
        }
    }
    
    # Start frontend
    if (-not (Test-Port $FrontendPort)) {
        Write-ColorOutput Cyan "🎨 Starting Frontend Server..."
        Start-Process -WindowStyle Minimized -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"
        
        # Wait for frontend to start
        $timeout = 30
        $count = 0
        while (-not (Test-Port $FrontendPort) -and $count -lt $timeout) {
            Start-Sleep -Seconds 1
            $count++
            Write-Host "." -NoNewline
        }
        Write-Output ""
        
        if (Test-Port $FrontendPort) {
            Write-ColorOutput Green "✅ Frontend started successfully"
        } else {
            Write-ColorOutput Red "❌ Frontend failed to start"
            return
        }
    }
    
    Write-Output ""
    Write-ColorOutput Green "🎉 Development environment is ready!"
    Write-Output "📍 Frontend: http://localhost:$FrontendPort"
    Write-Output "📍 Backend:  http://localhost:$BackendPort"
    Write-Output ""
    Write-ColorOutput Yellow "💡 Use 'powershell .\start-servers.ps1 -Stop' to stop servers"
    Write-ColorOutput Yellow "💡 Use 'powershell .\start-servers.ps1 -Status' to check status"
    Write-ColorOutput Yellow "💡 Use 'powershell .\start-servers.ps1 -Restart' to restart servers"
}

# Main script logic
if ($Stop) {
    Stop-Servers
} elseif ($Status) {
    Get-ServerStatus
} elseif ($Restart) {
    Stop-Servers
    Start-Sleep -Seconds 3
    Start-Servers
} else {
    Start-Servers
}
