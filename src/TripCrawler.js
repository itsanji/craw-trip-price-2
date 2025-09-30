/**
 * Main Trip Crawler Class
 * Refactored main crawler with modular architecture
 */

const BrowserManager = require('./services/BrowserManager');
const DataProcessor = require('./services/DataProcessor');
const CrawlerService = require('./services/CrawlerService');
const ErrorHandler = require('./services/ErrorHandler');

class TripCrawler {
  constructor() {
    this.browserManager = new BrowserManager();
    this.dataProcessor = new DataProcessor();
    this.crawlerService = new CrawlerService(this.browserManager, this.dataProcessor);
    this.errorHandler = new ErrorHandler();
    
    // Set global reference for error handling
    global.globalCrawler = this;
    
    // Start memory monitoring
    this.startMemoryMonitoring();
  }

  /**
   * Start memory monitoring to prevent crashes
   */
  startMemoryMonitoring() {
    setInterval(() => {
      const memUsage = process.memoryUsage();
      const memUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
      const memTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
      const memRSS = Math.round(memUsage.rss / 1024 / 1024);
      
      // Log memory usage every 5 minutes
      console.log(`🧠 Memory Usage: ${memUsedMB}MB heap / ${memTotalMB}MB total / ${memRSS}MB RSS`);
      
      // Force garbage collection if memory usage is high
      if (memUsedMB > 800 || memRSS > 1500) { // More than 800MB heap or 1.5GB RSS
        console.log(`⚠️ High memory usage detected, forcing garbage collection...`);
        if (global.gc) {
          global.gc();
          // Log memory after GC
          const afterGC = process.memoryUsage();
          const afterMB = Math.round(afterGC.heapUsed / 1024 / 1024);
          console.log(`🧹 After GC: ${afterMB}MB heap`);
        }
      }
    }, 5 * 60 * 1000); // Every 5 minutes
  }

  /**
   * Run the crawler
   * @param {Array} hotelUrls - Optional array of hotel URLs
   */
  async run(hotelUrls = null) {
    try {
      await this.crawlerService.runCrawler(hotelUrls);
    } catch (error) {
      this.errorHandler.handleCrawlerError(error, 'main run method');
      throw error;
    }
  }

  /**
   * Get current results
   * @returns {Array} - Current results
   */
  getResults() {
    return this.dataProcessor.getResults();
  }

  /**
   * Get results count
   * @returns {number} - Number of results
   */
  getResultsCount() {
    return this.dataProcessor.getResultsCount();
  }

  /**
   * Save results to CSV
   */
  async saveResults() {
    await this.dataProcessor.saveResults();
  }

  /**
   * Cleanup resources
   */
  async cleanup() {
    await this.browserManager.quitBrowsers();
  }
}

module.exports = TripCrawler;
