@echo off
setlocal DisableDelayedExpansion
set "NEXA_SCRIPT=%~dp0Uninstall-NexaPilot.ps1"

if not exist "%NEXA_SCRIPT%" (
    echo Khong tim thay Uninstall-NexaPilot.ps1. Hay giai nen day du cac tep.
    pause
    exit /b 2
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%NEXA_SCRIPT%" %*
set "NEXA_EXIT=%ERRORLEVEL%"
if not "%NEXA_EXIT%"=="0" echo Thao tac that bai. Ma thoat: %NEXA_EXIT%.
if "%NEXA_EXIT%"=="0" echo Hoan tat.
pause
exit /b %NEXA_EXIT%
