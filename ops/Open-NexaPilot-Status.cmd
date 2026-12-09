@echo off
setlocal DisableDelayedExpansion
set "NEXA_GUI=%~dp0NexaPilot-Launcher.exe"
if not exist "%NEXA_GUI%" set "NEXA_GUI=%ProgramFiles%\NexaPilot\NexaPilot-Launcher.exe"
if exist "%NEXA_GUI%" goto launcher
set "NEXA_SCRIPT=%~dp0Status-NexaPilot.ps1"
if exist "%ProgramFiles%\NexaPilot\Status-NexaPilot.ps1" set "NEXA_SCRIPT=%ProgramFiles%\NexaPilot\Status-NexaPilot.ps1"
if not exist "%NEXA_SCRIPT%" (
    echo Khong tim thay Status-NexaPilot.ps1. Hay giai nen day du cac tep.
    pause
    exit /b 2
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File "%NEXA_SCRIPT%" %*
set "NEXA_EXIT=%ERRORLEVEL%"
if not "%NEXA_EXIT%"=="0" echo Thao tac that bai. Ma thoat: %NEXA_EXIT%.
if "%NEXA_EXIT%"=="0" echo Hoan tat.
pause
exit /b %NEXA_EXIT%

:launcher
"%NEXA_GUI%"
set "NEXA_EXIT=%ERRORLEVEL%"
if "%NEXA_EXIT%"=="0" exit /b 0
echo Khong mo duoc NexaPilot Launcher. Ma thoat: %NEXA_EXIT%.
pause
exit /b %NEXA_EXIT%
