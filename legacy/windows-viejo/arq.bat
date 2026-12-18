@echo off
rem Averigua si Windows es de 32 o de 64 bits y deja el resultado en la variable ARQ (x86 o x64).
set "ARQ=x86"
if /i "%PROCESSOR_ARCHITECTURE%"=="AMD64" set "ARQ=x64"
if /i "%PROCESSOR_ARCHITEW6432%"=="AMD64" set "ARQ=x64"
rem Solo para pruebas: KIOSCO_ARQ=x86 fuerza el Node de 32 bits en una PC de 64.
if defined KIOSCO_ARQ set "ARQ=%KIOSCO_ARQ%"
