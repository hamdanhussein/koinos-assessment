const request = require('supertest');
const express = require('express');
const fs = require('fs').promises;
const path = require('path');

// Mock the data file path
const TEST_DATA_PATH = path.join(__dirname, 'test-items.json');

// Mock fs.promises to use our test file
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    unlink: jest.fn()
  },
  watchFile: jest.fn()
}));

const mockFs = require('fs').promises;

// Create test app
const app = express();
app.use(express.json());

// We need to require the router after mocking fs
let itemsRouter;

beforeAll(() => {
  // Clear the module cache and require the router with mocked fs
  delete require.cache[require.resolve('../items')];
  itemsRouter = require('../items');
  app.use('/api/items', itemsRouter);
  
  // Add error handling middleware
  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ message: err.message });
  });
});

// Test data
const testItems = [
  { id: 1, name: 'Test Laptop', category: 'Electronics', price: 1000 },
  { id: 2, name: 'Test Chair', category: 'Furniture', price: 500 },
  { id: 3, name: 'Test Phone', category: 'Electronics', price: 800 }
];

let currentTestData = [...testItems];

describe('Items Routes', () => {
  beforeEach(() => {
    // Reset test data
    currentTestData = [...testItems];
    
    // Mock fs.readFile to return our test data
    mockFs.readFile.mockImplementation(() => {
      return Promise.resolve(JSON.stringify(currentTestData));
    });
    
    // Mock fs.writeFile to update our test data
    mockFs.writeFile.mockImplementation(async (path, data) => {
      currentTestData = JSON.parse(data);
      return Promise.resolve();
    });
    
    // Mock fs.unlink
    mockFs.unlink.mockResolvedValue();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/items', () => {
    it('should return all items with pagination', async () => {
      const response = await request(app)
        .get('/api/items')
        .expect(200);

      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body.items).toHaveLength(3);
      expect(response.body.pagination.total).toBe(3);
    });

    it('should support pagination with limit and offset', async () => {
      const response = await request(app)
        .get('/api/items?limit=2&offset=1')
        .expect(200);

      expect(response.body.items).toHaveLength(2);
      expect(response.body.pagination.limit).toBe(2);
      expect(response.body.pagination.offset).toBe(1);
    });

    it('should support search by name', async () => {
      const response = await request(app)
        .get('/api/items?q=laptop')
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].name).toBe('Test Laptop');
    });

    it('should support search by category', async () => {
      const response = await request(app)
        .get('/api/items?q=electronics')
        .expect(200);

      expect(response.body.items).toHaveLength(2);
      expect(response.body.items.every(item => item.category === 'Electronics')).toBe(true);
    });

    it('should return empty results for non-matching search', async () => {
      const response = await request(app)
        .get('/api/items?q=nonexistent')
        .expect(200);

      expect(response.body.items).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    });

    it('should handle file read errors gracefully', async () => {
      // Mock fs.readFile to throw an error
      mockFs.readFile.mockRejectedValue(new Error('File not found'));

      const response = await request(app)
        .get('/api/items')
        .expect(500);
    });
  });

  describe('GET /api/items/:id', () => {
    it('should return a specific item by id', async () => {
      const response = await request(app)
        .get('/api/items/1')
        .expect(200);

      expect(response.body).toEqual(testItems[0]);
    });

    it('should return 404 for non-existent item', async () => {
      const response = await request(app)
        .get('/api/items/999')
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should handle invalid id format', async () => {
      const response = await request(app)
        .get('/api/items/invalid')
        .expect(404);
    });
  });

  describe('POST /api/items', () => {
    it('should create a new item successfully', async () => {
      const newItem = {
        name: 'New Test Item',
        category: 'Test Category',
        price: 299
      };

      const response = await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(newItem.name);
      expect(response.body.category).toBe(newItem.category);
      expect(response.body.price).toBe(newItem.price);

      // Verify item was added to the data (currentTestData should be updated)
      expect(currentTestData).toHaveLength(4);
      expect(currentTestData[3].name).toBe('Test Book');
    });

    it('should validate required fields', async () => {
      const invalidItem = {
        name: 'Test Item'
        // missing category and price
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Missing required fields');
    });

    it('should validate price is a number', async () => {
      const invalidItem = {
        name: 'Test Item',
        category: 'Test Category',
        price: 'not-a-number'
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);
    });

    it('should trim whitespace from name and category', async () => {
      const itemWithWhitespace = {
        name: '  Trimmed Item  ',
        category: '  Trimmed Category  ',
        price: 199
      };

      const response = await request(app)
        .post('/api/items')
        .send(itemWithWhitespace)
        .expect(201);

      expect(response.body.name).toBe('Trimmed Item');
      expect(response.body.category).toBe('Trimmed Category');
    });

    it('should handle file write errors gracefully', async () => {
      // Mock fs.writeFile to throw an error
      mockFs.writeFile.mockRejectedValue(new Error('Write permission denied'));
      
      const newItem = {
        name: 'Test Item',
        category: 'Test Category',
        price: 299
      };

      const response = await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(500);
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed JSON in data file', async () => {
      // Mock fs.readFile to return invalid JSON
      mockFs.readFile.mockResolvedValue('invalid json content');

      const response = await request(app)
        .get('/api/items')
        .expect(500);
    });

    it('should handle empty data file', async () => {
      // Mock fs.readFile to return empty array
      mockFs.readFile.mockResolvedValue('[]');

      const response = await request(app)
        .get('/api/items')
        .expect(200);

      expect(response.body.items).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    });
  });
});