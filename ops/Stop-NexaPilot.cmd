@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $principal=[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()); if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Hay nhap phai tep va chon Run as administrator.' }; $service=Get-Service -Name 'NexaPilot' -ErrorAction SilentlyContinue; if (!$service) { throw 'Khong tim thay Windows service NexaPilot tren may nay.' }; if ($service.Status -notin @('Stopped','StopPending')) { Stop-Service -InputObject $service -NoWait }; $service.WaitForStatus('Stopped',[TimeSpan]::FromSeconds(30)); Write-Host 'NexaPilot da dung. Che do khoi dong tu dong duoc giu nguyen.'"
set "stop_exit=%ERRORLEVEL%"
if not "%stop_exit%"=="0" echo Kiem tra quyen Administrator hoac trang thai dich vu.
pause
exit /b %stop_exit%
