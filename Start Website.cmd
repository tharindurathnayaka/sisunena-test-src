@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\astro\package.json" (
  echo Run Setup.cmd first.
  pause
  exit /b 1
)
call npm.cmd run dev
if errorlevel 1 pause
