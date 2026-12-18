' Abre el kiosco: si el servidor no esta prendido lo prende (sin ventana negra) y abre la app en el navegador.
' Con el argumento "solo-servidor" prende el servidor y no abre el navegador (lo usa el arranque con Windows).
Set sh = CreateObject("WScript.Shell")
base = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)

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

If WScript.Arguments.Count = 0 Then sh.Run "http://localhost:3000"
