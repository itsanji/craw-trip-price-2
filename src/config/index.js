/**
 * Main Configuration
 * Combines all configuration modules for Trip.com crawler
 */

const browserConfig = require('./browser');
const timingConfig = require('./timing');
const crawlingConfig = require('./crawling');
const loggingConfig = require('./logging');
const outputConfig = require('./output');

// Merge all configurations
const config = {
  ...browserConfig,
  ...timingConfig,
  ...crawlingConfig,
  ...loggingConfig,
  ...outputConfig,

  // Advanced settings
  advanced: {
    enableProxy: false,
    proxyList: []
  }
};

module.exports = config;
