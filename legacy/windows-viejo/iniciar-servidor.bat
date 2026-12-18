@echo off
rem Prende el servidor del kiosco (los datos quedan en la carpeta "datos", al lado de esta).
call "%~dp0arq.bat"
cd /d "%~dp0app"
set "DATOS_DIR=%~dp0datos"
set "PORT=3000"
if not exist "%~dp0datos" mkdir "%~dp0datos"
rem Si existe copias-extra.txt (con una carpeta o pendrive adentro, ej: E:\CopiasKiosco), tambien se guardan ahi las copias.
if exist "%~dp0copias-extra.txt" set /p COPIAS_EXTRA_DIR=<"%~dp0copias-extra.txt"
"%~dp0node\%ARQ%\node.exe" server\dist\index.js > "%~dp0datos\kiosco.log" 2>&1
