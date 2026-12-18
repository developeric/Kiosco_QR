@echo off
chcp 65001 >nul
rem Apaga el servidor del kiosco (por ejemplo, antes de copiar la carpeta "datos" o de actualizar).
for /f "tokens=5" %%p in ('netstat -ano ^| findstr "127.0.0.1:3000" ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
echo  Kiosco cerrado.
ping -n 4 127.0.0.1 >nul
