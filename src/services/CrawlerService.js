/**
 * Crawler Service
 * Main crawling logic for Trip.com crawler
 */

const config = require('../config');
const Logger = require('../utils/logger');
const DataExtractor = require('../utils/dataExtractor');
const UrlHelper = require('../utils/urlHelper');
const selectors = require('../constants/selectors');

class CrawlerService {
  constructor(browserManager, dataProcessor) {
    this.browserManager = browserManager;
    this.dataProcessor = dataProcessor;
    this.logger = new Logger();
    this.dataExtractor = new DataExtractor();
    this.urlHelper = new UrlHelper();
  }

  /**
   * Crawl a single hotel page
   * @param {Object} browser - Browser instance
   * @param {Object} urlData - URL data object
   * @param {number} browserIndex - Browser index for logging
   * @returns {Array} - Extracted room data
   */
  async crawlHotelPage(browser, urlData, browserIndex) {
    const { page, context } = await this.browserManager.setupPage(browser);
    const { url, checkinDate, checkoutDate, hotelId } = urlData;

    try {
      this.logger.info(`[Browser ${browserIndex}] Loading: ${checkinDate} - Hotel ${hotelId}`);

      // Navigate with fast loading strategy
      await page.goto(url, {
        timeout: config.pageLoadTimeout,
        waitUntil: 'domcontentloaded'
      });

      // Check if redirected to login
      if (await this.dataExtractor.isLoginPage(page)) {
        this.logger.warn(`Redirected to login page`);
        return [];
      }

      this.logger.info(`[Browser ${browserIndex}] Page loaded successfully: ${await page.title()}`);

      // Wait for dynamic content
      await page.waitForTimeout(config.dynamicContentWait);

      // Try to find room data with improved selectors
      let roomCards = await page.locator('[class*="commonRoomCard__"]').all();
      let saleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();

      this.logger.info(`Found ${roomCards.length} room cards and ${saleRoomItems.length} sale room items`);

      // If no data found initially, wait longer for promotional content
      if (roomCards.length === 0 && saleRoomItems.length === 0) {
        this.logger.info(`No data found initially, waiting longer for promotional content...`);
        await page.waitForTimeout(config.promotionWait);
        
        roomCards = await page.locator('[class*="commonRoomCard__"]').all();
        saleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();
        this.logger.info(`After additional wait: ${roomCards.length} room cards, ${saleRoomItems.length} sale room items`);
      }

      let roomData = [];

      // Process sale room items first (most reliable)
      if (saleRoomItems.length > 0) {
        this.logger.info(`Processing ${saleRoomItems.length} sale room items...`);
        roomData = await this.dataExtractor.extractFromSaleRoomItems(saleRoomItems, urlData);
      }

      // Fallback to room cards if no sale items
      if (roomData.length === 0 && roomCards.length > 0) {
        this.logger.info(`No data from sale room items, trying room cards...`);
        roomData = await this.dataExtractor.extractFromRoomCards(roomCards, urlData);
      }

      // Last resort: try alternative selectors
      if (roomData.length === 0) {
        this.logger.info(`No room cards found, trying alternative selectors...`);
        roomData = await this.dataExtractor.extractUsingAlternativeSelectors(page, urlData);
      }

      return roomData;
    } catch (e) {
      this.logger.error(`Error crawling ${url}: ${e.message}`);
      return [];
    } finally {
      // CRITICAL: Properly close both page and context to prevent memory leaks
      try {
        await page.close();
      } catch (e) {
        this.logger.warn(`Failed to close page: ${e.message}`);
      }
      
      try {
        await context.close();
      } catch (e) {
        this.logger.warn(`Failed to close context: ${e.message}`);
      }
    }
  }

