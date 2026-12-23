@echo off
chcp 65001 >nul
title Prancheta - Atualizacao automatica
cd /d "%~dp0"
echo.
echo  Prancheta - atualizacao automatica a partir do GitHub
echo  -----------------------------------------------------
echo  Cria duas tarefas no Agendador de Tarefas do Windows:
echo   - ao entrar no Windows
echo   - a cada 10 minutos
echo  Elas trazem para esta pasta o que for enviado ao GitHub, sem abrir janela.
echo  Se houver alteracoes suas sem commit, nada e mexido.
echo.

if /i "%~1"=="remover" (
  schtasks /Delete /F /TN "Prancheta - atualizar do GitHub (10 min)" >nul 2>nul
  schtasks /Delete /F /TN "Prancheta - atualizar do GitHub (ao entrar)" >nul 2>nul
  echo  Atualizacao automatica desligada.
  pause
  exit /b 0
)

set "ALVO=wscript.exe \"%~dp0atualizar-oculto.vbs\""
schtasks /Create /F /TN "Prancheta - atualizar do GitHub (10 min)" /SC MINUTE /MO 10 /TR "%ALVO%" >nul
if errorlevel 1 goto erro
schtasks /Create /F /TN "Prancheta - atualizar do GitHub (ao entrar)" /SC ONLOGON /TR "%ALVO%" >nul
if errorlevel 1 goto erro

echo  Pronto. Rodando a primeira atualizacao agora...
call "%~dp0Atualizar do GitHub.bat"
echo.
echo  Registro das atualizacoes: %LOCALAPPDATA%\Prancheta\atualizar.log
echo  Para desligar: rode "Instalar atualizacao automatica.bat remover"
echo.
pause
exit /b 0

:erro
echo.
echo  Nao foi possivel criar as tarefas. Tente clicar com o botao direito
echo  neste arquivo e escolher "Executar como administrador".
echo.
pause
exit /b 1
