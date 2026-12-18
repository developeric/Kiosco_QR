'Crea el icono "Kiosco" en el escritorio y hace que el servidor se prenda solo cuando se inicia Windows.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
base = fso.GetParentFolderName(WScript.ScriptFullName)

arq = "x86"
Set env = sh.Environment("Process")
If LCase(env("PROCESSOR_ARCHITECTURE")) = "amd64" Or LCase(env("PROCESSOR_ARCHITEW6432")) = "amd64" Then arq = "x64"

Set l = sh.CreateShortcut(sh.SpecialFolders("Desktop") & "\Kiosco.lnk")
l.TargetPath = "wscript.exe"
l.Arguments = """" & base & "\Abrir Kiosco.vbs"""
l.WorkingDirectory = base
l.Description = "Abrir el Kiosco"
If fso.FileExists(base & "\navegador\" & arq & "\Supermium\chrome.exe") Then l.IconLocation = base & "\navegador\" & arq & "\Supermium\chrome.exe,0"
l.Save

Set l = sh.CreateShortcut(sh.SpecialFolders("Startup") & "\Kiosco (servidor).lnk")
l.TargetPath = "wscript.exe"
l.Arguments = """" & base & "\Abrir Kiosco.vbs"" solo-servidor"
l.WorkingDirectory = base
l.WindowStyle = 7
l.Save
WScript.Echo "  Accesos directos creados."
