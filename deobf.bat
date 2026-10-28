@echo off
title OMNI Deobfuscator - CLI
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [error] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

if "%~1"=="" (
    echo usage: deobf.bat ^<script.lua^> [engine]
    echo example: deobf.bat source.lua sourcelua
    echo engines: auto sourcelua kryptic luraph prometheus moonsec tsb emulator generic
    pause
    exit /b 1
)

if not exist "node_modules\discord.js" (
    echo [setup] dependencies missing - installing, please wait...
    call npm install
)

node cli.js "%~1" %~2
echo.
pause
