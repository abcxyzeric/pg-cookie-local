@echo off
chcp 65001 >nul 2>&1
setlocal

echo [aistudio-api] Đang gỡ tự khởi động cùng Windows...
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Google 号池网关.lnk"
if exist "%STARTUP%" (
    del /f /q "%STARTUP%"
    echo [aistudio-api] Đã tắt tự khởi động cùng Windows. Lần đăng nhập sau sẽ không tự chạy nữa.
) else (
    echo [aistudio-api] Hiện chưa bật tự khởi động, không cần xử lý.
)
echo.
pause
