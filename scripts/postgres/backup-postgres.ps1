# Sao luu Postgres hang ngay: tao ban .dump (custom nen) + .sql, kiem tra pg_restore --list, xoay vong giu 14 ngay
param(
  [string]$PgBin = $(if ($env:PG_BIN) { $env:PG_BIN } else { "E:\apps\postgres\pgsql\bin" }),
  [string]$EnvFile = $(if ($env:RUBIK_PG_ENV) { $env:RUBIK_PG_ENV } else { "E:\apps\rubik-server-data\postgres.env" }),
  [string]$BackupDir = $(if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { "E:\apps\rubik-server-data\backups" }),
  [int]$KeepDays = 14
)
$ErrorActionPreference = "Stop"

# Nap bien moi truong tu postgres.env neu co (DATABASE_URL, PGHOST, PGPORT, PGUSER, PGDATABASE, PGPASSWORD)
if (Test-Path $EnvFile) {
  foreach ($line in Get-Content $EnvFile) {
    if ($line -match '^\s*#' -or $line -match '^\s*$') { continue }
    $kv = $line -split '=', 2
    if ($kv.Count -eq 2) {
      [System.Environment]::SetEnvironmentVariable($kv[0].Trim(), $kv[1].Trim(), 'Process')
    }
  }
}

$pgDump = Join-Path $PgBin "pg_dump.exe"
$pgRestore = Join-Path $PgBin "pg_restore.exe"
$psql = Join-Path $PgBin "psql.exe"
if (-not (Test-Path $pgDump)) { throw "Khong tim thay pg_dump.exe tai $pgDump" }

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $BackupDir "rubik-$stamp.dump"
$sqlFile = Join-Path $BackupDir "rubik-$stamp.sql"
$logFile = Join-Path $BackupDir "backup.log"

$dbHost = if ($env:PGHOST) { $env:PGHOST } else { "127.0.0.1" }
$dbPort = if ($env:PGPORT) { $env:PGPORT } else { "5432" }
$dbUser = if ($env:PGUSER) { $env:PGUSER } else { "rubik" }
$dbName = if ($env:PGDATABASE) { $env:PGDATABASE } else { "rubik" }

$started = Get-Date
try {
  & $pgDump -h $dbHost -p $dbPort -U $dbUser -d $dbName -Fc -f $dumpFile
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $dumpFile)) { throw "pg_dump -Fc that bai (exit $LASTEXITCODE)" }

  # Kiem tra tinh toan ven ban dump bang pg_restore --list
  $toc = & $pgRestore --list $dumpFile
  if ($LASTEXITCODE -ne 0 -or -not $toc) { throw "pg_restore --list kiem tra that bai" }

  # Xuat them ban .sql thuan de de doc/khoi phuc khan cap
  & $pgDump -h $dbHost -p $dbPort -U $dbUser -d $dbName --no-owner --no-privileges -f $sqlFile
  if ($LASTEXITCODE -ne 0) { throw "pg_dump plain SQL that bai (exit $LASTEXITCODE)" }

  $size = (Get-Item $dumpFile).Length
  $rowCount = (& $psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c "SELECT COUNT(*) FROM docs;").Trim()

  # Ghi nhat ky vao bang backup_runs neu bang ton tai
  $safePath = $dumpFile.Replace("'", "''")
  $note = "dump=$size bytes, toc_lines=$($toc.Count)"
  & $psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "INSERT INTO backup_runs (started_at, finished_at, status, file_path, size_bytes, row_count, notes) VALUES ('$($started.ToString('o'))', NOW(), 'ok', '$safePath', $size, $([int]$rowCount), '$note');" 2>&1 | Out-Null

  # Xoay vong ban cu qua $KeepDays ngay
  $cutoff = (Get-Date).AddDays(-$KeepDays)
  Get-ChildItem $BackupDir -File | Where-Object { $_.Name -match '^rubik-\d{8}-\d{6}\.(dump|sql)$' -and $_.LastWriteTime -lt $cutoff } | Remove-Item -Force

  $msg = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] OK file=$dumpFile size=$size rows=$rowCount"
  Add-Content -Path $logFile -Value $msg
  Write-Host $msg
} catch {
  $errMsg = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] FAIL $($_.Exception.Message)"
  Add-Content -Path $logFile -Value $errMsg
  throw
}
