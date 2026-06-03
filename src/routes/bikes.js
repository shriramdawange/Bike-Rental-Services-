const express = require('express');
const { db } = require('../database/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/bikes - Get all bikes (public)
router.get('/', (req, res) => {
  try {
    const bikes = db.prepare('SELECT * FROM bikes ORDER BY created_at DESC').all();
    res.json(bikes);
  } catch (err) {
    console.error('Get bikes error:', err);
    res.status(500).json({ error: 'Failed to fetch bikes.' });
  }
});

// GET /api/bikes/:id - Get single bike
router.get('/:id', (req, res) => {
  try {
    const bike = db.prepare('SELECT * FROM bikes WHERE id = ?').get(req.params.id);
    if (!bike) return res.status(404).json({ error: 'Bike not found.' });
    res.json(bike);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bike.' });
  }
});

// POST /api/bikes - Add new bike (Admin only)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
  const { brand, model, price_per_hour, image_url, description } = req.body;

  if (!brand || !model || !price_per_hour) {
    return res.status(400).json({ error: 'Brand, model, and price_per_hour are required.' });
  }

  if (isNaN(price_per_hour) || price_per_hour <= 0) {
    return res.status(400).json({ error: 'Price per hour must be a positive number.' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO bikes (brand, model, price_per_hour, image_url, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(brand, model, parseFloat(price_per_hour), image_url || null, description || null);

    const newBike = db.prepare('SELECT * FROM bikes WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Bike added successfully.', bike: newBike });
  } catch (err) {
    console.error('Add bike error:', err);
    res.status(500).json({ error: 'Failed to add bike.' });
  }
});

// PATCH /api/bikes/:id/availability - Toggle availability (Admin only)
router.patch('/:id/availability', authenticateToken, requireAdmin, (req, res) => {
  const { is_available } = req.body;

  if (typeof is_available === 'undefined') {
    return res.status(400).json({ error: 'is_available field is required.' });
  }

  try {
    const bike = db.prepare('SELECT * FROM bikes WHERE id = ?').get(req.params.id);
    if (!bike) return res.status(404).json({ error: 'Bike not found.' });

    db.prepare('UPDATE bikes SET is_available = ? WHERE id = ?')
      .run(is_available ? 1 : 0, req.params.id);

    const updated = db.prepare('SELECT * FROM bikes WHERE id = ?').get(req.params.id);
    res.json({ message: 'Availability updated.', bike: updated });
  } catch (err) {
    console.error('Update availability error:', err);
    res.status(500).json({ error: 'Failed to update availability.' });
  }
});

// DELETE /api/bikes/:id - Delete bike (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const bike = db.prepare('SELECT * FROM bikes WHERE id = ?').get(req.params.id);
    if (!bike) return res.status(404).json({ error: 'Bike not found.' });

    db.prepare('DELETE FROM bikes WHERE id = ?').run(req.params.id);
    res.json({ message: 'Bike deleted successfully.' });
  } catch (err) {
    console.error('Delete bike error:', err);
    res.status(500).json({ error: 'Failed to delete bike.' });
  }
});

module.exports = router;
