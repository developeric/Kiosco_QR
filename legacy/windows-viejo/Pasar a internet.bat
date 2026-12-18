@echo off
chcp 65001 >nul
rem Uso: arrastrar la copia de seguridad (kiosco-backup-AAAA-MM-DD.json.gz) encima de este archivo.
rem Copia todos los datos del Kiosco de esta PC a una base de Supabase NUEVA y vacia. No toca los datos de esta PC.
rem Guia completa: PASAR-A-INTERNET.txt
echo.
echo  === Pasar el Kiosco a internet: copiar los datos a Supabase ===
echo.
if "%~1"=="" (
  echo  Primero hay que bajar la copia: Kiosco ^> Ajustes ^> Copia de seguridad ^> "Descargar copia de seguridad".
  echo  Despues arrastrar ese archivo encima de "Pasar a internet.bat".
  echo  Pasos completos en PASAR-A-INTERNET.txt
  echo.
  pause
  exit /b 1
)
echo  Archivo: %~1
echo.
echo  Pega la direccion de conexion de Supabase ^(Connect ^> Transaction pooler, con tu contrasena puesta^).
echo  Se pega con clic derecho. Despues apreta Enter.
echo.
set "URL="
set /p "URL=Direccion: "
if not defined URL (
  echo.
  echo  No escribiste nada. Volve a abrirlo y pega la direccion.
  pause
  exit /b 1
)
call "%~dp0arq.bat"
cd /d "%~dp0app"
set "NODE_SKIP_PLATFORM_CHECK=1"
set "DATABASE_URL=%URL%"
"%~dp0node\%ARQ%\node.exe" server\dist\scripts\restaurar-backup.js "%~1"
if errorlevel 1 (
  echo.
  echo  NO se pudo pasar los datos. Lee el mensaje de arriba y mira "PROBLEMAS" en PASAR-A-INTERNET.txt
  pause
  exit /b 1
)
echo.
echo  ------------------------------------------------------------------
echo  Los datos ya estan en internet. Ahora seguir con el PASO 6 de PASAR-A-INTERNET.txt
echo.
echo  Tu CLAVE DE SESIONES para Vercel ^(JWT_SECRET^) es esta, copiala y guardala:
echo.
"%~dp0node\%ARQ%\node.exe" -e "console.log('  ' + require('crypto').randomBytes(32).toString('hex'))"
echo.
echo  ------------------------------------------------------------------
pause
