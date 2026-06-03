const express = require('express');
const path = require('path');
const { initializeDatabase } = require('./src/database/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize SQLite database (creates file + tables + seeds on first run)
console.log('🔧 Initializing database...');
initializeDatabase();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/bikes', require('./src/routes/bikes'));
app.use('/api/bookings', require('./src/routes/bookings'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Catch-all: serve the frontend SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`\n🚲 Bike Rental Portal running at http://localhost:${PORT}`);
  console.log(`📁 Database stored at: ./data/bikes.db`);
  console.log(`🔑 Admin login: admin@bikerental.com / admin123\n`);
});
