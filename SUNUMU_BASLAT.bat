@echo off
setlocal
cd /d "%~dp0"

if not exist "runtime\nodejs\node.exe" (
  echo Tasınabilir Node calistiricisi bulunamadi.
  echo CLAUDE-CODEX-KURULUM.md dosyasindaki adimlari uygulayin.
  pause
  exit /b 1
)

if not exist ".next\BUILD_ID" (
  echo Production build bulunamadi.
  echo CLAUDE-CODEX-KURULUM.md dosyasindaki adimlari uygulayin.
  pause
  exit /b 1
)

start "Otel360 Sunucu - durdurmak icin bu pencereyi kapatin" cmd /k "runtime\nodejs\node.exe node_modules\next\dist\bin\next start --hostname 127.0.0.1 --port 3000"
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:3000/genel-bakis"

endlocal
