# Khoi dong may chu Rubik World 3D ket noi Postgres local
param(
  [string]$EnvFile = $(if ($env:RUBIK_PG_ENV) { $env:RUBIK_PG_ENV } else { "E:\apps\rubik-server-data\postgres.env" }),
  [string]$DataDir = $(if ($env:DATA_DIR) { $env:DATA_DIR } else { "E:\apps\rubik-server-data\data" }),
  [int]$Port = $(if ($env:PORT) { [int]$env:PORT } else { 3210 }),
  [switch]$ForceHttps
)
$ErrorActionPreference = "Stop"
if (Test-Path $EnvFile) {
  foreach ($line in Get-Content $EnvFile) {
    if ($line -match '^\s*#' -or $line -match '^\s*$') { continue }
    $kv = $line -split '=', 2
    if ($kv.Count -eq 2) { [System.Environment]::SetEnvironmentVariable($kv[0].Trim(), $kv[1].Trim(), 'Process') }
  }
}
New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
$env:PORT = "$Port"
$env:DATA_DIR = $DataDir
if ($ForceHttps) { $env:FORCE_HTTPS = "1" } elseif (-not $env:FORCE_HTTPS) { $env:FORCE_HTTPS = "0" }

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $root
Write-Host "Khoi dong Rubik Server tren cong $Port (DATA_DIR=$DataDir)"
& "C:\Program Files\nodejs\node.exe" --disable-warning=ExperimentalWarning server/index.js
