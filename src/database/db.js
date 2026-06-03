const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'bikes.db');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bikes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      price_per_hour REAL NOT NULL,
      image_url TEXT,
      is_available BOOLEAN DEFAULT 1,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      bike_id INTEGER NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      total_price REAL NOT NULL,
      status TEXT DEFAULT 'confirmed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (bike_id) REFERENCES bikes(id)
    );
  `);

  seedBikes();
  seedAdmin();
}

function seedBikes() {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM bikes').get();
  if (count.cnt > 0) return;

  const insert = db.prepare(`
    INSERT INTO bikes (brand, model, price_per_hour, image_url, description)
    VALUES (?, ?, ?, ?, ?)
  `);

  const bikes = [
    [
      'Trek',
      'FX 3 Disc',
      8.50,
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
      'Lightweight hybrid bike, perfect for city commuting and fitness rides.'
    ],
    [
      'Specialized',
      'Rockhopper Elite',
      12.00,
      'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?w=600&q=80',
      'Versatile mountain bike built for trail adventures and off-road exploration.'
    ],
    [
      'Giant',
      'Escape 3',
      7.00,
      'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600&q=80',
      'Entry-level fitness bike ideal for casual rides and short commutes.'
    ],
    [
      'Cannondale',
      'Synapse Carbon',
      18.00,
      'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=600&q=80',
      'Performance road bike with carbon frame for speed enthusiasts.'
    ]
  ];

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insert.run(...row);
  });

  insertMany(bikes);
  console.log('✅ Seeded 4 demo bikes into database.');
}

function seedAdmin() {
  const bcrypt = require('bcrypt');
  const existing = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (existing) return;

  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare(`
    INSERT INTO users (username, email, password_hash, role)
    VALUES (?, ?, ?, ?)
  `).run('admin', 'admin@bikerental.com', hash, 'admin');

  console.log('✅ Seeded admin user (username: admin, password: admin123).');
}

module.exports = { db, initializeDatabase };
