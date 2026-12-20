@echo off
rem Double-click to open the STAT 940 study room (Windows).
cd /d "%~dp0"
where py >nul 2>nul && (py -3 serve.py & goto :eof)
where python >nul 2>nul && (python serve.py & goto :eof)
echo Python 3 was not found. Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH", then open this file again.
pause
