@echo off
title Leviathan - All
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [error] Node.js is not installed or not in PATH.
    echo         Download it from https://nodejs.org and restart this file.
    pause
    exit /b 1
)

if not exist "node_modules\discord.js" (
    echo [setup] dependencies missing - installing, please wait...
    call npm install
    if errorlevel 1 (
        echo [error] npm install failed - check your internet connection.
        pause
        exit /b 1
    )
)

echo [ok] launching ONE Leviathan bot (deobf + obf) + web in separate windows...
start "Leviathan Bot" cmd /k call "%~dp0start-bot.bat"
timeout /t 2 /nobreak >nul
start "Leviathan Web" cmd /k call "%~dp0start-web.bat"
echo [done] both windows opened - you can close this one.
timeout /t 3 /nobreak >nul
