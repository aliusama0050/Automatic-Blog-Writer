#!/bin/bash
echo "Starting Chrome with remote debugging enabled..."
echo ""
echo "This will launch Chrome with remote debugging on port 9222"
echo "Puppeteer will connect to this Chrome instance to control it"
echo ""
echo "Press Ctrl+C to stop Chrome when done"
echo ""

# Launch Chrome with remote debugging
google-chrome \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.config/google-chrome" \
  --profile-directory=Default \
  --disable-blink-features=AutomationControlled \
  --disable-dev-shm-usage \
  --no-sandbox \
  --disable-setuid-sandbox \
  --disable-web-security \
  --disable-features=VizDisplayCompositor

echo "Chrome has been closed."
