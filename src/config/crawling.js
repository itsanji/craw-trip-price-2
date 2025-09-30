/**
 * Crawling Configuration
 * Centralized crawling settings for Trip.com crawler
 */

const crawlingConfig = {
  // Number of days to crawl from today
  crawlDays: 180,

  // Number of parallel browsers
  parallelBrowsers: 12,

  // Batch size for processing
  batchSize: 500,

  // Max retries for failed operations
  maxRetries: 3,

  // Environment mode: 'demo' or 'production'
  environment: 'demo',

  // Hotel URLs for demo
  demoHotelUrls: [
    "https://jp.trip.com/hotels/detail/?cityId=35751&hotelId=6999388&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=1802&hotelId=17452510&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=6167&hotelId=1649688&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=50334&hotelId=96338616&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=735&hotelId=97354692&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=248&hotelId=25017761&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=35754&hotelId=33498636&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=1175&hotelId=63337011&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0",
    "https://jp.trip.com/hotels/detail/?cityId=734&hotelId=30899088&checkIn=2025-10-01&checkOut=2025-10-02&crn=1&adult=1&children=0"
  ],

  // Production settings
  production: {
    totalHotels: 300,
    crawlDays: 180,
    parallelBrowsers: 50,
    maxCrawlTimeHours: 8,
    ec2Specs: {
      vCPUs: 16,
      memory: "32 GiB",
      processor: "AMD EPYC 7R13 (3rd generation)",
      clockSpeed: "Up to 3.6 GHz",
      architecture: "x86_64",
      threadsPerCore: 2
    }
  },

  // Demo settings
  demo: {
    crawlDays: 10,
    parallelBrowsers: 8,
    hotelUrls: [
      "https://jp.trip.com/hotels/detail/?cityId=734&hotelId=88609244&locale=ja_jp&checkIn=2025-09-04&checkOut=2025-09-05&crn=1&adult=2&children=0",
      "https://jp.trip.com/hotels/detail/?cityId=734&hotelId=62987948&locale=ja_jp&checkIn=2025-09-29&checkOut=2025-09-30&crn=1&adult=1&children=0"
    ]
  },

  // Helper methods
  getCrawlDays() {
    return this.crawlDays;
  },

  getParallelBrowsers() {
    return this.parallelBrowsers;
  },

  getBatchSize() {
    return this.batchSize;
  },

  getMaxRetries() {
    return this.maxRetries;
  },

  getHotelUrls() {
    return this.environment === 'production' ? this.generateProductionHotelUrls() : this.demoHotelUrls;
  },

  generateProductionHotelUrls() {
    // Generate 300 hotel URLs for production (placeholder - should be loaded from database)
    const hotelIds = [
      88609244, 62987948, // Demo hotels
      6999388, 35953735,  // Additional hotels
      // Add more hotel IDs here for production
    ];

    const urls = [];
    for (const hotelId of hotelIds) {
      const url = `https://jp.trip.com/hotels/detail/?cityId=734&hotelId=${hotelId}&locale=ja_jp&checkIn=2025-09-04&checkOut=2025-09-05&crn=1&adult=2&children=0`;
      urls.push(url);
    }
    return urls;
  },

  getMaxCrawlTime() {
    return this.production.maxCrawlTimeHours * 60 * 60 * 1000;
  },

  getEC2Specs() {
    return this.production.ec2Specs;
  }
};

module.exports = crawlingConfig;
