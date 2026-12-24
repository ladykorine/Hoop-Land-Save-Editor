@echo off
cd /d "%~dp0"
runtime\python.exe -I -B editor\launch.py --check %*
echo Check finished with exit code %errorlevel%.
pause
