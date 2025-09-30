#!/bin/bash

# Production Crawler Script
echo "🚀 Starting PRODUCTION Trip.com crawler..."
echo "📊 Target: 300 hotels × 180 days in 8 hours"
echo "🖥️  Optimized for EC2 c6a.4xlarge (16 vCPUs, 32 GiB RAM)"
echo ""

# Create necessary directories and clean previous results
echo "🧹 Cleaning previous results and logs..."
rm -rf results/* logs/*
mkdir -p results logs

# Set production config
export CONFIG_FILE="config.production.js"

# Run crawler with production config using new architecture
echo "⚡ Running production crawler with new architecture..."
if CONFIG_FILE="config.production.js" bun start; then
    echo "✅ Production crawler completed successfully!"
    echo "📁 Results saved to: results/ directory"
    echo "📋 Logs saved to: logs/ directory"
    
    # Show summary of results
    if [ -d "results" ] && [ "$(ls -A results)" ]; then
        echo "📊 Results summary:"
        ls -la results/
    else
        echo "⚠️  No results found in results/ directory"
    fi
else
    echo "❌ Production crawler failed with errors!"
    echo "📋 Check logs/ directory for error details"
    exit 1
fi
