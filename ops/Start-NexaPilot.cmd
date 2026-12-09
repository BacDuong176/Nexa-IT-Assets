@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $principal=[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()); if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Hay nhap phai tep va chon Run as administrator.' }; $service=Get-Service -Name 'NexaPilot' -ErrorAction Stop; try { if ($service.Status -notin @('Running','StartPending')) { Start-Service -InputObject $service }; $service.WaitForStatus('Running',[TimeSpan]::FromSeconds(30)); Write-Host 'NexaPilot da khoi dong.' } finally { $service.Dispose() }"
set "start_exit=%ERRORLEVEL%"
if not "%start_exit%"=="0" echo Kiem tra quyen Administrator hoac trang thai dich vu.
pause
exit /b %start_exit%
