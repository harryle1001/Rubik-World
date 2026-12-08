# Dong goi www/ qua Capacitor va build .aab Android (debug cho emulator 10.0.2.2 + release bat buoc server public & ky khoa)
# Luu y: tat ca cache SDK/Gradle/JDK dat tren o E:, khong dung o C:
param(
  [string]$IslandServer = $env:ISLAND_SERVER,
  [string]$DebugServer = $(if ($env:DEBUG_ISLAND_SERVER) { $env:DEBUG_ISLAND_SERVER } else { "https://10.0.2.2:8443" }),
  [string]$KeystoreEnv = "E:\apps\rubik-server-data\keystore\keystore.env",
  [string]$OutDir = "",
  [switch]$SkipRelease
)
$ErrorActionPreference = "Stop"

$env:JAVA_HOME = "E:\apps\jdk"
$env:ANDROID_HOME = "E:\apps\android-sdk"
$env:ANDROID_SDK_ROOT = "E:\apps\android-sdk"
$env:ANDROID_USER_HOME = "E:\apps\.android"
$env:GRADLE_USER_HOME = "E:\apps\.gradle"
$env:PATH = "E:\apps\jdk\bin;E:\apps\android-sdk\platform-tools;$env:PATH"

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$jarsigner = "E:\apps\jdk\bin\jarsigner.exe"

function Invoke-Native {
  param([scriptblock]$Cmd)
  $prev = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $Cmd
  } finally {
    $ErrorActionPreference = $prev
  }
}

function Assert-AabSigned {
  param(
    [string]$AabPath,
    [string]$Label,
    [switch]$RejectDebugCert
  )
  $out = Invoke-Native { & $jarsigner -verify -verbose -certs $AabPath 2>&1 }
  $exit = $LASTEXITCODE
  $text = ($out | Out-String)
  if ($exit -ne 0) {
    throw "jarsigner that bai cho $Label (exit $exit):`n$text"
  }
  if ($text -match 'jar is unsigned') {
    throw "$Label CHUA DUOC KY (jar is unsigned)!"
  }
  if ($text -notmatch 'jar verified\.' -or $text -notmatch 'CN=') {
    throw "$Label khong dat kiem tra chu ky (thieu 'jar verified.' hoac 'CN='):`n$text"
  }
  if ($RejectDebugCert -and $text -match 'CN=Android Debug') {
    throw "$Label dang ky bang chung chi Android Debug!"
  }
  $cnLine = ($out | Where-Object { $_ -match 'CN=' } | Select-Object -First 1)
  Write-Host "[verify-sign] $Label OK ($($cnLine.ToString().Trim()))"
  ($out | Select-Object -Last 6) | ForEach-Object { Write-Host "  $_" }
}

function Assert-AabServerUrl {
  param(
    [string]$AabPath,
    [string]$ExpectedUrl,
    [string]$Label
  )
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead($AabPath)
  try {
    $entry = $zip.GetEntry("base/assets/public/index.html")
    if (-not $entry) { throw "$Label thieu base/assets/public/index.html" }
    $sr = New-Object System.IO.StreamReader($entry.Open())
    try { $html = $sr.ReadToEnd() } finally { $sr.Dispose() }
    if ($html -notmatch [regex]::Escape($ExpectedUrl)) {
      throw "$Label khong chua ISLAND_SERVER mong doi ($ExpectedUrl)"
    }
    Write-Host "[verify-url] $Label nhung ISLAND_SERVER=$ExpectedUrl"
  } finally {
    $zip.Dispose()
  }
}

