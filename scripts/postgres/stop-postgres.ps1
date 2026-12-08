# Dung Postgres local an toan
param(
  [string]$PgBin = $(if ($env:PG_BIN) { $env:PG_BIN } else { "E:\apps\postgres\pgsql\bin" }),
  [string]$DataDir = $(if ($env:PGDATA) { $env:PGDATA } else { "E:\apps\postgres-data" })
)
$ErrorActionPreference = "Stop"
$pgCtl = Join-Path $PgBin "pg_ctl.exe"
if (-not (Test-Path $pgCtl)) { throw "Khong tim thay pg_ctl.exe tai $pgCtl" }
& $pgCtl -D $DataDir status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Postgres hien khong chay."
  exit 0
}
& $pgCtl -D $DataDir -m fast stop
Write-Host "Postgres da dung."
