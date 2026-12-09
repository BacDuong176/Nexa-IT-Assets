@echo off
chcp 65001 >nul
title ITAM - Mo Cong Tuong Lua 3001
cls

echo ======================================================================
echo    MO CONG 3001 TRONG WINDOWS FIREWALL DE MAY CLIENT TRUY CAP DUOC
echo ======================================================================
echo.
echo * Luu y: Vui long chay file nay bang quyen "Run as Administrator"
echo.

netsh advfirewall firewall show rule name="ITAM Server (Port 3001)" >nul 2>&1
if %errorlevel% equ 0 (
    echo [THONG BAO] Luat tuong lua cho cong 3001 da ton tai san.
) else (
    echo Dang tao luat moi cho phep truy cap cong 3001 TCP...
    netsh advfirewall firewall add rule name="ITAM Server (Port 3001)" dir=in action=allow protocol=TCP localport=3001
    if %errorlevel% equ 0 (
        echo [THANH CONG] Da mo cong 3001 tren Windows Firewall!
    ) else (
        echo [LOI] Khong the tao luat tuong lua. Hay click chuot phai chon "Run as administrator".
    )
)

echo.
pause

