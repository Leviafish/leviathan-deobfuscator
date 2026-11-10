@echo off
title Leviathan - Discord Bot (deobf + obf, one bot)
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

if not exist ".env" (
    echo [setup] no .env found - running first-time setup...
    node setup.js
    if errorlevel 1 (
        pause
        exit /b 1
    )
)

echo [ok] starting the Discord bot...
node bot\index.js
echo.
echo [bot] exited - press any key to close.
pause >nul
