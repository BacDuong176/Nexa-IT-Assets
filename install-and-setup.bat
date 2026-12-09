@echo off
chcp 65001 >nul
title ITAM - Cai Dat Va Khoi Tao He Thong
cls

echo ======================================================================
echo          CAI DAT VA KHOI TAO HE THONG IT ASSET MANAGEMENT
echo ======================================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] Khong tim thay Node.js! Vui long cai dat Node.js tu https://nodejs.org
    pause
    exit /b
)

echo [1/4] Cai dat cac thu vien (npm install)...
call npm install
if %errorlevel% neq 0 (
    echo [LOI] Khong the cai dat dependencies!
    pause
    exit /b
)

echo.
echo [2/4] Khoi tao Co so du lieu SQLite va Prisma Client...
call npx prisma generate
call npx prisma migrate dev --name init

echo.
echo [3/4] Nap du lieu mau (Seed Data)...
call npx prisma db seed

echo.
echo [4/4] Bien dich ung dung (npm run build)...
call npm run build

echo.
echo ======================================================================
echo  CAI DAT THANH CONG!
echo  Ban co the chay file start-server.bat de khoi dong may chu.
echo ======================================================================
echo.
pause

