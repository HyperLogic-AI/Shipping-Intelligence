@echo off
REM Shipping Intelligence - Auto Start (Windows)
REM Automatic server and dashboard startup

echo ============================================================
echo Shipping Intelligence - Auto Start
echo ============================================================
echo.

cd /d "%~dp0"
where python >nul 2>&1
if %errorlevel%==0 (
    python LAUNCHER.py
) else (
    py -3 LAUNCHER.py
)

pause
