param(
  [string]$OutputRoot = "dist",
  [string]$PythonRuntime = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python"
)

$ErrorActionPreference = "Stop"
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$portable = Join-Path $repo (Join-Path $OutputRoot "Rockfall3D_Portable")

if (!(Test-Path $PythonRuntime)) {
  throw "Python runtime folder was not found: $PythonRuntime. Set -PythonRuntime to a portable Python folder."
}

if (Test-Path $portable) {
  Remove-Item -Path $portable -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $portable | Out-Null
foreach ($name in @("backend", "ui", "data", "help", "export", "config", "logs", "sample_data", "docs")) {
  New-Item -ItemType Directory -Force -Path (Join-Path $portable $name) | Out-Null
}

Copy-Item -Path (Join-Path $repo "ui\*") -Destination (Join-Path $portable "ui") -Recurse -Force
Copy-Item -Path (Join-Path $repo "scripts") -Destination (Join-Path $portable "backend") -Recurse -Force
Copy-Item -Path (Join-Path $repo "docs\*") -Destination (Join-Path $portable "help") -Recurse -Force
Copy-Item -Path (Join-Path $repo "docs\*") -Destination (Join-Path $portable "docs") -Recurse -Force
Copy-Item -Path $PythonRuntime -Destination (Join-Path $portable "backend\python") -Recurse -Force

$bat = @'
@echo off
setlocal
cd /d "%~dp0"
set "PYTHON_EXE=%~dp0backend\python\python.exe"
if not exist "%PYTHON_EXE%" (
  echo Portable Python runtime was not found.
  pause
  exit /b 1
)
"%PYTHON_EXE%" -B "%~dp0backend\scripts\serve_ui.py"
'@
Set-Content -Path (Join-Path $portable "Rockfall3D.bat") -Value $bat -Encoding ASCII

$vbs = @'
Set shell = CreateObject("WScript.Shell")
base = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = base
shell.Run Chr(34) & base & "\Rockfall3D.bat" & Chr(34), 0, False
'@
Set-Content -Path (Join-Path $portable "Rockfall3D.vbs") -Value $vbs -Encoding ASCII

$readme = @'
Rockfall Trajectory 3D Analysis Software Version 1 Portable Folder

Run:
1. Execute Rockfall3D.vbs or Rockfall3D.bat.
2. The internal local server starts automatically and opens the browser UI.
3. You do not need to type the local URL manually.

Folders:
- backend: analysis server and Python runtime
- ui: application screen files
- data: user projects
- help/docs: searchable PDF manual
- export: recommended output folder
- config: user settings
- logs: error logs
- sample_data: sample data

Copyright 2026. YUN HO PIL. All rights reserved.
'@
Set-Content -Path (Join-Path $portable "README.txt") -Value $readme -Encoding UTF8

$wrapperCmd = @'
@echo off
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "$direct=Join-Path (Get-Location) 'Rockfall3D.vbs'; if(Test-Path $direct){$p=$direct}else{$roots=@($env:USERPROFILE,(Join-Path $env:USERPROFILE 'OneDrive'),(Join-Path $env:USERPROFILE 'Desktop'),(Join-Path $env:USERPROFILE 'Documents')) | Where-Object { Test-Path $_ }; foreach($root in $roots){$hit=Get-ChildItem -Path $root -Filter Rockfall3D.vbs -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1; if($hit){$p=$hit.FullName; break}}}; if($p){Start-Process wscript.exe -ArgumentList ('\"'+$p+'\"'); exit 0}; exit 1"
if "%ERRORLEVEL%"=="0" exit /b 0
echo Rockfall3D.vbs was not found. Run Rockfall3D.bat from the portable folder.
pause
exit /b 1
'@
$wrapperPath = Join-Path $portable "LaunchRockfall3D.cmd"
Set-Content -Path $wrapperPath -Value $wrapperCmd -Encoding ASCII

$iexpress = Join-Path $env:SystemRoot "System32\iexpress.exe"
if (Test-Path $iexpress) {
  $iexpressWork = Join-Path $env:TEMP "Rockfall3D_IExpress"
  New-Item -ItemType Directory -Force -Path $iexpressWork | Out-Null
  Copy-Item -Path $wrapperPath -Destination (Join-Path $iexpressWork "LaunchRockfall3D.cmd") -Force
  $sedPath = Join-Path $iexpressWork "Rockfall3D_Launcher.sed"
  $tempExePath = Join-Path $iexpressWork "Rockfall3D.exe"
  $exePath = Join-Path $portable "Rockfall3D.exe"
  $sed = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=0
HideExtractAnimation=1
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=
DisplayLicense=
FinishMessage=
TargetName=$tempExePath
FriendlyName=Rockfall3D
AppLaunched=LaunchRockfall3D.cmd
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[SourceFiles]
SourceFiles0=$iexpressWork
[SourceFiles0]
LaunchRockfall3D.cmd=
"@
  Set-Content -Path $sedPath -Value $sed -Encoding ASCII
  try {
    & $iexpress /N $sedPath | Out-Null
    if (Test-Path $tempExePath) {
      Copy-Item -Path $tempExePath -Destination $exePath -Force
    }
  } catch {
    Write-Warning "IExpress launcher EXE was not created: $($_.Exception.Message)"
  }
}

Write-Host "Portable package created:" $portable
