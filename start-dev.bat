@echo off
title Drips redesign dev server
cd /d "%~dp0"
echo Installing dependencies...
call npm install --no-audit --no-fund
echo Starting dev server on http://localhost:4322
call npm run dev
pause
