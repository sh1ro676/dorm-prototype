@echo off
cd /d "%~dp0"
echo Starting local preview at http://127.0.0.1:8099/ ...
start "dorm preview" cmd /c "npm start"
timeout /t 3 >nul
start "" "http://127.0.0.1:8099/"