@echo off
setlocal
cd /d "%~dp0"
node -e "const [a,b]=process.versions.node.split('.').map(Number);if(a!==24 || b<19) process.exit(1)"
if errorlevel 1 (
  echo Install Node.js 24.19 or a later 24.x version including npm, then retry.
  pause
  exit /b 1
)
call npm.cmd ci --ignore-scripts --no-audit --no-fund
if errorlevel 1 goto failed
call npm.cmd run validate
if errorlevel 1 goto failed
echo Ready. Open Start Website.cmd or Sisunena Admin.cmd.
pause
exit /b 0
:failed
echo Setup failed. Check the error above and see docs\09-handover.md.
pause
exit /b 1
