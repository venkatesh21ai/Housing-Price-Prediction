@echo off
setlocal
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File ".\data\generate_dataset.ps1"
start "" "%cd%\index.html"
echo.
echo UrbanEstate AI launched in your default browser.
echo If the browser does not open, manually open index.html from this folder.
pause
