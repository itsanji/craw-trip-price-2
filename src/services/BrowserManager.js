/**
 * Browser Manager Service
 * Manages browser instances and page setup for Trip.com crawler
 */

const { chromium } = require('playwright');
const config = require('../config');
const Logger = require('../utils/logger');

class BrowserManager {
  constructor() {
    this.browsers = [];
    this.logger = new Logger();
  }

  /**
   * Setup multiple browser instances
   * @returns {boolean} - Success status
   */
  async setupBrowsers() {
    try {
      const parallelBrowsers = config.getParallelBrowsers();
      this.logger.info(`Setting up ${parallelBrowsers} parallel browsers with anti-detection...`);

      for (let i = 0; i < parallelBrowsers; i++) {
        const browser = await chromium.launch({
          headless: config.headless,
          args: [
            ...config.getBrowserArgs(),
            `--window-size=${config.windowSize.width},${config.windowSize.height}`,
            `--window-position=${(i % 5) * 200},${Math.floor(i / 5) * 200}`,
            `--user-agent=${config.getRandomUserAgent()}`
          ]
        });
        this.browsers.push(browser);
      }

      this.logger.info(`Successfully setup ${this.browsers.length} parallel browsers`);
      return true;
    } catch (e) {
      this.logger.error(`Failed to setup browsers: ${e.message}`);
      return false;
    }
  }

  /**
   * Setup a new page with stealth configuration
   * @param {Object} browser - Browser instance
   * @returns {Object} - Configured page instance with context
   */
  async setupPage(browser) {
    const context = await browser.newContext({
      userAgent: config.getRandomUserAgent(),
      viewport: config.windowSize,
      ...config.getContextSettings()
    });

    const page = await context.newPage();

    // Add stealth headers
    await page.setExtraHTTPHeaders(config.getHttpHeaders());

    // Remove webdriver traces
    await page.addInitScript(() => {
      // Remove webdriver property
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });

      // Mock plugins
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5],
      });

      // Mock languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['ja-JP', 'ja', 'en'],
      });

      // Mock permissions
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );
    });

    // Return both page and context for proper cleanup
    return { page, context };
  }

  /**
   * Close all browser instances
   */
  async quitBrowsers() {
    this.logger.info(`Closing ${this.browsers.length} browsers...`);
    const closePromises = this.browsers.map(async (browser, index) => {
      try {
        await browser.close();
        this.logger.info(`Browser ${index + 1} closed`);
      } catch (e) {
        this.logger.error(`Failed to close browser ${index + 1}: ${e.message}`);
      }
    });
    await Promise.all(closePromises);
    this.browsers = [];
    this.logger.info("All browsers closed");
  }

  /**
   * Get browser instances
   * @returns {Array} - Array of browser instances
   */
  getBrowsers() {
    return this.browsers;
  }
}

module.exports = BrowserManager;
