@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org saytidan LTS versiyasini o'rnating. & pause & exit /b 1)
if not exist node_modules (call npm install || (echo O'rnatishda xato chiqdi. & pause & exit /b 1))
call npm run dev
pause
