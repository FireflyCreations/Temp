@echo off
setlocal
title Hearth
cd /d "%~dp0"

set "NODE=node"
where node >nul 2>nul
if errorlevel 1 set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" -e "process.exit(+process.versions.node.split('.')[0]>=22?0:1)" >nul 2>nul
if not errorlevel 1 goto ready

echo Hearth needs Node.js 22 or newer. It is free.
echo.
choice /c YN /m "Install it now"
if errorlevel 2 goto end
winget install --id OpenJS.NodeJS.LTS -e --source winget
set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" -e "process.exit(+process.versions.node.split('.')[0]>=22?0:1)" >nul 2>nul
if not errorlevel 1 goto ready
echo.
echo That did not work. Install Node.js from https://nodejs.org and open this file again.
goto end

:ready
if /i "%~1"=="background" goto run
if exist "data\autostart-asked" goto open
if not exist data mkdir data
echo asked> "data\autostart-asked"
echo.
choice /c YN /m "Start Hearth by itself whenever you sign in to Windows"
if errorlevel 2 goto open
set "HEARTH_CMD=%~f0"
set "HEARTH_DIR=%~dp0."
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Hearth.lnk');$s.TargetPath=$env:HEARTH_CMD;$s.Arguments='background';$s.WorkingDirectory=$env:HEARTH_DIR;$s.WindowStyle=7;$s.Save()"

:open
set "HEARTH_OPEN=1"

:run
echo.
echo Keep this window open. Closing it stops Hearth.
echo.
"%NODE%" server.js
rem 3 means it is already running in another window.
if errorlevel 3 if not errorlevel 4 goto end
set "HEARTH_OPEN="
echo Hearth stopped. Starting it again in 10 seconds. Close this window to stop it.
ping -n 11 127.0.0.1 >nul
goto run

:end
if /i "%~1"=="background" exit /b
echo.
pause
