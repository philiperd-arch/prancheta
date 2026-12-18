@echo off
chcp 65001 >nul
title Prancheta - Corretor no celular
cd /d "%~dp0"

rem Abre o corretor de cartoes para o celular, na mesma rede Wi-Fi deste computador.
rem Usa a porta 5174 (o editor continua na 5173).
set PORTA=5174

where node >nul 2>nul
if errorlevel 1 (
  for %%P in ("%ProgramFiles%\nodejs" "%LOCALAPPDATA%\Programs\nodejs") do if exist "%%~P\node.exe" set "PATH=%%~P;%PATH%"
)
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js nao foi encontrado. Abra primeiro o "Abrir editor.bat" para instalar o que falta.
  pause
  exit /b 1
)
if not exist "node_modules\vite\bin\vite.js" (
  echo As dependencias ainda nao estao instaladas neste computador.
  echo Abra primeiro o "Abrir editor.bat" uma vez, feche, e depois abra este atalho de novo.
  pause
  exit /b 1
)

echo.
echo ================================================================
echo  CORRETOR DE CARTOES NO CELULAR
echo ================================================================
echo.
echo  1. Ligue o celular na MESMA rede Wi-Fi deste computador.
echo  2. No navegador do celular (Chrome), digite o endereco:
echo.
for /f "usebackq delims=" %%A in (`powershell -NoProfile -Command "Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' -and $_.PrefixOrigin -ne 'WellKnown' } | ForEach-Object { $_.IPAddress }"`) do echo        http://%%A:%PORTA%/corretor.html
echo.
echo  3. No menu do Chrome, toque em "Adicionar a tela inicial" para
echo     ter o icone do Corretor.
echo.
echo  Se o Windows perguntar sobre o Firewall, permita em "Redes privadas".
echo  Mantenha esta janela aberta enquanto estiver corrigindo.
echo ================================================================
echo.
set PRANCHETA_CORRETOR=1
node "node_modules\vite\bin\vite.js" --host 0.0.0.0 --port %PORTA% --strictPort
if errorlevel 1 pause
