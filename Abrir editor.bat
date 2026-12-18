@echo off
chcp 65001 >nul
title Prancheta - Editor de provas
cd /d "%~dp0"

set PORTA=5173
set ENDERECO=http://127.0.0.1:%PORTA%

rem Se o editor ja estiver rodando, so abre o navegador.
netstat -ano | findstr /r /c:"127.0.0.1:%PORTA% .*LISTENING" >nul
if not errorlevel 1 (
  echo O editor ja esta rodando. Abrindo %ENDERECO% ...
  start "" "%ENDERECO%"
  timeout /t 3 >nul
  exit /b 0
)

rem Procura o Node.js tambem nas pastas de instalacao, caso o PATH ainda nao tenha sido atualizado.
call :procurar_node
if errorlevel 1 (
  echo O Node.js nao esta instalado neste computador. Ele e necessario para rodar o editor.
  echo.
  choice /c SN /m "Instalar o Node.js LTS agora pelo winget"
  if errorlevel 2 goto sem_node
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  call :procurar_node
  if errorlevel 1 (
    echo.
    echo A instalacao terminou, mas o Node.js ainda nao foi encontrado.
    echo Feche esta janela e abra o atalho de novo. Se continuar, reinicie o computador.
    pause
    exit /b 1
  )
)

rem Com as dependencias ja instaladas, o editor roda direto pelo Node, sem precisar do pnpm.
rem A pasta node_modules e de cada computador: se veio incompleta pelo Dropbox (de outro PC),
rem ela e apagada e instalada de novo.
if not exist "node_modules\vite\bin\vite.js" (
  if exist "node_modules" (
    echo A pasta node_modules esta incompleta ^(provavelmente veio de outro computador pelo Dropbox^).
    echo Apagando e instalando de novo neste computador...
    rmdir /s /q "node_modules"
  )
  echo Instalando as dependencias do editor...
  where pnpm >nul 2>nul
  if errorlevel 1 (
    call npm install -g pnpm
    set "PATH=%APPDATA%\npm;%PATH%"
  )
  call pnpm install
  if errorlevel 1 (
    echo Falha ao instalar as dependencias.
    pause
    exit /b 1
  )
)
if not exist "node_modules\vite\bin\vite.js" (
  echo.
  echo As dependencias foram instaladas, mas o vite nao foi encontrado.
  echo Apague a pasta node_modules e abra este atalho de novo.
  pause
  exit /b 1
)

rem Pede ao Dropbox para nao sincronizar a node_modules entre computadores.
powershell -NoProfile -Command "try { Set-Content -LiteralPath 'node_modules' -Stream com.dropbox.ignored -Value 1 -ErrorAction Stop } catch {}" >nul 2>nul

echo.
echo Iniciando o editor em %ENDERECO%
echo Mantenha esta janela aberta enquanto usa o editor. Para encerrar, feche a janela ou aperte Ctrl+C.
echo.
node "node_modules\vite\bin\vite.js" --host 127.0.0.1 --port %PORTA% --strictPort --open
if errorlevel 1 pause
exit /b

:procurar_node
where node >nul 2>nul && exit /b 0
for %%P in ("%ProgramFiles%\nodejs" "%LOCALAPPDATA%\Programs\nodejs") do (
  if exist "%%~P\node.exe" (
    set "PATH=%%~P;%PATH%"
    exit /b 0
  )
)
exit /b 1

:sem_node
echo.
echo Para instalar manualmente, baixe a versao LTS em https://nodejs.org e depois abra este atalho de novo.
start "" "https://nodejs.org"
pause
exit /b 1
