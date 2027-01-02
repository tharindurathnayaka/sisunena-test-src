@echo off
setlocal
cd /d "%~dp0"
title Sisunena - Connect test dashboard
node ops/connect-test.mjs
if errorlevel 1 (
  pause
  exit /b 1
)
call "Sisunena Admin.cmd"
