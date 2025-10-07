# Require.ng MVP - Stop All Servers Script
# This script stops all development servers

Write-Host "🛑 Require.ng MVP - Stopping All Servers..." -ForegroundColor Red
Write-Host ""

# Function to kill processes on specific ports
function Stop-PortProcess {
    param([int]$Port, [string]$Name)
    
    $processes = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    if ($processes) {
        foreach ($process in $processes) {
            $pid = $process.OwningProcess
            $processName = (Get-Process -Id $pid -ErrorAction SilentlyContinue).ProcessName
            Write-Host "🛑 Stopping $Name on port $Port (PID: $pid, Name: $processName)" -ForegroundColor Yellow
            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
        }
        Write-Host "✅ $Name stopped" -ForegroundColor Green
    } else {
        Write-Host "✅ $Name was not running on port $Port" -ForegroundColor Green
    }
}

# Stop servers by port
Stop-PortProcess -Port 5000 -Name "Backend API"
Stop-PortProcess -Port 8080 -Name "Frontend App" 
Stop-PortProcess -Port 3001 -Name "Admin Dashboard"

# Stop any PowerShell jobs if they exist
$jobFile = "server-jobs.json"
if (Test-Path $jobFile) {
    try {
        $jobs = Get-Content $jobFile | ConvertFrom-Json
        Write-Host ""
        Write-Host "🔄 Stopping background jobs..." -ForegroundColor Yellow
        
        foreach ($jobType in $jobs.PSObject.Properties.Name) {
            $jobId = $jobs.$jobType
            $job = Get-Job -Id $jobId -ErrorAction SilentlyContinue
            if ($job) {
                Write-Host "🛑 Stopping $jobType job (ID: $jobId)" -ForegroundColor Yellow
                Stop-Job -Id $jobId -ErrorAction SilentlyContinue
                Remove-Job -Id $jobId -ErrorAction SilentlyContinue
            }
        }
        
        # Remove the job file
        Remove-Item $jobFile -ErrorAction SilentlyContinue
        Write-Host "✅ Background jobs stopped" -ForegroundColor Green
    } catch {
        Write-Host "⚠️  Could not stop background jobs: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "🎉 All servers stopped successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "💡 To restart all servers, run: .\restart-servers.ps1" -ForegroundColor Cyan





