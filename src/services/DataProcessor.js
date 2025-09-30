/**
 * Data Processor Service
 * Processes and saves crawled data for Trip.com crawler
 */

const { createObjectCsvWriter } = require('csv-writer');
const config = require('../config');
const Logger = require('../utils/logger');

class DataProcessor {
  constructor() {
    this.results = [];
    this.resultsLock = false;
    this.logger = new Logger();
  }

  /**
   * Add results to the collection (thread-safe)
   * @param {Array} newResults - New results to add
   */
  async addResults(newResults) {
    while (this.resultsLock) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    this.resultsLock = true;
    this.results.push(...newResults);
    this.resultsLock = false;
  }

  /**
   * Get all results
   * @returns {Array} - All collected results
   */
  getResults() {
    return this.results;
  }

  /**
   * Get results count
   * @returns {number} - Number of results
   */
  getResultsCount() {
    return this.results.length;
  }

  /**
   * Save results to CSV files
   */
  async saveResults() {
    if (this.results.length === 0) {
      this.logger.warn("No results to save");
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
      const filename = `${config.getResultsDir()}/hotel_${hotelId}_prices.csv`;

      const csvWriter = createObjectCsvWriter({
        path: filename,
        header: config.getCsvHeaders()
      });

      await csvWriter.writeRecords(hotelResults);
      savedFiles.push(filename);
      this.logger.info(`Hotel ${hotelId}: ${hotelResults.length} records saved to ${filename}`);
    }

    // Also save combined file
    const combinedFilename = `${config.getResultsDir()}/all_hotels_combined.csv`;
    const combinedCsvWriter = createObjectCsvWriter({
      path: combinedFilename,
      header: config.getCsvHeaders()
    });

    await combinedCsvWriter.writeRecords(this.results);
    savedFiles.push(combinedFilename);

    this.logger.info(`Total ${this.results.length} records saved to ${savedFiles.length} files:`);
    savedFiles.forEach(file => this.logger.info(`  - ${file}`));
  }

  /**
   * Clear all results
   */
  clearResults() {
    this.results = [];
  }
}

module.exports = DataProcessor;
