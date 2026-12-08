# Dang ky Windows Task Scheduler chay sao luu Postgres luc 03:00 moi ngay
param(
  [string]$TaskName = "RubikWorld-Postgres-DailyBackup",
  [string]$Time = "03:00",
  [string]$ScriptPath = (Join-Path $PSScriptRoot "backup-postgres.ps1")
)
$ErrorActionPreference = "Stop"
if (-not (Test-Path $ScriptPath)) { throw "Khong tim thay script: $ScriptPath" }

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$ScriptPath`""
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description "Sao luu Postgres hang ngay cho Truong Rubik 3D" -Force | Out-Null
Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State, @{N='NextRun';E={($_ | Get-ScheduledTaskInfo).NextRunTime}}
