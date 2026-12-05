@echo off
setlocal
title Tree Detection Demo
cd /d "%~dp0"

echo.
echo  Tree Detection - frontend demo
echo  ---------------------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found.
  echo Install Node.js 18 or newer from https://nodejs.org and try again.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found.
  echo Reinstall Node.js with npm included.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing frontend dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
  echo.
)

echo Starting the demo at http://127.0.0.1:5174
echo Press Ctrl+C to stop.
echo.

start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:5174'"
call npm run dev -- --host 127.0.0.1 --port 5174 --strictPort

echo.
echo The demo stopped.
pause
endlocal
