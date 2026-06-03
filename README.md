# 🚲 VeloRent — Bike Rental Portal

A sleek, zero-setup bike rental web application built with Node.js, Express, and SQLite.

## Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: SQLite3 via `better-sqlite3` (file-based, no server needed)
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **Auth**: JWT + bcrypt

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run the server
node server.js

# 3. Open in browser
# http://localhost:3000
```

That's it. The database file (`data/bikes.db`) is created automatically on first run with 4 demo bikes.

## Default Accounts

| Role  | Email                    | Password  |
|-------|--------------------------|-----------|
| Admin | admin@bikerental.com     | admin123  |

Register any new account for customer access.

## Features

### Customer
- Browse all bikes with live availability status
- Book a bike by selecting start/end date & time
- Instant total price calculation
- View and cancel personal bookings

### Admin
- Add new bikes to the fleet
- Toggle bike availability (maintenance mode)
- Delete bikes
- View all bookings across all users

## API Endpoints

| Method | Endpoint                    | Auth     | Description              |
|--------|-----------------------------|----------|--------------------------|
| POST   | /api/auth/register          | Public   | Register new user        |
| POST   | /api/auth/login             | Public   | Login, returns JWT       |
| GET    | /api/bikes                  | Public   | List all bikes           |
| POST   | /api/bikes                  | Admin    | Add a bike               |
| PATCH  | /api/bikes/:id/availability | Admin    | Toggle availability      |
| DELETE | /api/bikes/:id              | Admin    | Delete a bike            |
| POST   | /api/bookings               | User     | Create booking           |
| GET    | /api/bookings/my            | User     | My booking history       |
| GET    | /api/bookings/all           | Admin    | All bookings             |
| PATCH  | /api/bookings/:id/cancel    | User     | Cancel a booking         |

## Project Structure

```
bike-rental-portal/
├── server.js               # Entry point
├── package.json
├── data/
│   └── bikes.db            # Auto-created SQLite database
├── src/
│   ├── database/
│   │   └── db.js           # DB init, schema, seed data
│   ├── middleware/
│   │   └── auth.js         # JWT authentication middleware
│   └── routes/
│       ├── auth.js         # Register / Login
│       ├── bikes.js        # Bike CRUD
│       └── bookings.js     # Booking logic
└── public/
    ├── index.html          # Single-page app shell
    ├── style.css           # Grey minimalist theme
    └── app.js              # Frontend JS logic
```
