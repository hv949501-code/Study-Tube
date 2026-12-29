@echo off
cd /d "%~dp0"
git add .
git commit -m "Auto update %date% %time%"
git push
pause
