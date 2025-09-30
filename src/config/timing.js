/**
 * Timing Configuration
 * Centralized timing settings for Trip.com crawler
 */

const timingConfig = {
  // Random delay between requests (seconds)
  minDelay: 0.1,
  maxDelay: 0.3,

  // Page load timeout (seconds)
  pageLoadTimeout: 8000,

  // Wait time for elements (seconds)
  elementWaitTimeout: 2000,

  // Delay between hotels (seconds)
  hotelDelayMin: 0.2,
  hotelDelayMax: 0.5,

  // Dynamic content wait time (seconds)
  dynamicContentWait: 8000,

  // Additional wait for promotional content (seconds)
  promotionWait: 5000,

  // Task delay between processing (milliseconds)
  taskDelayMin: 50,
  taskDelayMax: 250,

  // Helper methods
  getRandomDelay() {
    return Math.random() * (this.maxDelay - this.minDelay) + this.minDelay;
  },

  getHotelDelay() {
    return Math.random() * (this.hotelDelayMax - this.hotelDelayMin) + this.hotelDelayMin;
  },

  getTaskDelay() {
    return Math.random() * (this.taskDelayMax - this.taskDelayMin) + this.taskDelayMin;
  }
};

module.exports = timingConfig;
