@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Dừng dịch vụ aistudio-api

echo ==================================================================
echo   Dừng Gateway aistudio-api và các tiến trình nền liên quan
echo ==================================================================
echo.

set "AISTUDIO_SCRIPT_ROOT=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = [System.IO.Path]::GetFullPath($env:AISTUDIO_SCRIPT_ROOT).TrimEnd('\'); $port = 0; if ($env:AISTUDIO_PORT -match '^\d+$') { $port = [int]$env:AISTUDIO_PORT }; if ($port -le 0 -and (Test-Path (Join-Path $root '.env'))) { foreach ($ln in (Get-Content (Join-Path $root '.env') -ErrorAction SilentlyContinue)) { if ($ln -match '^\s*AISTUDIO_PORT\s*=\s*(\d+)') { $port = [int]$Matches[1]; break } } }; $cfgYaml = if ($env:AISTUDIO_CONFIG_FILE) { $env:AISTUDIO_CONFIG_FILE } else { Join-Path $root 'config.yaml' }; if ($port -le 0 -and (Test-Path $cfgYaml)) { $inSrv = $false; foreach ($ln in (Get-Content $cfgYaml -Encoding UTF8 -ErrorAction SilentlyContinue)) { if ($ln -match '^\s*server\s*:\s*(#.*)?$') { $inSrv = $true; continue }; if ($inSrv) { if ($ln -match '^\S') { $inSrv = $false; continue }; if ($ln -match '^\s+port\s*:\s*(\d+)') { $port = [int]$Matches[1]; break } } } }; if ($port -le 0) { $port = 8080 }; $stoppedPort = 0; $pids = @(); try { $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue; if ($conns) { $pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique } } catch {}; if (-not $pids) { $netOut = netstat -ano | Select-String -Pattern (\":$port\s+.*LISTENING\s+(\d+)\"); foreach ($m in $netOut) { if ($m.Matches.Count -gt 0) { $pids += [int]$m.Matches[0].Groups[1].Value } }; $pids = $pids | Select-Object -Unique }; foreach ($procId in $pids) { if ($procId -gt 4) { Write-Host \"[Đã dừng] Tiến trình dịch vụ đang lắng nghe cổng $port PID=$procId\" -ForegroundColor Yellow; cmd /c \"taskkill /PID $procId /T /F >nul 2>&1\"; $stoppedPort++ } }; if ($stoppedPort -eq 0) { Write-Host \"[Gợi ý] Không tìm thấy tiến trình lắng nghe cổng $port, có thể đã dừng trước đó.\" -ForegroundColor Gray }; $signerKilled = 0; $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue; foreach ($p in $procs) { $exe = [string]$p.ExecutablePath; $cmd = [string]$p.CommandLine; if (($p.Name -ieq 'waa-signer.exe') -and ($exe.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or $cmd.IndexOf($root, [System.StringComparison]::OrdinalIgnoreCase) -ge 0)) { cmd /c \"taskkill /PID $($p.ProcessId) /T /F >nul 2>&1\"; $signerKilled++ } }; if ($signerKilled -gt 0) { Write-Host \"[Dọn dẹp] Đã kết thúc $signerKilled tiến trình waa-signer.exe còn sót.\" -ForegroundColor Yellow }; $brKilled = 0; foreach ($p in $procs) { if ($p.Name -in @('msedge.exe','chrome.exe','firefox.exe')) { $cmd = [string]$p.CommandLine; if ($cmd -and ($cmd.IndexOf('browser_profiles', [System.StringComparison]::OrdinalIgnoreCase) -ge 0)) { cmd /c \"taskkill /PID $($p.ProcessId) /T /F >nul 2>&1\"; $brKilled++ } } }; if ($brKilled -eq 0) { Write-Host '[Gợi ý] Không có tiến trình trình duyệt nền nào còn sót.' -ForegroundColor Gray } else { Write-Host \"[Dọn dẹp] Đã kết thúc $brKilled tiến trình trình duyệt nền.\" -ForegroundColor Yellow }"

echo.
echo Đã dừng xong. Nếu trước đó bạn khởi chạy bằng cửa sổ start.bat thì có thể đóng cửa sổ đó.
echo.
pause
