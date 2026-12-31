@echo off
setlocal
cd /d "%~dp0"
title Sisunena Admin - local only
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24.19 or later before starting Sisunena Admin.
  pause
  exit /b 1
)
if not exist "node_modules\pdf-lib\package.json" (
  echo Run npm.cmd ci --ignore-scripts in this folder once before starting.
  pause
  exit /b 1
)
node apps/publisher/start.mjs --open
if errorlevel 1 pause
