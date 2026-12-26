@echo off
chcp 65001 >nul 2>&1
setlocal
cd /d "%~dp0"

echo [aistudio-api] Đang thêm "Google 号池网关" vào danh sách tự khởi động cùng Windows...
echo   Nếu không muốn tự khởi động nữa, hãy chạy "Tat-tu-khoi-dong.bat" bất cứ lúc nào.
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\create-desktop-shortcut.ps1" -AutoStart

if errorlevel 1 (
    echo.
    echo [aistudio-api] Thiết lập thất bại. Bạn có thể nhấn Win+R, gõ shell:startup rồi kéo lối tắt vào thư mục đó.
) else (
    echo.
    echo [aistudio-api] Đã bật tự khởi động cùng Windows.
)
echo.
pause
