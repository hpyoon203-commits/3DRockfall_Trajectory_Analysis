@echo off
chcp 65001 >nul
set "APP_DIR=%~dp0"
cd /d "%APP_DIR%"
if not exist "logs" mkdir "logs" >nul 2>nul
if not exist "Rockfall3D.exe" (
  msg * "Rockfall3D.exe 파일을 찾을 수 없습니다. 실행파일 이름과 폴더 위치를 확인하세요."
  exit /b 1
)
start "" "%APP_DIR%Rockfall3D.exe"
exit /b 0
