@echo off
setlocal
cd /d "%~dp0"
title Sisunena - Connect PRODUCTION dashboard
node ops/connect-test.mjs production
if errorlevel 1 (
  pause
  exit /b 1
)
call "Sisunena Admin.cmd"
