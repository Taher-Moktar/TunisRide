@echo off
setlocal
title TunisRide - Demarrage
cd /d "%~dp0"

echo [0/3] Demarrage MySQL (XAMPP)...
net start mysql 2>nul || net start mysql80 2>nul || echo    MySQL deja lance ou gere par XAMPP.

echo [1/3] Verification du compte admin...
pushd backend
node reset-admin.js || echo    [WARN] reset-admin ignore (MySQL indisponible ou .env incomplet)
popd

echo [2/3] Demarrage du backend (port 5000)...
start "TunisRide Backend" /D "%~dp0backend" cmd /k npm run dev
timeout /t 5 /nobreak >nul

echo [3/3] Demarrage du frontend (port 3000)...
start "TunisRide Frontend" /D "%~dp0frontend" cmd /k npm start

echo.
echo Backend  : http://localhost:5000
echo Frontend : http://localhost:3000
endlocal
