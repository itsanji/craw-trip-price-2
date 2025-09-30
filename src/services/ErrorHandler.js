/**
 * Error Handler Service
 * Centralized error handling for Trip.com crawler
 */

const Logger = require('../utils/logger');

class ErrorHandler {
  constructor() {
    this.logger = new Logger();
    this.setupGlobalHandlers();
  }

  /**
   * Setup global error handlers
   */
  setupGlobalHandlers() {
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      this.logger.error(`💥 Uncaught Exception: ${error.message}`);
      this.logger.error(`Stack: ${error.stack}`);
      this.gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      this.logger.error(`💥 Unhandled Rejection at: ${promise}, reason: ${reason}`);
      this.gracefulShutdown('UNHANDLED_REJECTION');
    });

    // Handle SIGINT (Ctrl+C)
    process.on('SIGINT', () => this.gracefulShutdown('SIGINT (Ctrl+C)'));

    // Handle SIGTERM
    process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));

    // Handle SIGHUP
    process.on('SIGHUP', () => this.gracefulShutdown('SIGHUP'));
  }

  /**
   * Graceful shutdown handler
   * @param {string} signal - Signal that triggered shutdown
   */
  async gracefulShutdown(signal) {
    this.logger.info(`\n🛑 Received ${signal}. Starting graceful shutdown...`);

    if (global.globalCrawler) {
      try {
        this.logger.info('🧹 Cleaning up browsers and saving results...');

        // Save current results if any
        if (global.globalCrawler.dataProcessor && global.globalCrawler.dataProcessor.getResultsCount() > 0) {
          await global.globalCrawler.dataProcessor.saveResults();
          this.logger.info(`💾 Saved ${global.globalCrawler.dataProcessor.getResultsCount()} results before shutdown`);
        }

        // Close all browsers
        if (global.globalCrawler.browserManager) {
          await global.globalCrawler.browserManager.quitBrowsers();
          this.logger.info('✅ All browsers closed successfully');
        }

      } catch (error) {
        this.logger.error(`❌ Error during cleanup: ${error.message}`);
      }
    }

    this.logger.info('👋 Crawler shutdown completed');
    process.exit(0);
  }

  /**
   * Handle crawler-specific errors
   * @param {Error} error - Error object
   * @param {string} context - Context where error occurred
   */
  handleCrawlerError(error, context) {
    this.logger.error(`❌ Crawler Error in ${context}: ${error.message}`);
    if (error.stack) {
      this.logger.debug(`Stack trace: ${error.stack}`);
    }
  }

  /**
   * Handle browser errors
   * @param {Error} error - Error object
   * @param {number} browserIndex - Browser index
   */
  handleBrowserError(error, browserIndex) {
    this.logger.error(`❌ Browser ${browserIndex} Error: ${error.message}`);
  }

  /**
   * Handle data extraction errors
   * @param {Error} error - Error object
   * @param {string} url - URL being processed
   */
  handleDataExtractionError(error, url) {
    this.logger.error(`❌ Data Extraction Error for ${url}: ${error.message}`);
  }
}

module.exports = ErrorHandler;
