# Require.ng MVP - View Server Logs Script
# This script shows logs from all running servers

Write-Host "📋 Require.ng MVP - Server Logs" -ForegroundColor Cyan
Write-Host ""

# Function to show logs for a specific job
function Show-JobLogs {
    param([int]$JobId, [string]$ServerName)
    
    $job = Get-Job -Id $JobId -ErrorAction SilentlyContinue
    if ($job) {
        Write-Host "📄 $ServerName Logs (Job ID: $JobId):" -ForegroundColor Yellow
        Write-Host "=" * 50 -ForegroundColor Gray
        
        try {
            $logs = Receive-Job -Id $JobId -ErrorAction Stop
            if ($logs) {
                $logs | ForEach-Object { Write-Host $_ }
            } else {
                Write-Host "No logs available yet..." -ForegroundColor Gray
            }
        } catch {
            Write-Host "Error retrieving logs: $($_.Exception.Message)" -ForegroundColor Red
        }
        
        Write-Host ""
    } else {
        Write-Host "❌ $ServerName job not found (ID: $JobId)" -ForegroundColor Red
    }
}

# Check if job file exists
$jobFile = "server-jobs.json"
if (Test-Path $jobFile) {
    try {
        $jobs = Get-Content $jobFile | ConvertFrom-Json
        Write-Host "🔍 Found server jobs, showing logs..." -ForegroundColor Cyan
        Write-Host ""
        
        foreach ($jobType in $jobs.PSObject.Properties.Name) {
            $jobId = $jobs.$jobType
            Show-JobLogs -JobId $jobId -ServerName $jobType
        }
    } catch {
        Write-Host "❌ Error reading job file: $($_.Exception.Message)" -ForegroundColor Red
    }
} else {
    Write-Host "❌ No job file found. Servers may not be running via restart-servers.ps1" -ForegroundColor Red
    Write-Host ""
    Write-Host "🔍 Checking for running processes on server ports..." -ForegroundColor Cyan
    
    $ports = @(
        @{ Port = 5000; Name = "Backend API" },
        @{ Port = 8080; Name = "Frontend App" },
        @{ Port = 3001; Name = "Admin Dashboard" }
    )
    
    foreach ($portInfo in $ports) {
        $processes = Get-NetTCPConnection -LocalPort $portInfo.Port -ErrorAction SilentlyContinue
        if ($processes) {
            Write-Host "✅ $($portInfo.Name) is running on port $($portInfo.Port)" -ForegroundColor Green
            foreach ($process in $processes) {
                $pid = $process.OwningProcess
                $processName = (Get-Process -Id $pid -ErrorAction SilentlyContinue).ProcessName
                Write-Host "   Process: $processName (PID: $pid)" -ForegroundColor Gray
            }
        } else {
            Write-Host "❌ $($portInfo.Name) is not running on port $($portInfo.Port)" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "💡 Tips:" -ForegroundColor Yellow
Write-Host "   • Use Ctrl+C to exit log viewing" -ForegroundColor Gray
Write-Host "   • Run .\restart-servers.ps1 to restart all servers" -ForegroundColor Gray
Write-Host "   • Run .\stop-servers.ps1 to stop all servers" -ForegroundColor Gray





