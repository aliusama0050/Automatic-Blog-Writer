#!/bin/bash

# Opal Runner Development Script
# This script starts the Next.js app (single server)

echo "🚀 Starting Opal Runner (Next.js Single App)"
echo "=============================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Start Next.js development server
echo "🎨 Starting Next.js development server (port 3000)..."
npm run dev