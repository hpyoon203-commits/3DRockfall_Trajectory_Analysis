# Rockfall3D Diagnostics
# Place this file inside C:\3D Rockfall Trajectory Analysis.
# Right-click -> Run with PowerShell, or run:
# powershell -ExecutionPolicy Bypass -File .\DIAGNOSTICS.ps1

$ErrorActionPreference = "Continue"
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $AppDir

$LogDir = Join-Path $AppDir "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$Report = Join-Path $LogDir "diagnostics_report.txt"

function Add-Line($Text="") {
    Add-Content -Path $Report -Value $Text -Encoding UTF8
}

if (Test-Path $Report) { Remove-Item $Report -Force }

Add-Line "============================================================"
Add-Line "Rockfall3D Diagnostics Report"
Add-Line "Created: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Add-Line "AppDir: $AppDir"
Add-Line "============================================================"
Add-Line ""

Add-Line "[1] Folder structure"
$required = @("backend","config","data","docs","export","help","logs","sample_data","ui")
foreach ($d in $required) {
    $p = Join-Path $AppDir $d
    if (Test-Path $p) {
        Add-Line "OK      $d"
    } else {
        Add-Line "MISSING $d"
    }
}
Add-Line ""

Add-Line "[2] Executable files"
Get-ChildItem -Path $AppDir -Filter *.exe -ErrorAction SilentlyContinue | ForEach-Object {
    Add-Line ("EXE     {0}  {1:N0} bytes" -f $_.Name, $_.Length)
}
Add-Line ""

Add-Line "[3] Batch / script files"
Get-ChildItem -Path $AppDir -Include *.bat,*.cmd,*.vbs,*.ps1 -File -ErrorAction SilentlyContinue | ForEach-Object {
    Add-Line ("SCRIPT  {0}  {1:N0} bytes" -f $_.Name, $_.Length)
}
Add-Line ""

Add-Line "[4] Non-ASCII or space path check"
if ($AppDir -match "\s") { Add-Line "WARNING AppDir contains spaces: $AppDir" } else { Add-Line "OK AppDir has no spaces" }
if ($AppDir -cmatch "[^\x00-\x7F]") { Add-Line "WARNING AppDir contains non-ASCII characters: $AppDir" } else { Add-Line "OK AppDir contains only ASCII characters" }

Get-ChildItem -Path $AppDir -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.FullName -cmatch "[^\x00-\x7F]") {
        Add-Line "WARNING Non-ASCII file path: $($_.FullName)"
    }
}
Add-Line ""

Add-Line "[5] Python availability"
try {
    $py = Get-Command python -ErrorAction SilentlyContinue
    if ($py) {
        Add-Line "python: $($py.Source)"
        $ver = & python --version 2>&1
        Add-Line "python version: $ver"
    } else {
        Add-Line "python: NOT FOUND in PATH"
    }
} catch {
    Add-Line "python check error: $($_.Exception.Message)"
}
Add-Line ""

Add-Line "[6] Disk and permission check"
try {
    $testFile = Join-Path $LogDir "write_test.tmp"
    "write test $(Get-Date)" | Set-Content -Path $testFile -Encoding UTF8
    Remove-Item $testFile -Force
    Add-Line "OK write permission in logs folder"
} catch {
    Add-Line "ERROR no write permission in logs folder: $($_.Exception.Message)"
}

try {
    $drive = Get-PSDrive -Name ([System.IO.Path]::GetPathRoot($AppDir).Substring(0,1))
    Add-Line ("Drive {0}: Free {1:N2} GB / Used {2:N2} GB" -f $drive.Name, ($drive.Free/1GB), ($drive.Used/1GB))
} catch {
    Add-Line "Drive check error: $($_.Exception.Message)"
}
Add-Line ""

Add-Line "[7] Recent logs"
Get-ChildItem -Path $LogDir -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 20 | ForEach-Object {
    Add-Line ("LOG     {0}  {1}  {2:N0} bytes" -f $_.LastWriteTime.ToString("yyyy-MM-dd HH:mm:ss"), $_.Name, $_.Length)
}

Add-Line ""
Add-Line "============================================================"
Add-Line "End of report"
Add-Line "============================================================"

Write-Host ""
Write-Host "Diagnostics completed."
Write-Host "Report saved to:"
Write-Host $Report
Write-Host ""
Read-Host "Press Enter to close"
