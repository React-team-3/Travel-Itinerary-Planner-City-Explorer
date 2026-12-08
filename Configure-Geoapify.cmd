@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Configure-Geoapify.ps1"
if errorlevel 1 echo Configuration failed. Read the message above.
pause
