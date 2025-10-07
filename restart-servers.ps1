# Require.ng MVP - Server Restart Script
# This script restarts all development servers for the project

Write-Host "Require.ng MVP - Restarting All Servers..." -ForegroundColor Cyan
Write-Host ""

# Function to kill processes on specific ports
function Stop-PortProcess {
    param([int]$Port)
    
    $processes = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    if ($processes) {
        foreach ($process in $processes) {
            $processId = $process.OwningProcess
            $processName = (Get-Process -Id $processId -ErrorAction SilentlyContinue).ProcessName
            Write-Host "Stopping process on port $Port (PID: $processId, Name: $processName)" -ForegroundColor Yellow
            Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        }
    } else {
        Write-Host "Port $Port is already free" -ForegroundColor Green
    }
}

# Function to start a server in background
function Start-Server {
    param(
        [string]$Name,
        [string]$Path,
        [string]$Command,
        [int]$Port,
        [string]$Color = "Green"
    )
    
    Write-Host "Starting $Name..." -ForegroundColor $Color
    
    # Change to the specified directory and start the server
    $job = Start-Job -ScriptBlock {
        param($WorkingDir, $Cmd, $ServerName, $PortNum)
        
        Set-Location $WorkingDir
        Write-Host "$ServerName starting on port $PortNum..." -ForegroundColor Cyan
        
        if ($Cmd -like "*npm*") {
            # For npm commands, use cmd to ensure proper execution
            cmd /c $Cmd
        } else {
            # For direct node commands
            Invoke-Expression $Cmd
        }
    } -ArgumentList $Path, $Command, $Name, $Port
    
    Write-Host "$Name started in background (Job ID: $($job.Id))" -ForegroundColor $Color
    return $job
}

# Stop existing servers
Write-Host "Stopping existing servers..." -ForegroundColor Red
Stop-PortProcess -Port 5000  # Backend
Stop-PortProcess -Port 8080  # Frontend
Stop-PortProcess -Port 3001  # Admin

# Wait a moment for processes to fully terminate
Start-Sleep -Seconds 2

Write-Host ""
Write-Host "Starting servers..." -ForegroundColor Cyan
Write-Host ""

# Get the project root directory
$projectRoot = Split-Path -Parent $PSScriptRoot

# Start Backend Server
$backendJob = Start-Server -Name "Backend API" -Path "$projectRoot\backend" -Command "node server.js" -Port 5000 -Color "Blue"

# Start Frontend Server  
$frontendJob = Start-Server -Name "Frontend App" -Path $projectRoot -Command "npm run dev" -Port 8080 -Color "Green"

# Start Admin Dashboard
$adminJob = Start-Server -Name "Admin Dashboard" -Path "$projectRoot\admin" -Command "npm run dev" -Port 3001 -Color "Magenta"

# Wait a moment for servers to initialize
Write-Host ""
Write-Host "Waiting for servers to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Check server status
Write-Host ""
Write-Host "Checking server status..." -ForegroundColor Cyan

$servers = @(
    @{ Name = "Backend API"; Url = "http://localhost:5000/health"; Port = 5000 },
    @{ Name = "Frontend App"; Url = "http://localhost:8080"; Port = 8080 },
    @{ Name = "Admin Dashboard"; Url = "http://localhost:3001"; Port = 3001 }
)

foreach ($server in $servers) {
    try {
        $response = Invoke-WebRequest -Uri $server.Url -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
        Write-Host "$($server.Name) - Running on port $($server.Port)" -ForegroundColor Green
    } catch {
        Write-Host "$($server.Name) - Not responding on port $($server.Port)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Server restart completed!" -ForegroundColor Cyan
Write-Host ""
Write-Host "Quick Links:" -ForegroundColor White
Write-Host "   • Frontend:    http://localhost:8080" -ForegroundColor Green
Write-Host "   • Backend:     http://localhost:5000" -ForegroundColor Blue  
Write-Host "   • Admin:       http://localhost:3001" -ForegroundColor Magenta
Write-Host ""
Write-Host "To stop all servers, run: .\stop-servers.ps1" -ForegroundColor Yellow
Write-Host "To view server logs, run: .\view-logs.ps1" -ForegroundColor Yellow

# Store job IDs for later use
$jobs = @{
    Backend = $backendJob.Id
    Frontend = $frontendJob.Id
    Admin = $adminJob.Id
}

# Save job IDs to a file for the stop script
$jobs | ConvertTo-Json | Out-File -FilePath "$projectRoot\server-jobs.json" -Encoding UTF8

Write-Host ""
Write-Host "Jobs started successfully. Use Ctrl+C to stop this script monitoring." -ForegroundColor Cyan

# Keep the script running to monitor jobs
try {
    while ($true) {
        Start-Sleep -Seconds 10
        
        # Check if any jobs have failed
        $failedJobs = Get-Job | Where-Object { $_.State -eq "Failed" }
        if ($failedJobs) {
            Write-Host ""
            Write-Host "Some servers have failed:" -ForegroundColor Red
            foreach ($job in $failedJobs) {
                Write-Host "   • Job $($job.Id): $($job.Name)" -ForegroundColor Red
            }
            Write-Host "   Run .\view-logs.ps1 to see error details" -ForegroundColor Yellow
        }
    }
} catch {
    Write-Host ""
    Write-Host "Monitoring stopped by user" -ForegroundColor Yellow
}