'Abre el kiosco: si el servidor no esta prendido lo prende (sin ventana negra) y abre la app en su propia ventana
'(con el navegador moderno que viene en el paquete). Con el argumento "solo-servidor" solo prende el servidor.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
base = fso.GetParentFolderName(WScript.ScriptFullName)

arq = "x86"
Set env = sh.Environment("Process")
If LCase(env("PROCESSOR_ARCHITECTURE")) = "amd64" Or LCase(env("PROCESSOR_ARCHITEW6432")) = "amd64" Then arq = "x64"

Function Andando()
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP")
  http.setTimeouts 1000, 1000, 1000, 1000
  http.open "GET", "http://127.0.0.1:3000/api/salud", False
  http.send
  Andando = (Err.Number = 0 And http.Status = 200)
  On Error GoTo 0
End Function

If Not Andando() Then
  sh.Run """" & base & "\iniciar-servidor.bat""", 0, False
  For i = 1 To 180
    If Andando() Then Exit For
    WScript.Sleep 500
  Next
End If

If WScript.Arguments.Count = 0 Then
  navegador = base & "\navegador\" & arq & "\Supermium\chrome.exe"
  If fso.FileExists(navegador) Then
    If Not fso.FolderExists(base & "\datos") Then fso.CreateFolder base & "\datos"
    sh.Run """" & navegador & """ --app=http://localhost:3000 --user-data-dir=""" & base & "\datos\navegador"" --no-first-run --no-default-browser-check --disable-gpu", 1, False
  Else
    sh.Run "http://localhost:3000"
  End If
End If
