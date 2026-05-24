@echo off
chcp 65001 >nul
title Rockfall3D Debug Launcher
set "APP_DIR=%~dp0"
cd /d "%APP_DIR%"
mkdir logs 2>nul
mkdir export 2>nul
mkdir data 2>nul
mkdir config 2>nul
mkdir temp 2>nul

echo ==========================================
echo   3D Rockfall Trajectory Analysis
echo   DEBUG LAUNCHER
echo ==========================================
echo APP_DIR=%APP_DIR%
echo.
echo [EXE FILE LIST]
dir /b *.exe
echo.
set "APP_EXE=Rockfall3D.exe"
if not exist "%APP_EXE%" (
    echo [ERROR] Rockfall3D.exe not found.
    echo Rename the main program exe file to Rockfall3D.exe
    pause
    exit /b 1
)
echo [START] %date% %time% > "logs\debug_startup.log"
echo APP_DIR=%APP_DIR% >> "logs\debug_startup.log"
echo APP_EXE=%APP_EXE% >> "logs\debug_startup.log"
"%APP_EXE%" 1>>"logs\app_output.log" 2>>"logs\app_error.log"
set "EXITCODE=%ERRORLEVEL%"
echo [END] %date% %time% >> "logs\debug_startup.log"
echo EXITCODE=%EXITCODE% >> "logs\debug_startup.log"
echo.
echo ==========================================
echo Program closed. Exit code: %EXITCODE%
echo ==========================================
echo.
echo [ERROR LOG]
echo ------------------------------------------
if exist "logs\app_error.log" (type "logs\app_error.log") else (echo No app_error.log found.)
echo ------------------------------------------
echo.
echo [OUTPUT LOG]
echo ------------------------------------------
if exist "logs\app_output.log" (type "logs\app_output.log") else (echo No app_output.log found.)
echo ------------------------------------------
echo.
echo This window will not close automatically.
pause
