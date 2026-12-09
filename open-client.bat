@echo off
chcp 65001 >nul
title ITAM - Ket Noi Den May Chu
cls

echo ======================================================================
echo             KET NOI VAO HE THONG ITAM (CLIENT LAUNCHER)
echo ======================================================================
echo.

set IP_FILE=%~dp0server-ip.txt

if exist "%IP_FILE%" (
    set /p SERVER_IP=<"%IP_FILE%"
)

if "%SERVER_IP%"=="" (
    echo Vui long nhap dia chi IP cua may chu ITAM (vi du: 192.168.1.15):
    set /p SERVER_IP="Dia chi IP: "
    echo %SERVER_IP%>"%IP_FILE%"
) else (
    echo May chu hien tai duoc luu la: %SERVER_IP%
    echo Nhan Enter de ket noi ngay, hoac nhap dia chi IP moi:
    set /p NEW_IP="IP moi (Enter de giu nguyen): "
    if not "%NEW_IP%"=="" (
        set SERVER_IP=%NEW_IP%
        echo %NEW_IP%>"%IP_FILE%"
    )
)

echo.
echo Dang mo trinh duyet ket noi den: http://%SERVER_IP%:3001 ...
start http://%SERVER_IP%:3001

echo.
echo Da mo trinh duyet thanh cong!
timeout /t 3 >nul
exit

