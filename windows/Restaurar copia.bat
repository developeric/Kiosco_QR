@echo off
chcp 65001 >nul
rem Uso: arrastrar el archivo de copia (kiosco-copia-AAAA-MM-DD.json.gz) encima de este archivo.
rem Solo funciona con los datos VACIOS (una PC nueva): nunca pisa datos que ya existen.
if "%~1"=="" (
  echo.
  echo  Arrastra el archivo de la copia de seguridad encima de "Restaurar copia.bat".
  echo.
  pause
  exit /b 1
)
cd /d "%~dp0app"
set "DATOS_DIR=%~dp0datos"
"%~dp0node\node.exe" server\dist\scripts\restaurar-backup.js "%~1"
echo.
pause
