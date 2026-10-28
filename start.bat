@echo off
title OMNI Deobfuscator - Setup
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [error] Node.js is not installed or not in PATH.
    echo         Download it from https://nodejs.org and restart this file.
    pause
    exit /b 1
)

node setup.js
echo.
pause
