# Dong goi www/ qua Capacitor va build .aab Android (debug + release ky bang khoa thu)
# Luu y: tat ca cache SDK/Gradle/JDK dat tren o E:, khong dung o C:
param(
  [string]$IslandServer = $(if ($env:ISLAND_SERVER) { $env:ISLAND_SERVER } else { "https://localhost:8443" }),
  [string]$KeystoreEnv = "E:\apps\rubik-server-data\keystore\keystore.env",
  [string]$OutDir = ""
)
$ErrorActionPreference = "Stop"

$env:JAVA_HOME = "E:\apps\jdk"
$env:ANDROID_HOME = "E:\apps\android-sdk"
$env:ANDROID_SDK_ROOT = "E:\apps\android-sdk"
$env:ANDROID_USER_HOME = "E:\apps\.android"
$env:GRADLE_USER_HOME = "E:\apps\.gradle"
$env:PATH = "E:\apps\jdk\bin;E:\apps\android-sdk\platform-tools;$env:PATH"
$env:ISLAND_SERVER = $IslandServer

if (Test-Path $KeystoreEnv) {
  foreach ($line in Get-Content $KeystoreEnv) {
    if ($line -match '^\s*#' -or $line -match '^\s*$') { continue }
    $kv = $line -split '=', 2
    if ($kv.Count -eq 2) { [System.Environment]::SetEnvironmentVariable($kv[0].Trim(), $kv[1].Trim(), 'Process') }
  }
}

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $root

# Ghi android/local.properties (da gitignore)
"sdk.dir=E\:\\apps\\android-sdk" | Set-Content -Path (Join-Path $root "android\local.properties") -Encoding Ascii

Write-Host "=== 1. npm run app:build (ISLAND_SERVER=$IslandServer) ==="
npm run app:build
if ($LASTEXITCODE -ne 0) { throw "npm run app:build that bai" }

Write-Host "=== 2. Gradle bundleDebug + bundleRelease ==="
Set-Location (Join-Path $root "android")
& .\gradlew.bat --no-daemon bundleDebug bundleRelease
if ($LASTEXITCODE -ne 0) { throw "Gradle bundleDebug/bundleRelease that bai" }

$debugAab = Join-Path $root "android\app\build\outputs\bundle\debug\app-debug.aab"
$releaseAab = Join-Path $root "android\app\build\outputs\bundle\release\app-release.aab"
if (-not (Test-Path $debugAab)) { throw "Khong thay $debugAab" }
if (-not (Test-Path $releaseAab)) { throw "Khong thay $releaseAab" }

Write-Host "=== 3. Kiem tra chu ky .aab bang jarsigner ==="
$jarsigner = "E:\apps\jdk\bin\jarsigner.exe"
& $jarsigner -verify -certs $debugAab | Select-Object -Last 5
if ($LASTEXITCODE -ne 0) { throw "Verify chu ky debug .aab that bai" }
& $jarsigner -verify -certs $releaseAab | Select-Object -Last 5
if ($LASTEXITCODE -ne 0) { throw "Verify chu ky release .aab that bai" }

if ($OutDir) {
  New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
  Copy-Item $debugAab (Join-Path $OutDir "rubik-world-debug.aab") -Force
  Copy-Item $releaseAab (Join-Path $OutDir "rubik-world-release-signed.aab") -Force
  Write-Host "Da copy .aab sang $OutDir"
}

Get-Item $debugAab, $releaseAab | Select-Object FullName, Length
