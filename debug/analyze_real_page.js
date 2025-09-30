// TODO: DELETE THIS FILE AFTER REFACTORING - Debug script for analyzing real page HTML structure
const { chromium } = require('playwright');

async function analyzeRealPage() {
  const browser = await chromium.launch({
    headless: false,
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
      '--disable-client-side-phishing-detection',
      '--disable-component-extensions-with-background-pages',
      '--disable-hang-monitor',
      '--disable-prompt-on-repost',
      '--disable-domain-reliability',
      '--disable-features=TranslateUI,BlinkGenPropertyTrees',
      '--window-size=1280,720',
      '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ]
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 720 },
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
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5],
    });
    Object.defineProperty(navigator, 'languages', {
      get: () => ['ja-JP', 'ja', 'en'],
    });
    const originalQuery = window.navigator.permissions.query;
    window.navigator.permissions.query = (parameters) => (
      parameters.name === 'notifications' ?
        Promise.resolve({ state: Notification.permission }) :
        originalQuery(parameters)
    );
  });

  // Test URL from user
  const testUrl = 'https://jp.trip.com/hotels/detail/?cityId=35751&hotelId=6999388&locale=ja_jp&checkIn=2025-10-22&checkOut=2025-10-23&crn=1&adult=2&children=0';

  try {
    console.log('🔍 Loading real page to analyze HTML structure...');
    await page.goto(testUrl, { timeout: 20000, waitUntil: 'domcontentloaded' });

    const title = await page.title();
    console.log(`📄 Title: ${title}`);

    // Wait for dynamic content
    console.log('⏳ Waiting for dynamic content...');
    await page.waitForTimeout(8000);

    // Check current selectors
    console.log('\n=== CHECKING CURRENT SELECTORS ===');
    const currentSelectors = [
      '[class*="commonRoomCard__"]',
      '[class*="saleRoomItemBox__"]',
      '[class*="mainRoomList__"]',
      '[data-test-id="mainRoomList"]'
    ];

    for (const selector of currentSelectors) {
      const count = await page.locator(selector).count();
      console.log(`${selector}: ${count} elements`);
    }

    // Look for room-related elements with different patterns
    console.log('\n=== SEARCHING FOR ROOM ELEMENTS ===');
    const roomPatterns = [
      '*:has-text("ルーム")',
      '*:has-text("ツイン")',
      '*:has-text("キング")',
      '*:has-text("デラックス")',
      '*:has-text("客室")',
      '*:has-text("部屋")'
    ];

    for (const pattern of roomPatterns) {
      const count = await page.locator(pattern).count();
      if (count > 0) {
        console.log(`${pattern}: ${count} elements`);
      }
    }

    // Look for price elements
    console.log('\n=== SEARCHING FOR PRICE ELEMENTS ===');
    const pricePatterns = [
      '*:has-text("円")',
      '*:has-text("¥")',
      '*:has-text("価格")',
      '*:has-text("料金")'
    ];

    for (const pattern of pricePatterns) {
      const count = await page.locator(pattern).count();
      if (count > 0) {
        console.log(`${pattern}: ${count} elements`);
      }
    }

    // Look for all classes containing "room", "card", "price", "hotel"
    console.log('\n=== ANALYZING ALL CLASSES ===');
    const allClasses = await page.evaluate(() => {
      const elements = document.querySelectorAll('*');
      const classes = new Set();
      elements.forEach(el => {
        el.classList.forEach(cls => classes.add(cls));
      });
      return Array.from(classes);
    });

    const roomClasses = allClasses.filter(cls =>
      cls.toLowerCase().includes('room') ||
      cls.toLowerCase().includes('card') ||
      cls.toLowerCase().includes('price') ||
      cls.toLowerCase().includes('hotel') ||
      cls.toLowerCase().includes('booking') ||
      cls.toLowerCase().includes('reservation')
    );

    console.log(`Found ${roomClasses.length} relevant classes:`);
    roomClasses.forEach(cls => console.log(`  - ${cls}`));

    // Look for elements with data attributes
    console.log('\n=== SEARCHING FOR DATA ATTRIBUTES ===');
    const dataAttributes = await page.evaluate(() => {
      const elements = document.querySelectorAll('[data-test-id], [data-test], [data-cy], [data-qa]');
      const attrs = new Set();
      elements.forEach(el => {
        Array.from(el.attributes).forEach(attr => {
          if (attr.name.startsWith('data-')) {
            attrs.add(`${attr.name}="${attr.value}"`);
          }
        });
      });
      return Array.from(attrs);
    });

    console.log(`Found ${dataAttributes.length} data attributes:`);
    dataAttributes.forEach(attr => console.log(`  - ${attr}`));

    // Look for specific text patterns that might indicate room sections
    console.log('\n=== SEARCHING FOR ROOM SECTION TEXT ===');
    const sectionTexts = [
      '客室タイプを選択',
      '部屋タイプ',
      'ルームタイプ',
      '予約',
      '選択',
      '料金',
      '価格'
    ];

    for (const text of sectionTexts) {
      const elements = await page.locator(`*:has-text("${text}")`).count();
      if (elements > 0) {
        console.log(`"${text}": ${elements} elements`);
      }
    }

    // Get HTML content to analyze structure
    console.log('\n=== ANALYZING HTML STRUCTURE ===');
    const html = await page.content();
    console.log(`HTML length: ${html.length} characters`);

    // Look for specific patterns in HTML
    const htmlPatterns = [
      'room',
      'Room',
      'card',
      'Card',
      'price',
      'Price',
      'booking',
      'Booking',
      'reservation',
      'Reservation'
    ];

    for (const pattern of htmlPatterns) {
      const matches = (html.match(new RegExp(pattern, 'gi')) || []).length;
      console.log(`HTML pattern "${pattern}": ${matches} occurrences`);
    }

    // Try to find any clickable elements that might load room data
    console.log('\n=== LOOKING FOR CLICKABLE ELEMENTS ===');
    const clickableSelectors = [
      'button',
      '[role="button"]',
      'a',
      '[onclick]',
      '[class*="button"]',
      '[class*="btn"]',
      '[class*="click"]'
    ];

    for (const selector of clickableSelectors) {
      const count = await page.locator(selector).count();
      if (count > 0) {
        console.log(`${selector}: ${count} elements`);
      }
    }

    // Look for any elements that might contain room information
    console.log('\n=== SEARCHING FOR POTENTIAL ROOM CONTAINERS ===');
    const containerSelectors = [
      '[class*="container"]',
      '[class*="wrapper"]',
      '[class*="section"]',
      '[class*="list"]',
      '[class*="grid"]',
      '[class*="item"]',
      '[class*="box"]'
    ];

    for (const selector of containerSelectors) {
      const count = await page.locator(selector).count();
      if (count > 0) {
        console.log(`${selector}: ${count} elements`);
      }
    }

    console.log('\n🔍 Analysis complete. Check browser window for visual inspection.');
    console.log('⏳ Browser will stay open for 60 seconds for manual inspection...');
    await page.waitForTimeout(60000);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

analyzeRealPage().catch(console.error);
