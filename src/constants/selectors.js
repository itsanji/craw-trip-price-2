/**
 * CSS Selectors Constants
 * Centralized selectors for Trip.com crawler
 */

const selectors = {
  // Room card selectors
  roomCards: [
    '[class*="commonRoomCard__"]',
    '[class*="roomCard__"]',
    '[class*="RoomCard__"]',
    '[class*="room__"]',
    '[class*="Room__"]',
    '[class*="hotel__"]',
    '[class*="Hotel__"]'
  ],

  // Sale room item selectors
  saleRoomItems: [
    '[class*="saleRoomItemBox__"]'
  ],

  // Room name selectors
  roomName: [
    '[class*="commonRoomCard-title__"]',
    '[class*="title__"]',
    '[class*="name__"]',
    '[class*="roomName__"]',
    '[class*="room-name__"]',
    '[class*="room__"]',
    '[class*="Room__"]'
  ],

  // Price selectors
  price: [
    '[class*="saleRoomItemBox-priceBox-displayPrice__"] span',
    '[class*="saleRoomItemBox-priceBox-displayPrice__"]',
    '[class*="price__"] span',
    '[class*="Price__"] span',
    '[class*="displayPrice__"]',
    '[class*="realPrice__"]',
    '[class*="priceBox-container-realPrice__"]',
    '[class*="priceBox__"][class*="realPrice__"]',
    '[class*="commonRoomCard-price__"]',
    '[class*="roomPrice__"]'
  ],

  // Main room list selectors
  mainRoomList: [
    '[class*="mainRoomList__"]',
    '[data-test-id="mainRoomList"]'
  ],

  // Alternative selectors for fallback
  alternative: [
    '[class*="container"]',
    '[class*="wrapper"]',
    '[class*="section"]',
    '[class*="list"]',
    '[class*="grid"]',
    '[class*="item"]',
    '[class*="box"]'
  ],

  // Clickable elements
  clickable: [
    'button',
    '[role="button"]',
    'a',
    '[onclick]',
    '[class*="button"]',
    '[class*="btn"]',
    '[class*="click"]'
  ]
};

module.exports = selectors;
