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

Write-Output "Note: Supabase handles database backups automatically"
Write-Output "You can configure backups in your Supabase project dashboard"
Write-Output "See: https://supabase.com/docs/guides/platform/backups"

Write-Output "Archiving JSON files"
Compress-Archive -Force -Path "..\..\users.json","..\..\wallets.json","..\..\transactions.json","..\..\revenue.json","..\..\platform-profits.json" -DestinationPath (Join-Path $outDir ("json_$timestamp.zip"))

Write-Output "Backup complete."

