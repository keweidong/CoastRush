@echo off
cd /d "%~dp0"
node tools\serve.cjs 8321
if errorlevel 1 pause
