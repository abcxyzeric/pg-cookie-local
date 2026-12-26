@echo off
chcp 65001 >nul 2>&1
setlocal
cd /d "%~dp0"

echo [aistudio-api] Đang tạo lối tắt ngoài Desktop: Google 号池网关 ...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\create-desktop-shortcut.ps1"

if errorlevel 1 (
    echo.
    echo [aistudio-api] Tạo lối tắt thất bại. Bạn có thể chuột phải start.bat -^> Send to -^> Desktop.
) else (
    echo.
    echo [aistudio-api] Hoàn tất! Lần sau bạn chỉ cần nhấp đúp lối tắt "Google 号池网关" ngoài Desktop để khởi động.
)
echo.
pause
