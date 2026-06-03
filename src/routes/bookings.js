const express = require('express');
const { db } = require('../database/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/bookings - Create a new booking
router.post('/', authenticateToken, (req, res) => {
  const { bike_id, start_time, end_time } = req.body;

  if (!bike_id || !start_time || !end_time) {
    return res.status(400).json({ error: 'bike_id, start_time, and end_time are required.' });
  }

  const start = new Date(start_time);
  const end = new Date(end_time);
  const now = new Date();

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return res.status(400).json({ error: 'Invalid date format.' });
  }

  if (start >= end) {
    return res.status(400).json({ error: 'end_time must be after start_time.' });
  }

  if (start < now) {
    return res.status(400).json({ error: 'start_time cannot be in the past.' });
  }

  try {
    // Check bike exists
    const bike = db.prepare('SELECT * FROM bikes WHERE id = ?').get(bike_id);
    if (!bike) return res.status(404).json({ error: 'Bike not found.' });
    if (!bike.is_available) {
      return res.status(409).json({ error: 'This bike is not available for booking.' });
    }

    // Check for overlapping confirmed bookings
    const overlap = db.prepare(`
      SELECT id FROM bookings
      WHERE bike_id = ?
        AND status = 'confirmed'
        AND NOT (end_time <= ? OR start_time >= ?)
    `).get(bike_id, start_time, end_time);

    if (overlap) {
      return res.status(409).json({ error: 'Bike is already booked for the selected time period.' });
    }

    // Calculate total price (hours * price_per_hour)
    const hours = (end - start) / (1000 * 60 * 60);
    const total_price = parseFloat((hours * bike.price_per_hour).toFixed(2));

    // Create booking in a transaction
    const createBooking = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO bookings (user_id, bike_id, start_time, end_time, total_price)
        VALUES (?, ?, ?, ?, ?)
      `).run(req.user.id, bike_id, start_time, end_time, total_price);

      // Mark bike as unavailable
      db.prepare('UPDATE bikes SET is_available = 0 WHERE id = ?').run(bike_id);

      return result.lastInsertRowid;
    });

    const bookingId = createBooking();

    const booking = db.prepare(`
      SELECT b.*, bk.brand, bk.model, bk.price_per_hour, bk.image_url
      FROM bookings b
      JOIN bikes bk ON b.bike_id = bk.id
      WHERE b.id = ?
    `).get(bookingId);

    res.status(201).json({
      message: 'Booking confirmed successfully!',
      booking
    });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
});

// GET /api/bookings/my - Get current user's bookings
router.get('/my', authenticateToken, (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT 
        b.id, b.start_time, b.end_time, b.total_price, b.status, b.created_at,
        bk.id as bike_id, bk.brand, bk.model, bk.price_per_hour, bk.image_url
      FROM bookings b
      JOIN bikes bk ON b.bike_id = bk.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `).all(req.user.id);

    res.json(bookings);
  } catch (err) {
    console.error('Get my bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
});

// GET /api/bookings/all - Get all bookings (Admin only)
router.get('/all', authenticateToken, requireAdmin, (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT 
        b.id, b.start_time, b.end_time, b.total_price, b.status, b.created_at,
        u.username, u.email,
        bk.brand, bk.model
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN bikes bk ON b.bike_id = bk.id
      ORDER BY b.created_at DESC
    `).all();

    res.json(bookings);
  } catch (err) {
    console.error('Get all bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch all bookings.' });
  }
});

// PATCH /api/bookings/:id/cancel - Cancel a booking
router.patch('/:id/cancel', authenticateToken, (req, res) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    // Only owner or admin can cancel
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ error: 'Only confirmed bookings can be cancelled.' });
    }

    const cancelBooking = db.transaction(() => {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(req.params.id);

      // Check if bike has other active bookings
      const otherBookings = db.prepare(`
        SELECT id FROM bookings
        WHERE bike_id = ? AND status = 'confirmed' AND id != ?
      `).get(booking.bike_id, booking.id);

      if (!otherBookings) {
        db.prepare('UPDATE bikes SET is_available = 1 WHERE id = ?').run(booking.bike_id);
      }
    });

    cancelBooking();

    res.json({ message: 'Booking cancelled successfully.' });
  } catch (err) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

module.exports = router;
