@echo off
echo Starting Chrome with remote debugging enabled...
echo.
echo This will launch Chrome with remote debugging on port 9222
echo Puppeteer will connect to this Chrome instance to control it
echo.
echo Press Ctrl+C to stop Chrome when done
echo.

REM Create a temporary user data directory for this session
set TEMP_USER_DATA=%TEMP%\chrome-debug-profile
if not exist "%TEMP_USER_DATA%" mkdir "%TEMP_USER_DATA%"

echo Using temporary profile: %TEMP_USER_DATA%
echo.

REM Launch Chrome with remote debugging
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" ^
  --remote-debugging-port=9222 ^
  --user-data-dir="%TEMP_USER_DATA%" ^
  --disable-blink-features=AutomationControlled ^
  --disable-dev-shm-usage ^
  --no-sandbox ^
  --disable-setuid-sandbox ^
  --disable-web-security ^
  --disable-features=VizDisplayCompositor ^
  --no-first-run ^
  --no-default-browser-check

echo Chrome launched successfully!
echo.
echo You can now run 'npm run auth' or 'npm run dev' in another terminal.
echo.
echo Press any key to close this window (Chrome will continue running)...
pause >nul
