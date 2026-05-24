Option Explicit
Dim fso, shell, appDir, desktop, shortcut, lnk
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
desktop = shell.SpecialFolders("Desktop")
Set shortcut = shell.CreateShortcut(desktop & "\3D Rockfall Trajectory Analysis.lnk")
shortcut.TargetPath = appDir & "\START_ROCKFALL3D.vbs"
shortcut.WorkingDirectory = appDir
shortcut.Description = "3D Rockfall Trajectory Analysis 실행"
shortcut.Save
MsgBox "바탕화면 바로가기를 만들었습니다.", vbInformation, "3D Rockfall Trajectory Analysis"
