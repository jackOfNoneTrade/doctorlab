@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   PHDLAB — MI4090 OOP (VanPhong Exam Studio)
echo   Mo trinh duyet tai: http://localhost:3000
echo ============================================================
start "" http://localhost:3000
node ".\node_modules\vite\bin\vite.js" --port=3000 --host=0.0.0.0
pause
