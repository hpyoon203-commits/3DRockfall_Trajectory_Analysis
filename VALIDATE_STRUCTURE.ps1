$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Report = Join-Path $Root "logs\COMPLIANCE_RUNTIME_REPORT.txt"
New-Item -ItemType Directory -Force -Path (Join-Path $Root "logs") | Out-Null
$requiredDirs = @("backend","config","data","docs","export","help","logs","sample_data","ui")
$requiredFiles = @("Rockfall3D.exe")
$lines = @()
$lines += "3D Rockfall Trajectory Analysis - Runtime Structure Check"
$lines += "Checked at: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
$lines += "Root: $Root"
$lines += ""
$lines += "[Folders]"
foreach ($d in $requiredDirs) {
    $p = Join-Path $Root $d
    if (Test-Path $p) { $lines += "OK      $d" } else { $lines += "MISSING $d" }
}
$lines += ""
$lines += "[Files]"
foreach ($f in $requiredFiles) {
    $p = Join-Path $Root $f
    if (Test-Path $p) { $lines += "OK      $f" } else { $lines += "MISSING $f" }
}
$lines += ""
$lines += "[Path Check]"
if ($Root -match "\s") { $lines += "WARN    Folder path contains spaces. Recommended: C:\3DRockfall_Trajectory_Analysis" } else { $lines += "OK      No spaces in path." }
if ($Root -match "[가-힣]") { $lines += "WARN    Folder path contains Korean characters. Recommended: C:\3DRockfall_Trajectory_Analysis" } else { $lines += "OK      No Korean characters in path." }
$lines += ""
$lines += "[Note]"
$lines += "This script checks runtime structure only. It cannot verify internal UI menus, DEM rendering, GIS analysis, simulation, PDF/QGIS/MP4 exports without source-code or functional test execution."
$lines | Set-Content -Path $Report -Encoding UTF8
notepad $Report
