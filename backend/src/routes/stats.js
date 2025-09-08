const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Cache for stats
let statsCache = null;
let cacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Watch for file changes to invalidate cache
fs.watchFile(DATA_PATH, () => {
  statsCache = null;
  cacheTimestamp = null;
});

// Calculate stats from items data
function calculateStats(items) {
  if (items.length === 0) {
    return { total: 0, averagePrice: 0, categories: {} };
  }

  const categoryStats = items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});

  return {
    total: items.length,
    averagePrice: Math.round((items.reduce((acc, cur) => acc + cur.price, 0) / items.length) * 100) / 100,
    categories: categoryStats
  };
}

// GET /api/stats
router.get('/', (req, res, next) => {
  const now = Date.now();
  
  // Return cached stats if still valid
  if (statsCache && cacheTimestamp && (now - cacheTimestamp) < CACHE_DURATION) {
    return res.json(statsCache);
  }

  fs.readFile(DATA_PATH, 'utf8', (err, raw) => {
    if (err) return next(err);

    try {
      const items = JSON.parse(raw);
      const stats = calculateStats(items);
      
      // Cache the results
      statsCache = stats;
      cacheTimestamp = now;
      
      res.json(stats);
    } catch (parseErr) {
      next(parseErr);
    }
  });
});

module.exports = router;