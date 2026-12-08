@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Configure-Gemini.ps1"
if errorlevel 1 echo Gemini configuration stopped. Read the message above.
pause
