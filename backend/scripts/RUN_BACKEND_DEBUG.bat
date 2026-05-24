@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0\.."
if not exist "..\logs" mkdir "..\logs"
set "PYTHON_EXE=%~dp0\..\python\python.exe"
if not exist "%PYTHON_EXE%" (
  echo [ERROR] Portable Python was not found: %PYTHON_EXE%
  pause
  exit /b 1
)
echo ==========================================
echo  Rockfall3D Backend Debug Launcher
echo ==========================================
echo.
"%PYTHON_EXE%" -B "%~dp0serve_ui.py" 1>>"..\logs\backend_output.log" 2>>"..\logs\backend_error.log"
echo.
echo Backend closed. Check ..\logs\backend_error.log if errors occurred.
pause
