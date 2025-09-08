const express = require('express');
const fs = require('fs').promises; // Use promises version for async operations
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Async utility to read data
async function readData() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  return JSON.parse(raw);
}

// Async utility to write data
async function writeData(data) {
  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// GET /api/items
router.get('/', async (req, res, next) => {
  try {
    const data = await readData();
    const { limit, offset = 0, q } = req.query;
    let results = data;

    // Enhanced search: search in both name and category
    if (q) {
      const searchTerm = q.toLowerCase();
      results = results.filter(item => 
        item.name.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
      );
    }

    // Get total count before pagination
    const total = results.length;
    
    // Apply pagination
    const limitNum = parseInt(limit) || 10;
    const offsetNum = parseInt(offset) || 0;
    results = results.slice(offsetNum, offsetNum + limitNum);

    res.json({
      items: results,
      pagination: {
        total,
        limit: limitNum,
        offset: offsetNum,
        hasMore: offsetNum + limitNum < total
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get('/:id', async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find(i => i.id === parseInt(req.params.id));
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items
router.post('/', async (req, res, next) => {
  try {
    // Basic validation for required fields
    const { name, category, price } = req.body;
    if (!name || !category || typeof price !== 'number') {
      const err = new Error('Missing required fields: name, category, price');
      err.status = 400;
      throw err;
    }

    const data = await readData();
    const newItem = {
      id: Date.now(),
      name: name.trim(),
      category: category.trim(),
      price: Number(price)
    };
    
    data.push(newItem);
    await writeData(data);
    res.status(201).json(newItem);
  } catch (err) {
    next(err);
  }
});

module.exports = router;