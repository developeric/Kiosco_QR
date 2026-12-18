@echo off
chcp 65001 >nul
echo.
echo  === Kiosco: instalacion ===
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0revisar.ps1" -Carpeta "%~dp0."
if errorlevel 1 (
  echo.
  echo  La instalacion se detuvo. Resolve lo que dice arriba y volve a abrir Instalar.bat.
  pause
  exit /b 1
)
echo.
echo  Instalando el Kiosco en esta PC...
echo.
rem 1) Acceso directo en el escritorio
powershell -NoProfile -Command "$s=New-Object -ComObject WScript.Shell; $l=$s.CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Kiosco.lnk'); $l.TargetPath='wscript.exe'; $l.Arguments='\"%~dp0Abrir Kiosco.vbs\"'; $l.WorkingDirectory='%~dp0'; $l.Description='Abrir el Kiosco'; $l.Save()"
rem 2) El servidor se prende solo cuando se inicia Windows (sin abrir ventanas)
powershell -NoProfile -Command "$s=New-Object -ComObject WScript.Shell; $l=$s.CreateShortcut([Environment]::GetFolderPath('Startup')+'\Kiosco (servidor).lnk'); $l.TargetPath='wscript.exe'; $l.Arguments='\"%~dp0Abrir Kiosco.vbs\" solo-servidor'; $l.WorkingDirectory='%~dp0'; $l.WindowStyle=7; $l.Save()"
echo  Listo. Ahora se abre el Kiosco...
wscript.exe "%~dp0Abrir Kiosco.vbs"
echo.
echo  En el navegador: menu (los tres puntos) ^> "Instalar Kiosco" o "Guardar y compartir" ^> "Instalar como aplicacion".
echo  Despues se abre desde su propio icono. El servidor se prende solo con Windows.
echo.
pause
