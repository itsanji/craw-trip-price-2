/**
 * Logger Utility
 * Centralized logging functionality for Trip.com crawler
 */

const fs = require('fs');
const config = require('../config');

class Logger {
  constructor() {
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    try {
      if (!fs.existsSync('logs')) {
        fs.mkdirSync('logs', { recursive: true });
      }
    } catch (e) {
      console.error('Failed to create logs directory:', e.message);
    }
  }

  log(level, message) {
    const timestamp = config.getLogTimestamp();
    const logMessage = `${timestamp} - ${level.toUpperCase()} - ${message}`;

    // Log to console
    if (config.logToConsole) {
      console.log(logMessage);
    }

    // Log to file
    if (config.logToFile) {
      try {
        fs.appendFileSync(config.logFile, logMessage + '\n');
      } catch (e) {
        console.error('Failed to write to log file:', e.message);
      }
    }
  }

  info(message) {
    this.log('info', message);
  }

  warn(message) {
    this.log('warn', message);
  }

  error(message) {
    this.log('error', message);
  }

  debug(message) {
    this.log('debug', message);
  }
}

module.exports = Logger;
