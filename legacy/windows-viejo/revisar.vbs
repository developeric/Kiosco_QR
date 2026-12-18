'Revisa que esta PC pueda correr el Kiosco ANTES de instalarlo, y lo dice en palabras claras.
'(Windows 7 no trae PowerShell moderno: por eso esto esta hecho en VBScript.)
'Termina con codigo 0 si se puede instalar (puede haber avisos) y 1 si hay algo que lo impide.
Option Explicit
Dim fso, sh, wmi, env, errores, avisos, carpeta, puerto, arq, o, ver, cap, sp, partes, mayor, menor
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
Set env = sh.Environment("Process")
errores = 0 : avisos = 0 : puerto = 3000
carpeta = fso.GetParentFolderName(WScript.ScriptFullName)

arq = "x86"
If LCase(env("PROCESSOR_ARCHITECTURE")) = "amd64" Or LCase(env("PROCESSOR_ARCHITEW6432")) = "amd64" Then arq = "x64"

Sub Bien(t)
  WScript.Echo "  [ OK ] " & t
End Sub
Sub Aviso(t)
  avisos = avisos + 1
  WScript.Echo "  [ !! ] " & t
End Sub
Sub Malo(t)
  errores = errores + 1
  WScript.Echo "  [ XX ] " & t
End Sub

WScript.Echo ""
WScript.Echo "  Revisando que esta PC pueda correr el Kiosco..."
WScript.Echo ""

'1) Windows: 7 con Service Pack 1, 8, 8.1, 10 u 11
On Error Resume Next
Set wmi = GetObject("winmgmts:\\.\root\cimv2")
For Each o In wmi.ExecQuery("SELECT * FROM Win32_OperatingSystem")
  ver = o.Version : cap = o.Caption : sp = o.ServicePackMajorVersion
Next
If Err.Number <> 0 Or IsEmpty(ver) Then
  Err.Clear
  Aviso "No pude saber la version de Windows."
Else
  partes = Split(ver, ".")
  mayor = CInt(partes(0)) : menor = CInt(partes(1))
  If mayor < 6 Or (mayor = 6 And menor = 0) Then
    Malo "Este Windows es demasiado viejo (" & cap & "). Hace falta Windows 7 con Service Pack 1, o uno mas nuevo."
  ElseIf mayor = 6 And menor = 1 And sp < 1 Then
    Malo "Windows 7 sin el Service Pack 1. Instalalo desde Windows Update (Panel de control) y volve a abrir Instalar.bat."
  Else
    Bien Trim(cap) & " - " & IIf32(arq)
  End If
End If
On Error GoTo 0

Function IIf32(a)
  If a = "x64" Then IIf32 = "64 bits" Else IIf32 = "32 bits"
End Function

