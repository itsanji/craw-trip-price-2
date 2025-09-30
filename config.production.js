/**
 * Legacy Production Configuration Wrapper
 * Backward compatibility wrapper for old config.production.js
 */

const newConfig = require('./src/config');

// Override with production settings
newConfig.headless = true;
newConfig.crawlDays = 180;
newConfig.parallelBrowsers = 12;
newConfig.environment = 'production';
newConfig.outputCsvFile = 'results/trip_hotel_prices_production.csv';
newConfig.batchSize = 500;

module.exports = newConfig;
