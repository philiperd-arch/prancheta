@echo off
rem Prancheta - traz para esta pasta as mudancas enviadas ao GitHub (git pull).
rem Roda sozinho pelo Agendador de Tarefas (ver "Instalar atualizacao automatica.bat").
rem Seguro: se houver alteracoes suas ainda sem commit, nao faz nada e tenta na proxima vez.
setlocal EnableDelayedExpansion
cd /d "%~dp0"

set "LOGDIR=%LOCALAPPDATA%\Prancheta"
if not exist "%LOGDIR%" mkdir "%LOGDIR%"
set "LOG=%LOGDIR%\atualizar.log"

rem Git: o do PATH ou o que vem junto com o GitHub Desktop.
set "GIT="
where git >nul 2>nul && set "GIT=git"
if not defined GIT (
  for /f "delims=" %%D in ('dir /b /ad /o-d "%LOCALAPPDATA%\GitHubDesktop\app-*" 2^>nul') do (
    if not defined GIT if exist "%LOCALAPPDATA%\GitHubDesktop\%%D\resources\app\git\cmd\git.exe" set "GIT=%LOCALAPPDATA%\GitHubDesktop\%%D\resources\app\git\cmd\git.exe"
  )
)
if not defined GIT (
  echo %date% %time% - Git nao encontrado. Instale o GitHub Desktop.>>"%LOG%"
  exit /b 1
)

rem So na branch main.
for /f "delims=" %%B in ('""%GIT%" rev-parse --abbrev-ref HEAD"') do set "BRANCH=%%B"
if /i not "!BRANCH!"=="main" (
  echo %date% %time% - Pulado: a pasta esta na branch !BRANCH!, nao na main.>>"%LOG%"
  exit /b 0
)

rem Alteracoes locais sem commit: nao mexe em nada.
set "SUJO="
for /f "delims=" %%L in ('""%GIT%" status --porcelain --untracked-files=no"') do set "SUJO=1"
if defined SUJO (
  echo %date% %time% - Pulado: ha alteracoes sem commit nesta pasta.>>"%LOG%"
  exit /b 0
)

"%GIT%" pull --ff-only --quiet >>"%LOG%" 2>&1
if errorlevel 1 (
  echo %date% %time% - Falhou o pull ^(sem internet ou historico diferente^).>>"%LOG%"
  exit /b 1
)
for /f "delims=" %%H in ('""%GIT%" log -1 --oneline --no-decorate"') do echo %date% %time% - Em dia: %%H>>"%LOG%"
exit /b 0
