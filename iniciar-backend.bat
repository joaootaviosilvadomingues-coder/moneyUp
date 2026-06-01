@echo off
title FinanceFlow Backend Server
echo ============================================================
echo   FinanceFlow - Iniciando Servidor Backend Portatil
echo ============================================================
echo.

:: Define a pasta node-bin local como parte do PATH temporario
set PATH=%~dp0node-bin;%PATH%

:: Entra na pasta do backend e inicia o servidor
cd %~dp0backend
node server.js

if errorlevel 1 (
    echo.
    echo [ERRO] O servidor parou inesperadamente.
    echo Verifique os erros acima.
)
pause
