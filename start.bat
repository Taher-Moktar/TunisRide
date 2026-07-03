@echo off
title TunisRide - Démarrage
color 0A
cls
echo ================================
echo    TUNISRIDE - DEMARRAGE
echo ================================
echo.
echo [1/4] Démarrage MySQL XAMPP...
net start mysql 2>nul || net start mysql80 2>nul || echo    MySQL déjà en cours ou XAMPP non installé.
timeout /t 3 /nobreak >nul
echo.
echo [2/4] Vérification base de données admin...
cd /d C:\Users\taher\tunisride\backend
node reset-admin.js
if %errorlevel% neq 0 (
  echo    [WARN] reset-admin.js ignoré ^(MySQL non disponible^)
)
timeout /t 2 /nobreak >nul
echo.
echo [3/4] Démarrage Backend ^(port 5000^)...
start "TunisRide Backend" cmd /k "cd /d C:\Users\taher\tunisride\backend && npm run dev"
timeout /t 5 /nobreak >nul
echo.
echo [4/4] Démarrage Frontend ^(port 3000^)...
start "TunisRide Frontend" cmd /k "cd /d C:\Users\taher\tunisride\frontend && npm start"
echo.
echo ================================
echo    TUNISRIDE EST PRET !
echo ================================
echo.
echo Backend  : http://localhost:5000
echo Frontend : http://localhost:3000
echo Admin    : admin@tunisride.tn
echo Password : Admin@1234
echo.
echo Appuyez sur une touche pour fermer cette fenêtre...
pause >nul
