@echo off
cd /d "%~dp0"
if not exist client\node_modules call npm run install-all
call npm run dev
pause
