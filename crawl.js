const { chromium } = require('playwright');
const { createObjectCsvWriter } = require('csv-writer');
const { URLSearchParams } = require('url');
const { format, addDays } = require('date-fns');
// Load config based on environment
const configFile = process.env.CONFIG_FILE || './config.js';
const config = require(configFile);
const fs = require('fs');

// Global crawler instance for cleanup
let globalCrawler = null;

// Setup logging
function log(level, message) {
  const timestamp = config.getLogTimestamp();
  const logMessage = `${timestamp} - ${level.toUpperCase()} - ${message}`;

  // Log to console
  console.log(logMessage);

  // Log to file
  if (config.logToFile) {
    try {
      fs.appendFileSync(config.logFile, logMessage + '\n');
    } catch (e) {
      console.error('Failed to write to log file:', e.message);
    }
  }
}

// Graceful shutdown handler
async function gracefulShutdown(signal) {
  log('info', `\n🛑 Received ${signal}. Starting graceful shutdown...`);

  if (globalCrawler) {
    try {
      log('info', '🧹 Cleaning up browsers and saving results...');

      // Save current results if any
      if (globalCrawler.results && globalCrawler.results.length > 0) {
        await globalCrawler.saveResults();
        log('info', `💾 Saved ${globalCrawler.results.length} results before shutdown`);
      }

      // Close all browsers
      await globalCrawler.quitBrowsers();
      log('info', '✅ All browsers closed successfully');

    } catch (error) {
      log('error', `❌ Error during cleanup: ${error.message}`);
    }
  }

  log('info', '👋 Crawler shutdown completed');
  process.exit(0);
}

// Register signal handlers
process.on('SIGINT', () => gracefulShutdown('SIGINT (Ctrl+C)'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGHUP', () => gracefulShutdown('SIGHUP'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  log('error', `💥 Uncaught Exception: ${error.message}`);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  log('error', `💥 Unhandled Rejection at: ${promise}, reason: ${reason}`);
  gracefulShutdown('UNHANDLED_REJECTION');
});

class TripCrawler {
  constructor() {
    this.browsers = [];
    this.results = [];
    this.resultsLock = false;

    // Ensure logs directory exists
    try {
      if (!fs.existsSync('logs')) {
        fs.mkdirSync('logs', { recursive: true });
      }
    } catch (e) {
      console.error('Failed to create logs directory:', e.message);
    }
  }

  async setupBrowsers() {
    try {
      const parallelBrowsers = config.getParallelBrowsers();
      log('info', `Setting up ${parallelBrowsers} parallel browsers with anti-detection...`);

      for (let i = 0; i < parallelBrowsers; i++) {
        const browser = await chromium.launch({
          headless: config.headless, // Use config setting
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--disable-blink-features=AutomationControlled',
            '--disable-extensions',
            '--disable-plugins',
            '--disable-javascript-harmony-shipping',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-field-trial-config',
            '--disable-ipc-flooding-protection',
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-default-apps',
            '--disable-popup-blocking',
            '--disable-translate',
            '--disable-background-networking',
            '--disable-sync',
            '--metrics-recording-only',
            '--no-report-upload',
            '--disable-features=TranslateUI',
            '--disable-ipc-flooding-protection',
            '--disable-client-side-phishing-detection',
            '--disable-component-extensions-with-background-pages',
            '--disable-default-apps',
            '--disable-hang-monitor',
            '--disable-prompt-on-repost',
            '--disable-domain-reliability',
            '--disable-features=TranslateUI,BlinkGenPropertyTrees',
            `--window-size=${config.windowSize.width},${config.windowSize.height}`,
            `--window-position=${(i % 5) * 200},${Math.floor(i / 5) * 200}`, // Arrange windows
            '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          ]
        });
        this.browsers.push(browser);
      }

      log('info', `Successfully setup ${this.browsers.length} parallel browsers`);
      return true;
    } catch (e) {
      log('error', `Failed to setup browsers: ${e.message}`);
      return false;
    }
  }

