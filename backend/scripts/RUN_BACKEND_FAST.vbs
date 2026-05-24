Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
backendDir = fso.GetParentFolderName(scriptDir)
pythonExe = backendDir & "\python\pythonw.exe"
servePy = scriptDir & "\serve_ui.py"
shell.CurrentDirectory = fso.GetParentFolderName(backendDir)
If fso.FileExists(pythonExe) And fso.FileExists(servePy) Then
    shell.Run Chr(34) & pythonExe & Chr(34) & " -B " & Chr(34) & servePy & Chr(34), 0, False
Else
    MsgBox "Portable backend files were not found." & vbCrLf & pythonExe & vbCrLf & servePy, vbCritical, "Rockfall3D"
End If
