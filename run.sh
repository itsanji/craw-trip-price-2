#!/bin/bash

# Trip.com Crawler with Bun + Playwright
echo "🚀 Starting Trip.com crawler with Bun + Playwright..."

# Create necessary directories and clean previous results
echo "🧹 Cleaning previous results and logs..."
rm -rf results/* logs/*
mkdir -p results logs

# Run crawler with Bun
echo "⚡ Running crawler with Bun..."
if bun start; then
    echo "✅ Crawler completed successfully!"
    echo "📁 Results saved to: results/ directory"
    echo "📋 Logs saved to: logs/ directory"
    echo "🔄 Previous results and logs have been overwritten."
    
    # Show summary of results
    if [ -d "results" ] && [ "$(ls -A results)" ]; then
        echo "📊 Results summary:"
        ls -la results/
    else
        echo "⚠️  No results found in results/ directory"
    fi
else
    echo "❌ Crawler failed with errors!"
    echo "📋 Check logs/ directory for error details"
    exit 1
fi