  async setupPage(browser) {
    const context = await browser.newContext({
      userAgent: config.getRandomUserAgent(),
      viewport: config.windowSize,
      locale: 'ja-JP',
      timezoneId: 'Asia/Tokyo'
    });

    const page = await context.newPage();

    // Add stealth headers
    await page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'ja-JP,ja;q=0.9,en;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br',
      'DNT': '1',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Cache-Control': 'max-age=0'
    });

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

    return page;
  }

  async randomDelay() {
    const delay = config.getRandomDelay();
    await new Promise(resolve => setTimeout(resolve, delay * 1000));
  }

  extractHotelInfo(url) {
    const urlObj = new URL(url);
    const params = new URLSearchParams(urlObj.search);
    const hotelId = params.get('hotelId');
    const cityId = params.get('cityId');
    return { hotelId, cityId };
  }

  generateDateUrls(baseUrl, days = null) {
    const crawlDays = days || config.getCrawlDays();
    const { hotelId, cityId } = this.extractHotelInfo(baseUrl);
    const urls = [];
    let startDate = new Date();

    for (let i = 0; i < crawlDays; i++) {
      const checkinDate = addDays(startDate, i);
      const checkoutDate = addDays(checkinDate, 1);
      const checkinStr = format(checkinDate, 'yyyy-MM-dd');
      const checkoutStr = format(checkoutDate, 'yyyy-MM-dd');
      const newUrl = `https://jp.trip.com/hotels/detail/?cityId=${cityId}&hotelId=${hotelId}&locale=ja_jp&checkIn=${checkinStr}&checkOut=${checkoutStr}&crn=1&adult=2&children=0`;
      urls.push({
        url: newUrl,
        checkinDate: checkinStr,
        checkoutDate: checkoutStr,
        hotelId
      });
    }
    return urls;
  }

  async crawlHotelPage(browser, urlData, browserIndex) {
    const page = await this.setupPage(browser);
    const { url, checkinDate, checkoutDate, hotelId } = urlData;

    try {
      log('info', `[Browser ${browserIndex}] Loading: ${checkinDate} - Hotel ${hotelId}`);

      // Navigate with fast loading strategy
      await page.goto(url, {
        timeout: 8000, // Fast timeout for speed
        waitUntil: 'domcontentloaded'
      });

      // Check if redirected to login
      const title = await page.title();
      if (title.includes('Sign in') || title.includes('Login') || title.includes('ログイン')) {
        log('warn', `Redirected to login page: ${title}`);
        await page.close();
        return [];
      }

      log('info', `[Browser ${browserIndex}] Page loaded successfully: ${title}`);

      // Minimal wait for dynamic content (no blocking)
      // Wait for dynamic content to load - increased to 8 seconds for pages with promotions
      await page.waitForTimeout(8000);

      // Try to find room data with improved selectors based on actual HTML structure
      // The HTML shows: <div id="489696981" class="commonRoomCard__BpNjl">

      // Direct search for room cards with the correct class pattern
      let roomCards = await page.locator('[class*="commonRoomCard__"]').all();

      log('info', `Found ${roomCards.length} room cards with commonRoomCard__ selector`);

      // Also search for sale room items directly - these contain the actual pricing options
      const saleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();
      log('info', `Found ${saleRoomItems.length} sale room items with saleRoomItemBox__ selector`);
      
      // If no data found initially, wait longer and try again (for pages with promotions/special offers)
      if (roomCards.length === 0 && saleRoomItems.length === 0) {
        log('info', `No data found initially, waiting longer for promotional content...`);
        await page.waitForTimeout(5000); // Additional 5 seconds
        
        // Try again
        roomCards = await page.locator('[class*="commonRoomCard__"]').all();
        const newSaleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();
        log('info', `After additional wait: ${roomCards.length} room cards, ${newSaleRoomItems.length} sale room items`);
        
        if (newSaleRoomItems.length > 0) {
          saleRoomItems.splice(0, saleRoomItems.length, ...newSaleRoomItems);
        }
      }

      if (roomCards.length === 0) {
        log('info', `No room cards found for ${checkinDate}, trying alternative selectors...`);

        // Try alternative selectors without blocking - more specific to avoid generic cards
        const alternativeSelectors = [
          '[class*="commonRoomCard__"]',
          '[class*="roomCard__"]',
          '[class*="RoomCard__"]',
          '[class*="room__"]',
          '[class*="Room__"]',
          '[class*="hotel__"]',
          '[class*="Hotel__"]'
        ];

        const roomData = [];

        // Try to find sale room items directly on the page
        const saleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();
        log('info', `Found ${saleRoomItems.length} sale room items`);

        for (const saleItem of saleRoomItems) {
          try {
            // Extract room name from the sale room item
            let roomName = null;
            const roomNameElement = await saleItem.locator('[class*="title__"]').first();
            if (await roomNameElement.count() > 0) {
              roomName = await roomNameElement.textContent();
            }

            // Extract price from the sale room item
            let price = null;
            const priceElement = await saleItem.locator('[class*="saleRoomItemBox-priceBox-displayPrice__"] span').first();
            if (await priceElement.count() > 0) {
              price = await priceElement.textContent();
            }

            if (roomName && price) {
              roomData.push({
                hotel_id: hotelId,
                checkin_date: checkinDate,
                checkout_date: checkoutDate,
                room_name: roomName.trim(),
                price: price.trim(),
                crawl_time: config.getCurrentTime(),
                url: url
              });

              log('info', `✅ Extracted from sale room item: ${roomName.trim()} - ${price.trim()}`);
            }
          } catch (e) {
            log('info', `Error processing sale room item: ${e.message}`);
          }
        }

        // If still no data, try alternative selectors
        if (roomData.length === 0) {
          for (const selector of alternativeSelectors) {
            const elements = await page.locator(selector).count();
            if (elements > 0) {
              log('info', `Found ${elements} elements with selector: ${selector}`);

              // Try to use these elements as room cards - be more selective
              if (selector.includes('Card') || selector.includes('room') || selector.includes('Room')) {
                log('info', `Trying to use ${selector} as room cards...`);
                const alternativeCards = await page.locator(selector).all();

                // Try to extract data from these alternative cards
                for (const card of alternativeCards) {
                  try {
                    const cardText = await card.textContent();
                    log('info', `Card text content: ${cardText?.substring(0, 200)}...`);

                    if (cardText && cardText.trim().length > 10) { // Increased minimum length
                      // Try to extract room name and price from this card
                      const lines = cardText.trim().split('\n').filter(line => line.trim());
                      const roomName = lines[0] || 'Unknown Room';

                      // Look for price patterns - more specific
                      const priceMatch = cardText.match(/[\d,]+円|[\d,]+¥|\$[\d,]+|[\d,]+/);
                      const price = priceMatch ? priceMatch[0] : 'N/A';

                      // Only save if we have meaningful data and it looks like a room
                      if ((roomName !== 'Unknown Room' && roomName.length > 2) || (price !== 'N/A' && price.length > 2)) {
                        roomData.push({
                          hotel_id: hotelId,
                          checkin_date: checkinDate,
                          checkout_date: checkoutDate,
                          room_name: roomName,
                          price: price,
                          crawl_time: config.getCurrentTime(),
                          url: url
                        });

                        log('info', `✅ Extracted from alternative: ${roomName} - ${price}`);
                      } else {
                        log('info', `Skipping card - no meaningful data found`);
                      }
                    } else {
                      log('info', `Skipping card - no text content`);
                    }
                  } catch (e) {
                    log('info', `Error processing card: ${e.message}`);
                  }
                }
              }
            }
          }
        }

        return roomData;
      }

      log('info', `Found ${roomCards.length} room cards and ${saleRoomItems.length} sale room items`);

      const roomData = [];

      // Process sale room items directly - these contain the actual pricing options
      if (saleRoomItems.length > 0) {
        log('info', `Processing ${saleRoomItems.length} sale room items...`);

        for (const saleItem of saleRoomItems) {
          try {
            // Extract room name from the sale room item
            let roomName = null;
            const roomNameElement = await saleItem.locator('[class*="title__"]').first();
            if (await roomNameElement.count() > 0) {
              roomName = await roomNameElement.textContent();
            }

            // Extract price from the sale room item
            let price = null;
            const priceElement = await saleItem.locator('[class*="saleRoomItemBox-priceBox-displayPrice__"] span').first();
            if (await priceElement.count() > 0) {
              price = await priceElement.textContent();
            }

            if (roomName && price) {
              roomData.push({
                hotel_id: hotelId,
                checkin_date: checkinDate,
                checkout_date: checkoutDate,
                room_name: roomName.trim(),
                price: price.trim(),
                crawl_time: config.getCurrentTime(),
                url: url
              });

              log('info', `✅ Extracted from sale room item: ${roomName.trim()} - ${price.trim()}`);
            }
          } catch (e) {
            log('info', `Error processing sale room item: ${e.message}`);
          }
        }
      }

      // If no data from sale room items, fallback to room cards
      if (roomData.length === 0 && roomCards.length > 0) {
        log('info', `No data from sale room items, trying room cards...`);

        for (const card of roomCards) {
          try {
            // Extract room name with multiple fallback selectors using partial matching
            // Based on HTML: <span class="commonRoomCard-title__iYBn2" tabindex="0">デラックスキング</span>
            let roomName = null;
            const roomNameSelectors = [
              '[class*="commonRoomCard-title__"]',
              '[class*="title__"]',
              '[class*="name__"]',
              '[class*="roomName__"]',
              '[class*="room-name__"]',
              '[class*="room__"]',
              '[class*="Room__"]'
            ];

            for (const selector of roomNameSelectors) {
              try {
                const roomNameElement = await card.locator(selector).first();
                roomName = await roomNameElement.textContent();
                if (roomName && roomName.trim()) break;
              } catch (e) {
                // Try next selector
              }
            }

            // Extract price with multiple fallback selectors (non-blocking)
            // Based on HTML: <div class="saleRoomItemBox-priceBox-displayPrice__WOTit"><span>33,561円</span></div>
            let price = null;
            const priceSelectors = [
              '[class*="saleRoomItemBox-priceBox-displayPrice__"] span',
              '[class*="saleRoomItemBox-priceBox-displayPrice__"]',
              '[class*="price__"] span',
              '[class*="Price__"] span',
              '[class*="displayPrice__"]',
              '[class*="realPrice__"]',
              '[class*="priceBox-container-realPrice__"]',
              '[class*="priceBox__"][class*="realPrice__"]',
              '[class*="commonRoomCard-price__"]',
              '[class*="roomPrice__"]'
            ];

            for (const selector of priceSelectors) {
              try {
                const priceElement = await card.locator(selector).first();
                price = await priceElement.textContent();
                if (price && price.trim()) break;
              } catch (e) {
                // Try next selector - no blocking
              }
            }

            if (roomName && price) {
              const cleanRoomName = roomName.trim();
              const cleanPrice = price.trim();

              roomData.push({
                hotel_id: hotelId,
                checkin_date: checkinDate,
                checkout_date: checkoutDate,
                room_name: cleanRoomName,
                price: cleanPrice,
                crawl_time: config.getCurrentTime(),
                url: url
              });
              log('info', `✅ Extracted from room card: ${cleanRoomName} - ${cleanPrice}`);
            } else if (roomName) {
              // Save room even without price
              const cleanRoomName = roomName.trim();
              roomData.push({
                hotel_id: hotelId,
                checkin_date: checkinDate,
                checkout_date: checkoutDate,
                room_name: cleanRoomName,
                price: 'N/A',
                crawl_time: config.getCurrentTime(),
                url: url
              });
              log('info', `✅ Extracted from room card: ${cleanRoomName} - Price: N/A`);
            } else {
              log('info', `Skipping card - no extractable data`);
            }
          } catch (e) {
            log('warn', `Could not extract room data: ${e.message}`);
          }
        }
      }

      return roomData;
    } catch (e) {
      log('error', `Error crawling ${url}: ${e.message}`);
      return [];
    } finally {
      // Ensure page is always closed
      try {
        await page.close();
      } catch (e) {
        log('warn', `Failed to close page: ${e.message}`);
      }
    }
  }

  async runCrawler(hotelUrls = null) {
    const urls = hotelUrls || config.getHotelUrls();
    const environment = config.environment;
    const crawlDays = config.getCrawlDays();
    const parallelBrowsers = config.getParallelBrowsers();

    const startDateTime = config.getCurrentTime();

    log('info', `>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>`);
    log('info', `🚀 STARTING TRIP.COM CRAWLER`);
    log('info', `>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>`);
    log('info', `📅 Start Time: ${startDateTime} (UTC+7)`);
    log('info', `🌍 Environment: ${environment.toUpperCase()}`);
    log('info', `⚙️  Configuration:`);
    log('info', `   • Crawl Days: ${crawlDays} days`);
    log('info', `   • Parallel Browsers: ${parallelBrowsers} browsers`);
    log('info', `   • Total Hotels: ${urls.length} hotels`);
    log('info', `   • Headless Mode: ${config.headless ? 'ON' : 'OFF'}`);
    log('info', `   • Timezone: ${config.timezone} (${config.timezoneOffset})`);
    log('info', `========================================`);

    if (environment === 'production') {
      const ec2Specs = config.getEC2Specs();
      const maxTime = config.getMaxCrawlTime();
      log('info', `Production mode - EC2 Specs: ${ec2Specs.vCPUs} vCPUs, ${ec2Specs.memory}`);
      log('info', `Max crawl time: ${config.production.maxCrawlTimeHours} hours`);
    }

    log('info', `🔧 Setting up ${parallelBrowsers} parallel browsers...`);
    if (!await this.setupBrowsers()) {
      log('error', "❌ Failed to setup browsers. Exiting.");
      return;
    }
    log('info', `✅ Browser setup completed successfully!`);

    const startTime = Date.now();

    // Generate all URL tasks
    log('info', `📋 Generating crawl tasks...`);
    const allTasks = [];
    for (let i = 0; i < urls.length; i++) {
      const baseUrl = urls[i];
      const { hotelId } = this.extractHotelInfo(baseUrl);
      const dateUrls = this.generateDateUrls(baseUrl);

      log('info', `   • Hotel ${hotelId}: ${dateUrls.length} date combinations`);

      for (const urlData of dateUrls) {
        allTasks.push({ urlData, hotelId, taskIndex: allTasks.length });
      }
    }

    log('info', `📊 Total tasks to process: ${allTasks.length}`);
    log('info', `🎯 Starting CONTINUOUS crawling with ${parallelBrowsers} browsers...`);
    log('info', `========================================`);

    // Process all tasks continuously with parallel browsers
    // Each browser takes next available task when finished
    let globalTaskIndex = 0;
    const taskPromises = [];

    for (let browserIndex = 0; browserIndex < this.browsers.length; browserIndex++) {
      const browser = this.browsers[browserIndex];

      const processTasks = async () => {
        while (globalTaskIndex < allTasks.length) {
          const currentTaskIndex = globalTaskIndex++;
          const { urlData, hotelId } = allTasks[currentTaskIndex];

          try {
            log('info', `[Browser ${browserIndex}] Processing task ${currentTaskIndex + 1}/${allTasks.length} - Hotel ${hotelId}`);
            const roomData = await this.crawlHotelPage(browser, urlData, browserIndex);

            // Thread-safe results update
            while (this.resultsLock) {
              await new Promise(resolve => setTimeout(resolve, 10));
            }
            this.resultsLock = true;
            this.results.push(...roomData);
            this.resultsLock = false;

            log('info', `[Browser ${browserIndex}] ✅ Completed task ${currentTaskIndex + 1} - Found ${roomData.length} rooms`);

            // Progress update every 10 tasks
            if ((currentTaskIndex + 1) % 10 === 0) {
              const progress = (((currentTaskIndex + 1) / allTasks.length) * 100).toFixed(1);
              log('info', `📈 Progress: ${progress}% (${currentTaskIndex + 1}/${allTasks.length})`);
            }

            // Minimal delay between tasks for maximum speed
            const randomDelay = Math.random() * 200 + 50; // 50-250ms
            await new Promise(resolve => setTimeout(resolve, randomDelay));

          } catch (error) {
            log('error', `[Browser ${browserIndex}] ❌ Task ${currentTaskIndex + 1} failed: ${error.message}`);
          }
        }
      };

      taskPromises.push(processTasks());
    }

    // Wait for all tasks to complete
    await Promise.all(taskPromises);

    const totalTimeMs = Date.now() - startTime;
    const totalTimeMinutes = totalTimeMs / 1000 / 60;
    const totalTimeSeconds = totalTimeMs / 1000;

    const endDateTime = config.getCurrentTime();

    log('info', `========================================`);
    log('info', `🏁 CRAWL COMPLETED SUCCESSFULLY!`);
    log('info', `========================================`);
    log('info', `📅 End Time: ${endDateTime} (UTC+7)`);
    log('info', `⏱️  Total Time: ${totalTimeMinutes.toFixed(2)} minutes (${totalTimeSeconds.toFixed(1)} seconds)`);
    log('info', `📊 Total Tasks: ${allTasks.length}`);
    log('info', `🌐 Parallel Browsers: ${this.browsers.length}`);
    log('info', `📈 Tasks per minute: ${(allTasks.length / totalTimeMinutes).toFixed(1)}`);
    log('info', `📈 Average time per task: ${(totalTimeSeconds / allTasks.length).toFixed(1)}s`);
    log('info', `✅ Total Results: ${this.results.length} records`);
    log('info', `========================================`);

    await this.saveResults();
    await this.quitBrowsers();

    log('info', `🎯 Crawler completed successfully!`);
    log('info', `📁 Results saved to CSV files in results/ directory`);
  }

  async saveResults() {
    if (this.results.length === 0) {
      log('warn', "No results to save");
      return;
    }

    // Group results by hotel ID
    const resultsByHotel = {};
    this.results.forEach(result => {
      const hotelId = result.hotel_id;
      if (!resultsByHotel[hotelId]) {
        resultsByHotel[hotelId] = [];
      }
      resultsByHotel[hotelId].push(result);
    });

    // Save separate CSV file for each hotel
    const savedFiles = [];
    for (const [hotelId, hotelResults] of Object.entries(resultsByHotel)) {
      const filename = `results/hotel_${hotelId}_prices.csv`;

      const csvWriter = createObjectCsvWriter({
        path: filename,
        header: [
          { id: 'hotel_id', title: 'Hotel ID' },
          { id: 'checkin_date', title: 'Check-in Date' },
          { id: 'checkout_date', title: 'Check-out Date' },
          { id: 'room_name', title: 'Room Name' },
          { id: 'price', title: 'Price' },
          { id: 'crawl_time', title: 'Crawl Time' },
          { id: 'url', title: 'URL' },
        ]
      });

      await csvWriter.writeRecords(hotelResults);
      savedFiles.push(filename);
      log('info', `Hotel ${hotelId}: ${hotelResults.length} records saved to ${filename}`);
    }

    // Also save combined file
    const combinedFilename = 'results/all_hotels_combined.csv';
    const combinedCsvWriter = createObjectCsvWriter({
      path: combinedFilename,
      header: [
        { id: 'hotel_id', title: 'Hotel ID' },
        { id: 'checkin_date', title: 'Check-in Date' },
        { id: 'checkout_date', title: 'Check-out Date' },
        { id: 'room_name', title: 'Room Name' },
        { id: 'price', title: 'Price' },
        { id: 'crawl_time', title: 'Crawl Time' },
        { id: 'url', title: 'URL' },
      ]
    });

    await combinedCsvWriter.writeRecords(this.results);
    savedFiles.push(combinedFilename);

    log('info', `Total ${this.results.length} records saved to ${savedFiles.length} files:`);
    savedFiles.forEach(file => log('info', `  - ${file}`));
  }

  async quitBrowsers() {
    log('info', `Closing ${this.browsers.length} browsers...`);
    const closePromises = this.browsers.map(async (browser, index) => {
      try {
        await browser.close();
        log('info', `Browser ${index + 1} closed`);
      } catch (e) {
        log('error', `Failed to close browser ${index + 1}: ${e.message}`);
      }
    });
    await Promise.all(closePromises);
    this.browsers = [];
    log('info', "All browsers closed");
  }
}

(async () => {
  try {
    globalCrawler = new TripCrawler();
    await globalCrawler.runCrawler(); // Uses config.getHotelUrls() automatically
  } catch (error) {
    log('error', `💥 Crawler failed: ${error.message}`);
    await gracefulShutdown('CRAWLER_ERROR');
  }
})();
