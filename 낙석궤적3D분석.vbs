Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

appDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = appDir

cmdFile = appDir & "\낙석궤적3D분석 실행.cmd"

If fso.FileExists(cmdFile) Then
    shell.Run """" & cmdFile & """", 1, False
Else
    MsgBox "실행 파일을 찾을 수 없습니다: " & cmdFile, vbCritical, "3D Rockfall Trajectory Analysis"
End If