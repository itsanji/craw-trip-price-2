/**
 * Data Extractor Utility
 * Data extraction utilities for Trip.com crawler
 */

const patterns = require('../constants/patterns');
const selectors = require('../constants/selectors');
const config = require('../config');

class DataExtractor {
  /**
   * Extract room data from sale room items
   * @param {Array} saleRoomItems - Array of sale room item elements
   * @param {Object} urlData - URL data object
   * @returns {Array} - Array of extracted room data
   */
  async extractFromSaleRoomItems(saleRoomItems, urlData) {
    const roomData = [];
    const { hotelId, checkinDate, checkoutDate, url } = urlData;

    for (const saleItem of saleRoomItems) {
      try {
        // Extract room name
        let roomName = null;
        const roomNameElement = await saleItem.locator('[class*="title__"]').first();
        if (await roomNameElement.count() > 0) {
          roomName = await roomNameElement.textContent();
        }

        // Extract price
        let price = null;
        const priceElement = await saleItem.locator('[class*="saleRoomItemBox-priceBox-displayPrice__"] span').first();
        if (await priceElement.count() > 0) {
          price = await priceElement.textContent();
        }

        if (roomName && price) {
          roomData.push({
            hotel_id: hotelId,
            checkin_date: checkinDate,
            checkout_date: checkoutDate,
            room_name: roomName.trim(),
            price: price.trim(),
            crawl_time: config.getCurrentTime(),
            url: url
          });
        }
      } catch (e) {
        // Continue processing other items
        console.error(`Error processing sale room item: ${e.message}`);
      }
    }

    return roomData;
  }

  /**
   * Extract room data from room cards
   * @param {Array} roomCards - Array of room card elements
   * @param {Object} urlData - URL data object
   * @returns {Array} - Array of extracted room data
   */
  async extractFromRoomCards(roomCards, urlData) {
    const roomData = [];
    const { hotelId, checkinDate, checkoutDate, url } = urlData;

    for (const card of roomCards) {
      try {
        // Extract room name with multiple fallback selectors
        let roomName = null;
        for (const selector of selectors.roomName) {
          try {
            const roomNameElement = await card.locator(selector).first();
            roomName = await roomNameElement.textContent();
            if (roomName && roomName.trim()) break;
          } catch (e) {
            // Try next selector
          }
        }

        // Extract price with multiple fallback selectors
        let price = null;
        for (const selector of selectors.price) {
          try {
            const priceElement = await card.locator(selector).first();
            price = await priceElement.textContent();
            if (price && price.trim()) break;
          } catch (e) {
            // Try next selector
          }
        }

        if (roomName && price) {
          roomData.push({
            hotel_id: hotelId,
            checkin_date: checkinDate,
            checkout_date: checkoutDate,
            room_name: roomName.trim(),
            price: price.trim(),
            crawl_time: config.getCurrentTime(),
            url: url
          });
        } else if (roomName) {
          // Save room even without price
          roomData.push({
            hotel_id: hotelId,
            checkin_date: checkinDate,
            checkout_date: checkoutDate,
            room_name: roomName.trim(),
            price: 'N/A',
            crawl_time: config.getCurrentTime(),
            url: url
          });
        }
      } catch (e) {
        console.error(`Error processing room card: ${e.message}`);
      }
    }

    return roomData;
  }

  /**
   * Extract room data using alternative selectors
   * @param {Object} page - Playwright page object
   * @param {Object} urlData - URL data object
   * @returns {Array} - Array of extracted room data
   */
  async extractUsingAlternativeSelectors(page, urlData) {
    const roomData = [];
    const { hotelId, checkinDate, checkoutDate, url } = urlData;

    for (const selector of selectors.alternative) {
      try {
        const elements = await page.locator(selector).count();
        if (elements > 0) {
          const alternativeCards = await page.locator(selector).all();

          for (const card of alternativeCards) {
            try {
              const cardText = await card.textContent();
              if (cardText && cardText.trim().length > 10) {
                const lines = cardText.trim().split('\n').filter(line => line.trim());
                const roomName = lines[0] || 'Unknown Room';
                const priceMatch = cardText.match(patterns.priceRegex);
                const price = priceMatch ? priceMatch[0] : 'N/A';

                if ((roomName !== 'Unknown Room' && roomName.length > 2) || (price !== 'N/A' && price.length > 2)) {
                  roomData.push({
                    hotel_id: hotelId,
                    checkin_date: checkinDate,
                    checkout_date: checkoutDate,
                    room_name: roomName,
                    price: price,
                    crawl_time: config.getCurrentTime(),
                    url: url
                  });
                }
              }
            } catch (e) {
              // Continue processing
            }
          }
        }
      } catch (e) {
        // Continue with next selector
      }
    }

    return roomData;
  }

  /**
   * Check if page is redirected to login
   * @param {Object} page - Playwright page object
   * @returns {boolean} - Whether page is redirected to login
   */
  async isLoginPage(page) {
    try {
      const title = await page.title();
      return patterns.loginDetection.some(pattern => 
        title.toLowerCase().includes(pattern.toLowerCase())
      );
    } catch {
      return false;
    }
  }
}

module.exports = DataExtractor;
