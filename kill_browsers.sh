#!/bin/bash

# Script to kill all browser processes related to the crawler
echo "🛑 Killing all browser processes..."

# Kill all chromium processes
echo "🔍 Finding chromium processes..."
CHROMIUM_PIDS=$(pgrep -f chromium)
if [ ! -z "$CHROMIUM_PIDS" ]; then
    echo "📋 Found chromium processes: $CHROMIUM_PIDS"
    echo "💀 Killing chromium processes..."
    pkill -f chromium
    sleep 2
    echo "✅ Chromium processes killed"
else
    echo "ℹ️  No chromium processes found"
fi

# Kill all playwright processes
echo "🔍 Finding playwright processes..."
PLAYWRIGHT_PIDS=$(pgrep -f playwright)
if [ ! -z "$PLAYWRIGHT_PIDS" ]; then
    echo "📋 Found playwright processes: $PLAYWRIGHT_PIDS"
    echo "💀 Killing playwright processes..."
    pkill -f playwright
    sleep 2
    echo "✅ Playwright processes killed"
else
    echo "ℹ️  No playwright processes found"
fi

# Kill all node processes related to crawler
echo "🔍 Finding node crawler processes..."
NODE_PIDS=$(pgrep -f "node.*crawl")
if [ ! -z "$NODE_PIDS" ]; then
    echo "📋 Found node crawler processes: $NODE_PIDS"
    echo "💀 Killing node crawler processes..."
    pkill -f "node.*crawl"
    sleep 2
    echo "✅ Node crawler processes killed"
else
    echo "ℹ️  No node crawler processes found"
fi

# Kill all bun processes related to crawler
echo "🔍 Finding bun crawler processes..."
BUN_PIDS=$(pgrep -f "bun.*start")
if [ ! -z "$BUN_PIDS" ]; then
    echo "📋 Found bun crawler processes: $BUN_PIDS"
    echo "💀 Killing bun crawler processes..."
    pkill -f "bun.*start"
    sleep 2
    echo "✅ Bun crawler processes killed"
else
    echo "ℹ️  No bun crawler processes found"
fi

echo "🎯 All browser processes cleanup completed!"
echo "💡 You can now safely restart the crawler"
