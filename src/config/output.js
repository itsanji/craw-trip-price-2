/**
 * Output Configuration
 * Centralized output settings for Trip.com crawler
 */

const outputConfig = {
  // Output CSV file path
  outputCsvFile: 'results/trip_hotel_prices_demo.csv',

  // Results directory
  resultsDir: 'results',

  // CSV headers
  csvHeaders: [
    { id: 'hotel_id', title: 'Hotel ID' },
    { id: 'checkin_date', title: 'Check-in Date' },
    { id: 'checkout_date', title: 'Check-out Date' },
    { id: 'room_name', title: 'Room Name' },
    { id: 'price', title: 'Price' },
    { id: 'crawl_time', title: 'Crawl Time' },
    { id: 'url', title: 'URL' }
  ],

  // Helper methods
  getOutputCsvFile() {
    return this.outputCsvFile;
  },

  getResultsDir() {
    return this.resultsDir;
  },

  getCsvHeaders() {
    return this.csvHeaders;
  }
};

module.exports = outputConfig;
