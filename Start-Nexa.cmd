@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo [LOI] Can cai Node.js truoc khi khoi dong.
  pause
  exit /b 1
)
if not exist "node_modules\next\dist\bin\next" (
  echo [LOI] Can chay npm ci de cai cac goi cua ung dung.
  pause
  exit /b 1
)
if not exist ".next\BUILD_ID" (
  echo [LOI] Can chay npm run build truoc khi khoi dong.
  pause
  exit /b 1
)
start "" powershell.exe -NoProfile -NonInteractive -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0scripts\Start-NexaTray.ps1"