# Kiem tra dieu kien release truoc khi build
if (-not $SkipRelease) {
  if ([string]::IsNullOrWhiteSpace($IslandServer)) {
    throw "Bat buoc truyen -IslandServer (hoac `$env:ISLAND_SERVER) khi build release (vi du: https://truong-rubik.onrender.com hoac https://game.truongrubik.vn). Khong mac dinh localhost."
  }
  if ($IslandServer -notmatch '^https://') {
    throw "ISLAND_SERVER cho release phai dung https:// (hien tai: $IslandServer)"
  }
  if ($IslandServer -match '^https://(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1|10\.0\.2\.2)(:|/|$)') {
    throw "Tu choi build release voi dia chi cuc bo ($IslandServer). Hay truyen ten mien HTTPS cong cong that."
  }

  if (-not (Test-Path $KeystoreEnv)) {
    throw "Khong tim thay keystore.env tai $KeystoreEnv — khong the ky ban release."
  }
  foreach ($line in Get-Content $KeystoreEnv) {
    if ($line -match '^\s*#' -or $line -match '^\s*$') { continue }
    $kv = $line -split '=', 2
    if ($kv.Count -eq 2) { [System.Environment]::SetEnvironmentVariable($kv[0].Trim(), $kv[1].Trim(), 'Process') }
  }
  if (-not $env:RUBIK_KEYSTORE_PATH -or -not (Test-Path $env:RUBIK_KEYSTORE_PATH)) {
    throw "Khong tim thay file keystore RUBIK_KEYSTORE_PATH=$($env:RUBIK_KEYSTORE_PATH)"
  }
}

Set-Location $root
# Ghi android/local.properties (da gitignore)
"sdk.dir=E\:\\apps\\android-sdk" | Set-Content -Path (Join-Path $root "android\local.properties") -Encoding Ascii

# === 1. Build DEBUG (.aab voi DebugServer mac dinh https://10.0.2.2:8443 cho Android emulator) ===
Write-Host "=== 1. Build DEBUG: npm run app:build (ISLAND_SERVER=$DebugServer) ==="
$env:ISLAND_SERVER = $DebugServer
Invoke-Native { npm run app:build }
if ($LASTEXITCODE -ne 0) { throw "npm run app:build (debug) that bai" }

Set-Location (Join-Path $root "android")
Invoke-Native { & .\gradlew.bat --no-daemon bundleDebug }
if ($LASTEXITCODE -ne 0) { throw "Gradle bundleDebug that bai" }

$debugAab = Join-Path $root "android\app\build\outputs\bundle\debug\app-debug.aab"
if (-not (Test-Path $debugAab)) { throw "Khong thay $debugAab" }
Assert-AabSigned -AabPath $debugAab -Label "debug.aab"
Assert-AabServerUrl -AabPath $debugAab -ExpectedUrl $DebugServer -Label "debug.aab"

# === 2. Build RELEASE (.aab voi IslandServer HTTPS cong cong + ky release bat buoc) ===
$releaseAab = Join-Path $root "android\app\build\outputs\bundle\release\app-release.aab"
if (-not $SkipRelease) {
  Set-Location $root
  Write-Host "=== 2. Build RELEASE: npm run app:build (ISLAND_SERVER=$IslandServer) ==="
  $env:ISLAND_SERVER = $IslandServer
  Invoke-Native { npm run app:build }
  if ($LASTEXITCODE -ne 0) { throw "npm run app:build (release) that bai" }

  Set-Location (Join-Path $root "android")
  Invoke-Native { & .\gradlew.bat --no-daemon bundleRelease }
  if ($LASTEXITCODE -ne 0) { throw "Gradle bundleRelease that bai" }

  if (-not (Test-Path $releaseAab)) { throw "Khong thay $releaseAab" }
  Assert-AabSigned -AabPath $releaseAab -Label "release.aab" -RejectDebugCert
  Assert-AabServerUrl -AabPath $releaseAab -ExpectedUrl $IslandServer -Label "release.aab"
}

if ($OutDir) {
  New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
  Copy-Item $debugAab (Join-Path $OutDir "rubik-world-debug.aab") -Force
  if (-not $SkipRelease) {
    Copy-Item $releaseAab (Join-Path $OutDir "rubik-world-release-signed.aab") -Force
  }
  Write-Host "Da copy .aab sang $OutDir"
}

$outputs = @($debugAab)
if (-not $SkipRelease) { $outputs += $releaseAab }
Get-Item $outputs | Select-Object FullName, Length
