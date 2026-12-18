@echo off
echo.
echo  === Kiosco: instalacion (Windows 7 / 8 / 8.1) ===
cscript //nologo "%~dp0revisar.vbs"
if errorlevel 1 (
  echo.
  echo  La instalacion se detuvo. Resolve lo que dice arriba y volve a abrir Instalar.bat.
  pause
  exit /b 1
)
echo.
echo  Instalando el Kiosco en esta PC...
cscript //nologo "%~dp0crear-accesos.vbs"
echo  Listo. Ahora se abre el Kiosco...
wscript.exe "%~dp0Abrir Kiosco.vbs"
echo.
echo  Se abre desde el icono "Kiosco" del escritorio, en su propia ventana.
echo  El Kiosco se prende y se abre solo cada vez que se inicia Windows.
echo.
pause
