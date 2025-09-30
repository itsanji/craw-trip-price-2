/**
 * Text Patterns Constants
 * Centralized text patterns for Trip.com crawler
 */

const patterns = {
  // Room-related text patterns
  roomText: [
    'ルーム',
    'ツイン',
    'キング',
    'デラックス',
    '客室',
    '部屋',
    'room',
    'Room',
    'twin',
    'king',
    'deluxe'
  ],

  // Price-related text patterns
  priceText: [
    '円',
    '¥',
    '価格',
    '料金',
    '$',
    'price',
    'Price',
    'cost',
    'Cost'
  ],

  // Section text patterns
  sectionText: [
    '客室タイプを選択',
    '部屋タイプ',
    'ルームタイプ',
    '予約',
    '選択',
    '料金',
    '価格',
    'booking',
    'reservation',
    'select'
  ],

  // Login/redirect detection
  loginDetection: [
    'Sign in',
    'Login',
    'ログイン',
    'signin',
    'sign-in'
  ],

  // Price regex patterns
  priceRegex: /[\d,]+円|[\d,]+¥|\$[\d,]+|[\d,]+/,

  // HTML patterns
  htmlPatterns: [
    'room',
    'Room',
    'card',
    'Card',
    'price',
    'Price',
    'booking',
    'Booking',
    'reservation',
    'Reservation'
  ]
};

module.exports = patterns;
