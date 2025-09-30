const { chromium } = require('playwright');

async function debugSelectors() {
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
      '--disable-features=TranslateUI,BlinkGenPropertyTrees'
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

  // Test URL
  const testUrl = 'https://jp.trip.com/hotels/detail/?cityId=35751&hotelId=35953735&locale=ja_jp&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=2&children=0';

  try {
    console.log('Loading page...');
    await page.goto(testUrl, { timeout: 15000, waitUntil: 'domcontentloaded' });
    
    const title = await page.title();
    console.log('Page title:', title);
    
    // Check for login redirect
    if (title.includes('Sign in') || title.includes('Login') || title.includes('ログイン')) {
      console.log('⚠️  REDIRECTED TO LOGIN PAGE - This indicates anti-bot protection');
      console.log('Current URL:', page.url());
      console.log('This is expected behavior for Trip.com anti-bot measures');
      console.log('The main crawler handles this with stealth techniques');
      await browser.close();
      return;
    }
    
    // Wait for dynamic content
    await page.waitForTimeout(3000);
    
    // Test different selectors
    const selectors = [
      '[class*="mainRoomList__"]',
      '[data-test-id="mainRoomList"]',
      '[class*="commonRoomCard__"]',
      '[class*="saleRoomItemBox__"]',
      '[class*="roomCard__"]',
      '[class*="Card__"]',
      '[class*="room__"]',
      '[class*="Room__"]',
      '[class*="hotel__"]',
      '[class*="Hotel__"]'
    ];
    
    console.log('\n=== TESTING SELECTORS ===');
    for (const selector of selectors) {
      const count = await page.locator(selector).count();
      console.log(`Selector "${selector}": ${count} elements found`);
      
      if (count > 0) {
        // Get text content of first element
        const firstElement = page.locator(selector).first();
        const text = await firstElement.textContent();
        console.log(`  First element content: "${text?.substring(0, 100)}..."`);
        
        // Get class attribute
        const className = await firstElement.getAttribute('class');
        console.log(`  First element class: "${className}"`);
      }
    }
    
    // Find elements containing "room" or "price"
    const roomElements = await page.locator('*:has-text("ルーム"), *:has-text("room"), *:has-text("Room")').count();
    console.log(`\nElements containing "room": ${roomElements}`);
    
    const priceElements = await page.locator('*:has-text("円"), *:has-text("¥"), *:has-text("$")').count();
    console.log(`Elements containing price: ${priceElements}`);
    
    // Get HTML for analysis
    const html = await page.content();
    console.log('\n=== HTML ANALYSIS ===');
    console.log('HTML length:', html.length);
    
    // Find specific patterns in HTML
    if (html.includes('commonRoomCard')) {
      console.log('✅ Found "commonRoomCard" in HTML');
    } else {
      console.log('❌ Not found "commonRoomCard" in HTML');
    }
    
    if (html.includes('mainRoomList')) {
      console.log('✅ Found "mainRoomList" in HTML');
    } else {
      console.log('❌ Not found "mainRoomList" in HTML');
    }
    
    if (html.includes('saleRoomItemBox')) {
      console.log('✅ Found "saleRoomItemBox" in HTML');
    } else {
      console.log('❌ Not found "saleRoomItemBox" in HTML');
    }
    
    // Tìm các class thực tế có chứa "room"
    const roomClassMatches = html.match(/class="[^"]*room[^"]*"/gi);
    if (roomClassMatches) {
      console.log('\n=== CÁC CLASS CHỨA "ROOM" ===');
      roomClassMatches.slice(0, 10).forEach(match => {
        console.log('  ', match);
      });
    }
    
    // Tìm các class thực tế có chứa "card"
    const cardClassMatches = html.match(/class="[^"]*card[^"]*"/gi);
    if (cardClassMatches) {
      console.log('\n=== CÁC CLASS CHỨA "CARD" ===');
      cardClassMatches.slice(0, 10).forEach(match => {
        console.log('  ', match);
      });
    }
    
    // Chờ người dùng kiểm tra thủ công
    console.log('\nTrang đã tải xong. Bạn có thể kiểm tra thủ công. Nhấn Enter để tiếp tục...');
    await new Promise(resolve => {
      process.stdin.once('data', () => resolve());
    });
    
  } catch (error) {
    console.error('Lỗi:', error.message);
  } finally {
    await browser.close();
  }
}

debugSelectors().catch(console.error);
