# Khoi dong Postgres local tren o E: (khong dung o C:)
param(
  [string]$PgBin = $(if ($env:PG_BIN) { $env:PG_BIN } else { "E:\apps\postgres\pgsql\bin" }),
  [string]$DataDir = $(if ($env:PGDATA) { $env:PGDATA } else { "E:\apps\postgres-data" }),
  [int]$Port = 5432,
  [switch]$Wait
)
$ErrorActionPreference = "Stop"
$pgCtl = Join-Path $PgBin "pg_ctl.exe"
if (-not (Test-Path $pgCtl)) { throw "Khong tim thay pg_ctl.exe tai $pgCtl" }
if (-not (Test-Path (Join-Path $DataDir "PG_VERSION"))) { throw "Chua initdb tai $DataDir" }

$status = & $pgCtl -D $DataDir status 2>&1
if ($LASTEXITCODE -ne 0) {
  $logDir = if ($env:PG_LOG_DIR) { $env:PG_LOG_DIR } else { "E:\apps\rubik-server-data\logs" }
  New-Item -ItemType Directory -Force -Path $logDir | Out-Null
  $logFile = Join-Path $logDir "postgres.log"
  & $pgCtl -D $DataDir -l $logFile -o "-p $Port -h 127.0.0.1" start
  if ($LASTEXITCODE -ne 0) { throw "Khoi dong Postgres that bai, xem log: $logFile" }
  Write-Host "Postgres da khoi dong tren 127.0.0.1:$Port (data: $DataDir)"
} else {
  Write-Host "Postgres dang chay san tai $DataDir"
}

if ($Wait) {
  $pidFile = Join-Path $DataDir "postmaster.pid"
  if (Test-Path $pidFile) {
    $pgPid = [int](Get-Content $pidFile -TotalCount 1).Trim()
    Wait-Process -Id $pgPid -ErrorAction SilentlyContinue
  }
}
