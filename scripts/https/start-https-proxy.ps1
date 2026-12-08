# Khoi dong Caddy reverse proxy HTTPS (giu du lieu/cau hinh Caddy tren o E:, khong o C:)
param(
  [string]$CaddyExe = $(if ($env:CADDY_EXE) { $env:CADDY_EXE } else { "E:\apps\caddy\caddy.exe" }),
  [string]$Config = $(Join-Path $PSScriptRoot "..\..\deploy\Caddyfile.local"),
  [string]$DataDir = "E:\apps\rubik-server-data\caddy"
)
$ErrorActionPreference = "Stop"
if (-not (Test-Path $CaddyExe)) { throw "Khong tim thay caddy.exe tai $CaddyExe" }
$Config = (Resolve-Path $Config).Path

New-Item -ItemType Directory -Force -Path $DataDir, "E:\apps\rubik-server-data\logs" | Out-Null
$env:XDG_DATA_HOME = Join-Path $DataDir "data"
$env:XDG_CONFIG_HOME = Join-Path $DataDir "config"

& $CaddyExe validate --config $Config --adapter caddyfile
if ($LASTEXITCODE -ne 0) { throw "Caddyfile khong hop le: $Config" }

Write-Host "Chay Caddy: $CaddyExe run --config $Config"
& $CaddyExe run --config $Config --adapter caddyfile
