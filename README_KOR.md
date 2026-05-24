# Rockfall3D Optimization Toolkit

이 패키지는 `C:\3D Rockfall Trajectory Analysis` 폴더 안의 실행 안정화를 위한 1차 최적화 도구입니다.

## 사용 순서

1. 이 ZIP 파일을 풀어서 아래 폴더 안에 넣습니다.

   C:\3D Rockfall Trajectory Analysis

2. 먼저 `REPAIR_LAUNCHER.bat`를 실행합니다.
   - 필요한 폴더를 만듭니다.
   - 실행파일명이 한글이면 `Rockfall3D.exe`로 바꿉니다.
   - 안전 실행용 `RUN_SAFE_LOCAL.bat`를 만듭니다.

3. 이후에는 `RUN_SAFE.bat` 또는 `RUN_SAFE_LOCAL.bat`로 실행합니다.

4. 오류가 나면 `logs` 폴더 안의 파일을 확인합니다.

   - app_error.log
   - app_output.log
   - startup_log.txt
   - diagnostics_report.txt

5. 정밀 진단은 `RUN_DIAGNOSTICS.bat`를 실행합니다.

## 권장 폴더명

가능하면 폴더명을 아래처럼 바꾸는 것이 가장 안정적입니다.

C:\Rockfall3D

현재 폴더명 `C:\3D Rockfall Trajectory Analysis`도 실행은 가능하지만, 공백이 포함되어 있어 일부 외부 라이브러리에서 오류가 발생할 수 있습니다.

## 중요

이 도구는 실행 안정화와 진단 도구입니다.
프로그램 내부 소스코드 자체의 수정을 위해서는 `backend`, `ui`, `config` 안의 소스 파일 또는 전체 ZIP 업로드가 필요합니다.
