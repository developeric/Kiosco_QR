@echo off
rem Prende el servidor del kiosco (los datos quedan en la carpeta "datos", al lado de esta).
call "%~dp0arq.bat"
cd /d "%~dp0app"
set "DATOS_DIR=%~dp0datos"
set "PORT=3000"
if not exist "%~dp0datos" mkdir "%~dp0datos"
rem Si existe copias-extra.txt (con una carpeta o pendrive adentro, ej: E:\CopiasKiosco), tambien se guardan ahi las copias.
if exist "%~dp0copias-extra.txt" set /p COPIAS_EXTRA_DIR=<"%~dp0copias-extra.txt"
rem Node 18 pide Windows 8.1 o mas nuevo; esta variable lo deja arrancar en Windows 7 y 8.
set "NODE_SKIP_PLATFORM_CHECK=1"
rem La base viene ya creada (plantilla): la primera vez solo se copia. Crearla de cero no entra en la memoria de un Node de 32 bits.
set "PLANTILLA_BASE=%~dp0plantilla\base"
rem Estas dos opciones de Node bajan unos 70 MB de memoria sin afectar la velocidad (importante en PCs con 2 GB).
"%~dp0node\%ARQ%\node.exe" --liftoff-only --wasm-lazy-compilation server\dist\index.js > "%~dp0datos\kiosco.log" 2>&1
