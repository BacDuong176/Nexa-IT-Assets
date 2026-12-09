@echo off
cd /d "%~dp0"
chcp 65001 >nul
title ITAM - May Chu Quan Tri Thiet Bi
cls

echo ======================================================================
echo          HE THONG QUAN TRI THIET BI IT (IT ASSET MANAGEMENT)
echo ======================================================================
echo.

:: Kiem tra Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] Khong tim thay Node.js tren may tinh!
    echo Vui long cai dat Node.js tu https://nodejs.org truoc khi chay.
    echo.
    pause
    exit /b
)

:: Lay dia chi IP mang LAN
for /f "tokens=*" %%a in ('powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike '*Loopback*' -and $_.IPAddress -notlike '169.254*' }).IPAddress | Select-Object -First 1"') do set LOCAL_IP=%%a

if "%LOCAL_IP%"=="" (
    set LOCAL_IP=127.0.0.1
)

echo [OK] May chu dang khoi chay tren cong 3001...
echo.
echo ----------------------------------------------------------------------
echo  DIA CHI TRUY CAP:
echo.
echo   * Tai may chu nay:           http://localhost:3001
echo   * May khac trong mang LAN:    http://%LOCAL_IP%:3001
echo.
echo  TAI KHOAN DANG NHAP MAC DINH:
echo   * Quan tri vien (Admin):     admin     /  Admin@123
echo   * Ky thuat vien (Tech):      it01      /  IT@123456
echo ----------------------------------------------------------------------
echo.
echo Nhan Ctrl + C de dung may chu bat cu luc nao.
echo ======================================================================
echo.

:: Khoi dong server
if exist ".next" (
    call npm run start
) else (
    echo [THONG BAO] Chua build production, khoi chay o che do Development...
    call npm run dev
)

pause

