/**
 * Logging Configuration
 * Centralized logging settings for Trip.com crawler
 */

const loggingConfig = {
  // Log level: debug, info, warn, error
  logLevel: 'info',

  // Log to file
  logToFile: true,

  // Log file path
  logFile: 'logs/crawler.log',

  // Log to console
  logToConsole: true,

  // Timezone settings
  timezone: 'Asia/Ho_Chi_Minh',
  timezoneOffset: '+07:00',

  // Helper methods
  getCurrentTime() {
    return new Date().toLocaleString('vi-VN', {
      timeZone: this.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  },

  getLogTimestamp() {
    return new Date().toLocaleString('vi-VN', {
      timeZone: this.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  }
};

module.exports = loggingConfig;
