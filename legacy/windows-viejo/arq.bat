@echo off
rem Averigua si Windows es de 32 o de 64 bits y deja el resultado en la variable ARQ (x86 o x64).
set "ARQ=x86"
if /i "%PROCESSOR_ARCHITECTURE%"=="AMD64" set "ARQ=x64"
if /i "%PROCESSOR_ARCHITEW6432%"=="AMD64" set "ARQ=x64"
