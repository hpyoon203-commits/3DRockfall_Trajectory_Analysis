@echo off
chcp 65001 >nul
setlocal EnableExtensions DisableDelayedExpansion

REM ============================================================
REM Rename the Korean-named executable to Rockfall3D.exe
REM Put this file in C:\3D Rockfall Trajectory Analysis and run once.
REM It will not overwrite an existing Rockfall3D.exe.
REM ============================================================

cd /d "%~dp0" || (
    echo [ERROR] Cannot enter application directory.
    pause
    exit /b 1
)

if exist "Rockfall3D.exe" (
    echo [OK] Rockfall3D.exe already exists. No rename needed.
    pause
    exit /b 0
)

set "FOUND_EXE="
for %%F in (*.exe) do (
    if /I not "%%~nxF"=="unins000.exe" (
        set "FOUND_EXE=%%~nxF"
        goto FOUND
    )
)

:FOUND
if not defined FOUND_EXE (
    echo [ERROR] No exe file found.
    pause
    exit /b 2
)

echo Found executable: %FOUND_EXE%
echo Renaming to Rockfall3D.exe ...
ren "%FOUND_EXE%" "Rockfall3D.exe"
if errorlevel 1 (
    echo [ERROR] Rename failed. Check file permission or close the program.
    pause
    exit /b 3
)

echo [OK] Rename completed.
pause
exit /b 0
