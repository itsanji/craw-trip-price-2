/**
 * URL Helper Utility
 * URL manipulation and generation utilities for Trip.com crawler
 */

const { URLSearchParams } = require('url');
const { format, addDays } = require('date-fns');
const config = require('../config');

class UrlHelper {
  /**
   * Extract hotel information from URL
   * @param {string} url - Hotel URL
   * @returns {Object} - { hotelId, cityId }
   */
  extractHotelInfo(url) {
    const urlObj = new URL(url);
    const params = new URLSearchParams(urlObj.search);
    const hotelId = params.get('hotelId');
    const cityId = params.get('cityId');
    return { hotelId, cityId };
  }

  /**
   * Generate date URLs for a hotel
   * @param {string} baseUrl - Base hotel URL
   * @param {number} days - Number of days to crawl (optional)
   * @returns {Array} - Array of URL data objects
   */
  generateDateUrls(baseUrl, days = null) {
    const crawlDays = days || config.getCrawlDays();
    const { hotelId, cityId } = this.extractHotelInfo(baseUrl);
    const urls = [];
    let startDate = new Date();

    for (let i = 0; i < crawlDays; i++) {
      const checkinDate = addDays(startDate, i);
      const checkoutDate = addDays(checkinDate, 1);
      const checkinStr = format(checkinDate, 'yyyy-MM-dd');
      const checkoutStr = format(checkoutDate, 'yyyy-MM-dd');
      const newUrl = `https://jp.trip.com/hotels/detail/?cityId=${cityId}&hotelId=${hotelId}&locale=ja_jp&checkIn=${checkinStr}&checkOut=${checkoutStr}&crn=1&adult=2&children=0`;
      urls.push({
        url: newUrl,
        checkinDate: checkinStr,
        checkoutDate: checkoutStr,
        hotelId
      });
    }
    return urls;
  }

  /**
   * Validate URL format
   * @param {string} url - URL to validate
   * @returns {boolean} - Whether URL is valid
   */
  isValidUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = UrlHelper;
