@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting local backup site...
echo.
echo   Address: http://127.0.0.1:8899/
echo.
echo Close this window to stop the site.
echo.
python "%~dp0serve.py" 8899
pause
