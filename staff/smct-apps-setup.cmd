@echo off
title SMCT apps setup
echo.
echo  SMCT : installing 5 company app shortcuts on the desktop ...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $p=Join-Path $env:TEMP 'smct-setup.ps1'; Invoke-WebRequest -UseBasicParsing 'https://www.smct00.co.kr/staff/setup.ps1' -OutFile $p; & $p"
echo.
pause
