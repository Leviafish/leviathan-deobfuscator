@echo off
title OMNI Deobfuscator - Web Studio
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [error] Node.js is not installed or not in PATH.
    echo         Download it from https://nodejs.org and restart this file.
    pause
    exit /b 1
)

if not exist "node_modules\express" (
    echo [setup] dependencies missing - installing, please wait...
    call npm install
    if errorlevel 1 (
        echo [error] npm install failed - check your internet connection.
        pause
        exit /b 1
    )
)

echo [ok] starting the Web Studio...
node web\server.js
echo.
echo [web] exited - press any key to close.
pause >nul
