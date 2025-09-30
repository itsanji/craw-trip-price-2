/**
 * Main Entry Point
 * Refactored main entry point for Trip.com crawler
 */

const TripCrawler = require('./TripCrawler');

(async () => {
  try {
    const crawler = new TripCrawler();
    await crawler.run();
  } catch (error) {
    console.error(`💥 Crawler failed: ${error.message}`);
    process.exit(1);
  }
})();
