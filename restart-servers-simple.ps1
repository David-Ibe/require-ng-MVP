# Simple Server Restart Script for Require.ng MVP
# This script provides a more reliable way to restart servers

Write-Host "Require.ng MVP - Simple Server Restart" -ForegroundColor Cyan
Write-Host ""

# Function to kill processes on specific ports
function Stop-PortProcess {
    param([int]$Port, [string]$Name)
    
    Write-Host "Checking port $Port for $Name..." -ForegroundColor Yellow
    
    try {
        $processes = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        if ($processes) {
            foreach ($process in $processes) {
                $processId = $process.OwningProcess
                if ($processId -gt 0) {
                    $processName = (Get-Process -Id $processId -ErrorAction SilentlyContinue).ProcessName
                    Write-Host "Stopping $Name on port $Port (PID: $processId, Name: $processName)" -ForegroundColor Yellow
                    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
                }
            }
            Write-Host "$Name stopped successfully" -ForegroundColor Green
        } else {
            Write-Host "$Name was not running on port $Port" -ForegroundColor Green
        }
    } catch {
        $errorMsg = $_.Exception.Message
        Write-Host "Error stopping $Name on port $Port - $errorMsg" -ForegroundColor Red
    }
}

# Stop existing servers
Write-Host "Stopping existing servers..." -ForegroundColor Red
Stop-PortProcess -Port 5000 -Name "Backend API"
Stop-PortProcess -Port 8080 -Name "Frontend App"
Stop-PortProcess -Port 3001 -Name "Admin Dashboard"

Write-Host ""
Write-Host "Waiting 3 seconds for processes to terminate..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Starting servers..." -ForegroundColor Cyan

# Get the project root directory
$projectRoot = $PSScriptRoot

# Start servers using Start-Process for better reliability
Write-Host "Starting Backend API..." -ForegroundColor Blue
$backendProcess = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "$projectRoot\backend" -PassThru -WindowStyle Hidden

Write-Host "Starting Frontend App..." -ForegroundColor Green  
$frontendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory $projectRoot -PassThru -WindowStyle Hidden

Write-Host "Starting Admin Dashboard..." -ForegroundColor Magenta
$adminProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory "$projectRoot\admin" -PassThru -WindowStyle Hidden

# Wait for servers to initialize
Write-Host ""
Write-Host "Waiting 10 seconds for servers to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Check server status
Write-Host ""
Write-Host "Checking server status..." -ForegroundColor Cyan

$servers = @(
    @{ Name = "Backend API"; Url = "http://localhost:5000/health"; Port = 5000 },
    @{ Name = "Frontend App"; Url = "http://localhost:8080"; Port = 8080 },
    @{ Name = "Admin Dashboard"; Url = "http://localhost:3001"; Port = 3001 }
)

$allRunning = $true

foreach ($server in $servers) {
    try {
        $response = Invoke-WebRequest -Uri $server.Url -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        Write-Host "$($server.Name) - RUNNING on port $($server.Port)" -ForegroundColor Green
    } catch {
        Write-Host "$($server.Name) - NOT RESPONDING on port $($server.Port)" -ForegroundColor Red
        $allRunning = $false
    }
}

Write-Host ""
if ($allRunning) {
    Write-Host "All servers are running successfully!" -ForegroundColor Green
} else {
    Write-Host "Some servers failed to start. Check the logs manually." -ForegroundColor Red
}

Write-Host ""
Write-Host "Quick Links:" -ForegroundColor White
Write-Host "   • Frontend:    http://localhost:8080" -ForegroundColor Green
Write-Host "   • Backend:     http://localhost:5000" -ForegroundColor Blue  
Write-Host "   • Admin:       http://localhost:3001" -ForegroundColor Magenta

Write-Host ""
Write-Host "Process IDs:" -ForegroundColor White
Write-Host "   • Backend:     $($backendProcess.Id)" -ForegroundColor Blue
Write-Host "   • Frontend:    $($frontendProcess.Id)" -ForegroundColor Green
Write-Host "   • Admin:       $($adminProcess.Id)" -ForegroundColor Magenta

Write-Host ""
Write-Host "To stop servers manually:" -ForegroundColor Yellow
Write-Host "   taskkill /PID $($backendProcess.Id) /F" -ForegroundColor Gray
Write-Host "   taskkill /PID $($frontendProcess.Id) /F" -ForegroundColor Gray  
Write-Host "   taskkill /PID $($adminProcess.Id) /F" -ForegroundColor Gray

Write-Host ""
Write-Host "Script completed!" -ForegroundColor Cyan
