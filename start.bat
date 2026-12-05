@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo سایت روی http://localhost:8000 باز می شود. برای بستن این پنجره را ببندید.
start "" http://localhost:8000
where py >nul 2>nul && (py -m http.server 8000 & goto :eof)
where python >nul 2>nul && (python -m http.server 8000 & goto :eof)
echo Python پیدا نشد. فایل index.html را مستقیم باز کنید.
start "" index.html
pause
