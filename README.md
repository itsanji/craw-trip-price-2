# Trip.com Hotel Crawler

A high-performance, modular web scraper for extracting hotel pricing data from Trip.com using Playwright with advanced anti-detection techniques.

## 🏗️ Architecture

```
code_examples/
├── src/                          # Main source code
│   ├── config/                   # Configuration modules
│   │   ├── browser.js           # Browser settings & anti-detection
│   │   ├── timing.js            # Timing configurations
│   │   ├── crawling.js          # Crawling parameters
│   │   ├── logging.js           # Logging settings
│   │   ├── output.js            # Output configurations
│   │   └── index.js             # Config aggregator
│   ├── constants/               # Constants & selectors
│   │   ├── selectors.js         # CSS selectors
│   │   └── patterns.js          # Text patterns
│   ├── utils/                   # Utility functions
│   │   ├── logger.js            # Logging utility
│   │   ├── urlHelper.js         # URL manipulation
│   │   └── dataExtractor.js     # Data extraction logic
│   ├── services/                # Service classes
│   │   ├── BrowserManager.js    # Browser management
│   │   ├── DataProcessor.js     # Data processing
│   │   ├── CrawlerService.js    # Main crawling logic
│   │   └── ErrorHandler.js      # Error handling
│   ├── TripCrawler.js           # Main crawler class
│   └── main.js                  # Entry point
├── debug/                       # Debug tools
│   ├── debug_selectors.js
│   ├── analyze_real_page.js
│   ├── auto_test_page.js
│   ├── check_redirect.js
│   ├── deep_inspect.js
│   └── test_promotion_url.js
├── config.js                    # Legacy config (backward compatibility)
├── config.production.js         # Legacy production config
├── crawl.js                     # Legacy main file
└── package.json                 # Project configuration
```

## 🚀 Quick Start

### Prerequisites

- [Bun](https://bun.sh/) runtime
- Node.js 18+ (for Playwright)

### Installation

```bash
# Install dependencies
bun install

# Install Playwright browsers
bun run install-browsers
```

### Usage

#### Recommended Way (Shell Scripts)

```bash
# Demo mode (default)
bash run.sh

# Production mode
bash run_production.sh
```

#### Direct Commands

```bash
# Demo mode (default)
bun start

# Production mode
bun run start:production

# Legacy mode (old architecture)
bun run start:legacy
```

### Debug Tools

```bash
# Debug selectors
bun run debug

# Analyze real page structure
bun run analyze

# Test promotion URLs
bun run test:promotion

# Kill stuck browsers
bun run kill-browsers
```

## ⚙️ Configuration

### Modular Configuration System

The new architecture uses modular configuration files:

- **Browser Settings**: `src/config/browser.js`

  - Anti-detection settings
  - User agent rotation
  - Browser launch arguments

- **Timing Settings**: `src/config/timing.js`

  - Request delays
  - Page load timeouts
  - Element wait times

- **Crawling Settings**: `src/config/crawling.js`

  - Parallel browser count
  - Crawl duration
  - Hotel URLs

- **Logging Settings**: `src/config/logging.js`

  - Log levels
  - Output destinations
  - Timezone settings

- **Output Settings**: `src/config/output.js`
  - CSV file paths
  - Result formatting

### Environment Variables

```bash
# Use specific config file
CONFIG_FILE=./config.production.js bun start
```

## 📊 Performance Features

### High-Performance Crawling

- **Parallel Processing**: Up to 50 concurrent browsers
- **Smart Task Distribution**: Continuous task processing
- **Optimized Timing**: Minimal delays for maximum speed
- **Memory Efficient**: Streamlined data processing

### Anti-Detection Techniques

- **User Agent Rotation**: Multiple realistic user agents
- **Browser Fingerprinting**: Stealth headers and settings
- **Request Timing**: Random delays between requests
- **Session Management**: Proper browser context isolation

### Error Handling & Recovery

- **Graceful Shutdown**: Clean resource cleanup
- **Error Recovery**: Automatic retry mechanisms
- **Progress Tracking**: Real-time progress monitoring
- **Result Persistence**: Automatic CSV saving

## 🔧 Development

### Project Structure Benefits

1. **Modularity**: Clean separation of concerns
2. **Maintainability**: Easy to modify individual components
3. **Testability**: Isolated modules for unit testing
4. **Scalability**: Simple to add new features
5. **Debugging**: Organized debug tools

### Adding New Features

1. **New Config**: Add to appropriate config module
2. **New Service**: Create in `src/services/`
3. **New Utility**: Add to `src/utils/`
4. **New Constants**: Update `src/constants/`

### Debugging

Use the debug tools in the `debug/` folder:

- `debug_selectors.js`: Test CSS selectors
- `analyze_real_page.js`: Analyze page structure
- `test_promotion_url.js`: Test specific URLs

## 📈 Performance Metrics

Based on recent test runs:

- **Speed**: ~30 tasks per minute
- **Efficiency**: 2.0s average per task
- **Success Rate**: High data extraction success
- **Memory Usage**: Optimized for long runs

## 🔄 Backward Compatibility

- Legacy `crawl.js` still works
- Old config files remain functional
- Gradual migration path available

## 📝 Migration Guide

### From Legacy to New Architecture

1. **Config Migration**:

   ```bash
   # Old
   CONFIG_FILE=./config.js bun crawl.js

   # New
   bun start
   ```

2. **Script Updates**:

   ```bash
   # Old
   node crawl.js

   # New
   bun start
   ```

3. **Debug Tools**:

   ```bash
   # Old
   node debug_selectors.js

   # New
   bun run debug
   ```

## 🎯 Best Practices

1. **Use New Architecture**: Better performance and maintainability
2. **Monitor Logs**: Check `logs/crawler.log` for issues
3. **Test Selectors**: Use debug tools before production runs
4. **Resource Management**: Use `kill-browsers` if needed
5. **Configuration**: Tune settings based on your requirements

## 🐛 Troubleshooting

### Common Issues

1. **Browser Stuck**: Run `bun run kill-browsers`
2. **Selector Issues**: Use `bun run debug`
3. **Performance**: Adjust parallel browser count
4. **Memory**: Reduce batch sizes or browser count

### Getting Help

1. Check logs in `logs/crawler.log`
2. Use debug tools to analyze issues
3. Review configuration settings
4. Test with smaller datasets first

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Contributing

1. Follow the modular architecture
2. Add appropriate error handling
3. Update documentation
4. Test with debug tools
5. Maintain backward compatibility
