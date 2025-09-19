$ErrorActionPreference = 'Stop'
# Load backend/.env into environment (simple parser)
$envPath = Join-Path $PSScriptRoot '..\.env'
if (Test-Path $envPath) {
  Get-Content $envPath | ForEach-Object {
    if ($_ -match '^[A-Za-z_][A-Za-z0-9_]*=') {
      $k,$v = $_ -split '=',2
      $v = $v.Trim('"',"'")
      [Environment]::SetEnvironmentVariable($k,$v,'Process')
    }
  }
}
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$outDir = Join-Path $PSScriptRoot '..\..\backups'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$pgBin = 'C:\Program Files\PostgreSQL\17\bin'
$dbName = $env:DB_NAME
if (-not $dbName) { $dbName = 'requireng' }
$file = Join-Path $outDir ("pg_${dbName}_$timestamp.sql")

Write-Output "Backing up Postgres to $file"
& "$pgBin\pg_dump.exe" -U $env:DB_USER -h $env:DB_HOST -p $env:DB_PORT -F p -d $dbName -f $file

Write-Output "Archiving JSON files"
Compress-Archive -Force -Path "..\..\users.json","..\..\wallets.json","..\..\transactions.json","..\..\revenue.json","..\..\platform-profits.json" -DestinationPath (Join-Path $outDir ("json_$timestamp.zip"))

Write-Output "Backup complete."

