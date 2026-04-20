@echo off
REM Opal Runner Development Script for Windows
REM This script starts the Next.js app (single server)

echo 🚀 Starting Opal Runner (Next.js Single App)
echo ==============================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    npm install
)

REM Start Next.js development server
echo 🎨 Starting Next.js development server (port 3000)...
npm run dev