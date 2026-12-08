@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Setup-TripCraft.ps1"
if errorlevel 1 echo Stopped. Read the error above.
pause
