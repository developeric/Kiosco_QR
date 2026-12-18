@echo off
rem Uso: arrastrar el archivo de copia (kiosco-copia-....json.gz) encima de este archivo.
rem Solo funciona con los datos VACIOS (una PC nueva): nunca pisa datos que ya existen.
call "%~dp0arq.bat"
if "%~1"=="" (
  echo.
  echo  Arrastra el archivo de la copia de seguridad encima de "Restaurar copia.bat".
  echo.
  pause
  exit /b 1
)
cd /d "%~dp0app"
set "NODE_SKIP_PLATFORM_CHECK=1"
set "PLANTILLA_BASE=%~dp0plantilla\base"
set "DATOS_DIR=%~dp0datos"
"%~dp0node\%ARQ%\node.exe" server\dist\scripts\restaurar-backup.js "%~1"
echo.
pause
