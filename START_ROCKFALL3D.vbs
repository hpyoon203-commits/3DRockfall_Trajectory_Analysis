Option Explicit
Dim fso, shell, appDir, exePath
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
exePath = appDir & "\Rockfall3D.exe"
If fso.FileExists(exePath) Then
    shell.CurrentDirectory = appDir
    shell.Run """" & exePath & """", 1, False
Else
    MsgBox "Rockfall3D.exe 파일을 찾을 수 없습니다." & vbCrLf & exePath, vbCritical, "3D Rockfall Trajectory Analysis"
End If