  /**
   * Run the main crawler
   * @param {Array} hotelUrls - Array of hotel URLs to crawl
   */
  async runCrawler(hotelUrls = null) {
    const urls = hotelUrls || config.getHotelUrls();
    const environment = config.environment;
    const crawlDays = config.getCrawlDays();
    const parallelBrowsers = config.getParallelBrowsers();

    const startDateTime = config.getCurrentTime();

    this.logger.info(`>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>`);
    this.logger.info(`🚀 STARTING TRIP.COM CRAWLER`);
    this.logger.info(`>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>`);
    this.logger.info(`📅 Start Time: ${startDateTime} (UTC+7)`);
    this.logger.info(`🌍 Environment: ${environment.toUpperCase()}`);
    this.logger.info(`⚙️  Configuration:`);
    this.logger.info(`   • Crawl Days: ${crawlDays} days`);
    this.logger.info(`   • Parallel Browsers: ${parallelBrowsers} browsers`);
    this.logger.info(`   • Total Hotels: ${urls.length} hotels`);
    this.logger.info(`   • Headless Mode: ${config.headless ? 'ON' : 'OFF'}`);
    this.logger.info(`   • Timezone: ${config.timezone} (${config.timezoneOffset})`);
    this.logger.info(`========================================`);

    if (environment === 'production') {
      const ec2Specs = config.getEC2Specs();
      this.logger.info(`Production mode - EC2 Specs: ${ec2Specs.vCPUs} vCPUs, ${ec2Specs.memory}`);
      this.logger.info(`Max crawl time: ${config.production.maxCrawlTimeHours} hours`);
    }

    // Setup browsers
    this.logger.info(`🔧 Setting up ${parallelBrowsers} parallel browsers...`);
    if (!await this.browserManager.setupBrowsers()) {
      this.logger.error("❌ Failed to setup browsers. Exiting.");
      return;
    }
    this.logger.info(`✅ Browser setup completed successfully!`);

    const startTime = Date.now();

    // Generate all URL tasks
    this.logger.info(`📋 Generating crawl tasks...`);
    const allTasks = [];
    for (let i = 0; i < urls.length; i++) {
      const baseUrl = urls[i];
      const { hotelId } = this.urlHelper.extractHotelInfo(baseUrl);
      const dateUrls = this.urlHelper.generateDateUrls(baseUrl);

      this.logger.info(`   • Hotel ${hotelId}: ${dateUrls.length} date combinations`);

      for (const urlData of dateUrls) {
        allTasks.push({ urlData, hotelId, taskIndex: allTasks.length });
      }
    }

    this.logger.info(`📊 Total tasks to process: ${allTasks.length}`);
    this.logger.info(`🎯 Starting CONTINUOUS crawling with ${parallelBrowsers} browsers...`);
    this.logger.info(`========================================`);

    // Process all tasks continuously with parallel browsers
    await this.processTasks(allTasks);

    const totalTimeMs = Date.now() - startTime;
    const totalTimeMinutes = totalTimeMs / 1000 / 60;
    const totalTimeSeconds = totalTimeMs / 1000;

    const endDateTime = config.getCurrentTime();

    this.logger.info(`========================================`);
    this.logger.info(`🏁 CRAWL COMPLETED SUCCESSFULLY!`);
    this.logger.info(`========================================`);
    this.logger.info(`📅 End Time: ${endDateTime} (UTC+7)`);
    this.logger.info(`⏱️  Total Time: ${totalTimeMinutes.toFixed(2)} minutes (${totalTimeSeconds.toFixed(1)} seconds)`);
    this.logger.info(`📊 Total Tasks: ${allTasks.length}`);
    this.logger.info(`🌐 Parallel Browsers: ${this.browserManager.getBrowsers().length}`);
    this.logger.info(`📈 Tasks per minute: ${(allTasks.length / totalTimeMinutes).toFixed(1)}`);
    this.logger.info(`📈 Average time per task: ${(totalTimeSeconds / allTasks.length).toFixed(1)}s`);
    this.logger.info(`✅ Total Results: ${this.dataProcessor.getResultsCount()} records`);
    this.logger.info(`========================================`);

    await this.dataProcessor.saveResults();
    await this.browserManager.quitBrowsers();

    this.logger.info(`🎯 Crawler completed successfully!`);
    this.logger.info(`📁 Results saved to CSV files in results/ directory`);
  }

  /**
   * Process all tasks with parallel browsers
   * @param {Array} allTasks - Array of all tasks to process
   */
  async processTasks(allTasks) {
    let globalTaskIndex = 0;
    const taskPromises = [];
    const browsers = this.browserManager.getBrowsers();

    for (let browserIndex = 0; browserIndex < browsers.length; browserIndex++) {
      const browser = browsers[browserIndex];

      const processTasks = async () => {
        let taskCount = 0;
        while (globalTaskIndex < allTasks.length) {
          const currentTaskIndex = globalTaskIndex++;
          const { urlData, hotelId } = allTasks[currentTaskIndex];

          try {
            this.logger.info(`[Browser ${browserIndex}] Processing task ${currentTaskIndex + 1}/${allTasks.length} - Hotel ${hotelId}`);
            const roomData = await this.crawlHotelPage(browser, urlData, browserIndex);

            // Add results thread-safely
            await this.dataProcessor.addResults(roomData);

            this.logger.info(`[Browser ${browserIndex}] ✅ Completed task ${currentTaskIndex + 1} - Found ${roomData.length} rooms`);

            taskCount++;

            // Progress update every 10 tasks
            if ((currentTaskIndex + 1) % 10 === 0) {
              const progress = (((currentTaskIndex + 1) / allTasks.length) * 100).toFixed(1);
              this.logger.info(`📈 Progress: ${progress}% (${currentTaskIndex + 1}/${allTasks.length})`);
            }

            // Memory management: Force garbage collection every 50 tasks per browser
            if (taskCount % 50 === 0) {
              this.logger.info(`[Browser ${browserIndex}] 🧹 Memory cleanup after ${taskCount} tasks`);
              if (global.gc) {
                global.gc();
              }
            }

            // Minimal delay between tasks
            const randomDelay = config.getTaskDelay();
            await new Promise(resolve => setTimeout(resolve, randomDelay));

          } catch (error) {
            this.logger.error(`[Browser ${browserIndex}] ❌ Task ${currentTaskIndex + 1} failed: ${error.message}`);
          }
        }
      };

      taskPromises.push(processTasks());
    }

    // Wait for all tasks to complete
    await Promise.all(taskPromises);
  }
}

module.exports = CrawlerService;
