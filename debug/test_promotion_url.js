// TODO: DELETE THIS FILE AFTER REFACTORING - Debug script for testing promotion URLs
const { chromium } = require('playwright');

async function testPromotionUrl() {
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

  // Test URL with promotion from user
  const testUrl = 'https://jp.trip.com/hotels/detail/?cityId=35751&hotelId=6999388&locale=ja_jp&checkIn=2025-10-22&checkOut=2025-10-23&crn=1&adult=2&children=0';

  try {
    console.log('🔍 Testing promotion URL...');
    await page.goto(testUrl, { timeout: 20000, waitUntil: 'domcontentloaded' });

    const title = await page.title();
    console.log(`📄 Title: ${title}`);

    // Wait for dynamic content
    console.log('⏳ Waiting for dynamic content (8 seconds)...');
    await page.waitForTimeout(8000);

    // Check for room data
    let roomCards = await page.locator('[class*="commonRoomCard__"]').all();
    let saleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();

    console.log(`\n=== INITIAL CHECK ===`);
    console.log(`Room cards: ${roomCards.length}`);
    console.log(`Sale room items: ${saleRoomItems.length}`);

    // If no data found, wait longer
    if (roomCards.length === 0 && saleRoomItems.length === 0) {
      console.log('\n⏳ No data found initially, waiting longer (5 more seconds)...');
      await page.waitForTimeout(5000);

      roomCards = await page.locator('[class*="commonRoomCard__"]').all();
      saleRoomItems = await page.locator('[class*="saleRoomItemBox__"]').all();

      console.log(`\n=== AFTER ADDITIONAL WAIT ===`);
      console.log(`Room cards: ${roomCards.length}`);
      console.log(`Sale room items: ${saleRoomItems.length}`);
    }

    // Test extraction
    console.log('\n=== TESTING EXTRACTION ===');
    const roomData = [];

    // Process sale room items first
    if (saleRoomItems.length > 0) {
      console.log(`Processing ${saleRoomItems.length} sale room items...`);

      for (let i = 0; i < Math.min(saleRoomItems.length, 10); i++) {
        const saleItem = saleRoomItems[i];
        try {
          // Extract room name
          let roomName = null;
          const roomNameElement = await saleItem.locator('[class*="title__"]').first();
          if (await roomNameElement.count() > 0) {
            roomName = await roomNameElement.textContent();
          }

          // Extract price
          let price = null;
          const priceElement = await saleItem.locator('[class*="saleRoomItemBox-priceBox-displayPrice__"] span').first();
          if (await priceElement.count() > 0) {
            price = await priceElement.textContent();
          }

          if (roomName && price) {
            roomData.push({
              room_name: roomName.trim(),
              price: price.trim()
            });
            console.log(`✅ Sale Item ${i + 1}: ${roomName.trim()} - ${price.trim()}`);
          }
        } catch (e) {
          console.log(`❌ Error processing sale item ${i + 1}: ${e.message}`);
        }
      }
    }

    // Process room cards if no sale items
    if (roomData.length === 0 && roomCards.length > 0) {
      console.log(`Processing ${roomCards.length} room cards...`);

      for (let i = 0; i < Math.min(roomCards.length, 10); i++) {
        const card = roomCards[i];
        try {
          // Extract room name
          let roomName = null;
          const roomNameElement = await card.locator('[class*="commonRoomCard-title__"]').first();
          if (await roomNameElement.count() > 0) {
            roomName = await roomNameElement.textContent();
          }

          // Extract price
          let price = null;
          const priceElement = await card.locator('[class*="saleRoomItemBox-priceBox-displayPrice__"] span').first();
          if (await priceElement.count() > 0) {
            price = await priceElement.textContent();
          }

          if (roomName && price) {
            roomData.push({
              room_name: roomName.trim(),
              price: price.trim()
            });
            console.log(`✅ Room Card ${i + 1}: ${roomName.trim()} - ${price.trim()}`);
          }
        } catch (e) {
          console.log(`❌ Error processing room card ${i + 1}: ${e.message}`);
        }
      }
    }

    console.log(`\n📊 Total extracted: ${roomData.length} rooms`);

    if (roomData.length > 0) {
      console.log('\n✅ SUCCESS: Found room data!');
    } else {
      console.log('\n❌ FAILED: No room data found');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

testPromotionUrl().catch(console.error);