'2) Los programas del paquete estan completos (si se descomprimio mal faltan archivos)
If Not fso.FileExists(carpeta & "\node\" & arq & "\node.exe") Then Malo "Falta el archivo node\" & arq & "\node.exe: descomprimi de nuevo el zip completo."
If Not fso.FileExists(carpeta & "\app\server\dist\index.js") Then Malo "Falta la carpeta app: descomprimi de nuevo el zip completo."
If Not fso.FileExists(carpeta & "\navegador\" & arq & "\Supermium\chrome.exe") Then Aviso "Falta el navegador del paquete (navegador\" & arq & "). Se va a usar el navegador que tenga la PC, que puede ser demasiado viejo."

'3) Carpeta: tiene que poder escribirse (ahi se guardan todos los datos y las copias)
On Error Resume Next
If Not fso.FolderExists(carpeta & "\datos") Then fso.CreateFolder carpeta & "\datos"
Dim prueba
Set prueba = fso.CreateTextFile(carpeta & "\datos\prueba-escritura.tmp", True)
If Err.Number <> 0 Then
  Err.Clear
  Malo "No se puede escribir en la carpeta " & carpeta & ". Copiala a C:\Kiosco o abri Instalar.bat con clic derecho > Ejecutar como administrador."
Else
  prueba.WriteLine "ok" : prueba.Close
  fso.DeleteFile carpeta & "\datos\prueba-escritura.tmp", True
  Bien "Se puede guardar datos en " & carpeta & "\datos"
End If
On Error GoTo 0

'4) Lugar de la carpeta
Dim ruta, i, raro
ruta = LCase(carpeta) : raro = False
For i = 1 To Len(ruta)
  If Asc(Mid(ruta, i, 1)) < 32 Or Asc(Mid(ruta, i, 1)) > 126 Then raro = True
Next
If InStr(ruta, "\downloads\") > 0 Or InStr(ruta, "\descargas\") > 0 Or InStr(ruta, "\desktop\") > 0 Or InStr(ruta, "\escritorio\") > 0 Or InStr(ruta, "onedrive") > 0 Or InStr(ruta, "\temp\") > 0 Then
  Aviso "La carpeta esta en " & carpeta & ". Conviene moverla a C:\Kiosco."
ElseIf raro Then
  Aviso "La ruta " & carpeta & " tiene tildes o letras raras. Mejor moverla a C:\Kiosco."
Else
  Bien "Carpeta bien ubicada (" & carpeta & ")"
End If

'5) Puerto: otro programa no puede estar usando el 3000 (si es el propio Kiosco ya prendido, esta bien)
Dim ex, salida, http, esElKiosco
Set ex = sh.Exec("cmd /c netstat -ano | findstr "":" & puerto & " "" | findstr LISTENING")
salida = ex.StdOut.ReadAll
If Len(Trim(salida)) > 0 Then
  esElKiosco = False
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP")
  http.setTimeouts 2000, 2000, 2000, 2000
  http.open "GET", "http://127.0.0.1:" & puerto & "/api/salud", False
  http.send
  If Err.Number = 0 Then If InStr(http.responseText, """ok"":true") > 0 Then esElKiosco = True
  Err.Clear
  On Error GoTo 0
  If esElKiosco Then
    Bien "El Kiosco ya esta prendido (puerto " & puerto & ")"
  Else
    Malo "Otro programa esta usando el puerto " & puerto & ", que el Kiosco necesita. Cerra ese programa (o reinicia la PC) y proba de nuevo."
  End If
Else
  Bien "Puerto " & puerto & " libre"
End If

'6) Memoria y disco (PC humilde)
On Error Resume Next
Dim ram, libre
For Each o In wmi.ExecQuery("SELECT TotalPhysicalMemory FROM Win32_ComputerSystem")
  ram = Round(o.TotalPhysicalMemory / 1073741824, 1)
Next
If Not IsEmpty(ram) Then
  If ram < 1.5 Then
    Aviso "Esta PC tiene " & ram & " GB de memoria. Va a andar muy lenta; cerra otros programas mientras se usa el Kiosco."
  ElseIf ram < 2 Then
    Aviso "Esta PC tiene " & ram & " GB de memoria. Va a andar, pero conviene no tener otros programas abiertos."
  Else
    Bien "Memoria: " & ram & " GB"
  End If
End If
libre = Round(fso.GetDrive(fso.GetDriveName(carpeta)).FreeSpace / 1073741824, 1)
If Not Err.Number <> 0 Then
  If libre < 2 Then Aviso "Quedan solo " & libre & " GB libres en el disco. Conviene liberar espacio." Else Bien "Espacio libre en disco: " & libre & " GB"
End If
Err.Clear
On Error GoTo 0

'7) Fecha y hora de la PC: si estan mal (pila de la placa gastada), las ventas y el Panel salen con fechas equivocadas
On Error Resume Next
If fso.FileExists(carpeta & "\fecha-paquete.txt") Then
  Dim f, t, armado
  Set f = fso.OpenTextFile(carpeta & "\fecha-paquete.txt", 1)
  t = Trim(f.ReadLine) : f.Close
  armado = DateSerial(CInt(Left(t, 4)), CInt(Mid(t, 6, 2)), CInt(Mid(t, 9, 2)))
  If Date < armado Then
    Aviso "La fecha de la PC (" & Date & ") es ANTERIOR a la del programa. Corregi la fecha y hora de Windows: sino las ventas quedan con fechas equivocadas."
  Else
    Bien "Fecha y hora de la PC: " & Date & " " & Time & " (verificala: tiene que ser la de hoy)"
  End If
Else
  Bien "Fecha y hora de la PC: " & Date & " " & Time & " (verificala: tiene que ser la de hoy)"
End If
Err.Clear
On Error GoTo 0

WScript.Echo ""
If errores > 0 Then
  WScript.Echo "  NO SE PUEDE INSTALAR todavia: hay " & errores & " problema(s) marcados con [ XX ] arriba."
  WScript.Quit 1
End If
If avisos > 0 Then
  WScript.Echo "  Se puede instalar, con " & avisos & " aviso(s) de arriba."
Else
  WScript.Echo "  Todo en orden."
End If
WScript.Quit 0
