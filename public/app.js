/* ============================================
   VELO RENT — Frontend Application Logic
   ============================================ */

const API = '';  // Same origin

// ─── State ───────────────────────────────────────────────────────────────────
let currentUser  = null;
let authToken    = null;
let allBikes     = [];
let currentBikeFilter = 'all';
let selectedBike = null;

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  restoreSession();
  loadBikes();
  updateStatCount();
});

// ─── Session ──────────────────────────────────────────────────────────────────
function restoreSession() {
  const token = localStorage.getItem('vrToken');
  const user  = localStorage.getItem('vrUser');
  if (token && user) {
    authToken   = token;
    currentUser = JSON.parse(user);
    onLoginSuccess(currentUser, token, false);
  }
}

function saveSession(user, token) {
  localStorage.setItem('vrToken', token);
  localStorage.setItem('vrUser', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('vrToken');
  localStorage.removeItem('vrUser');
  authToken   = null;
  currentUser = null;
}

// ─── Auth UI ──────────────────────────────────────────────────────────────────
function onLoginSuccess(user, token, redirect = true) {
  currentUser = user;
  authToken   = token;

  document.getElementById('authButtons').classList.add('hidden');
  document.getElementById('userMenu').classList.remove('hidden');
  document.getElementById('usernameDisplay').textContent = user.username;
  document.getElementById('myBookingsLink').classList.remove('hidden');

  if (user.role === 'admin') {
    document.getElementById('adminLink').classList.remove('hidden');
  }

  if (redirect) {
    closeModal();
    showSection('bikes');
  }
}

function logout() {
  clearSession();
  document.getElementById('authButtons').classList.remove('hidden');
  document.getElementById('userMenu').classList.add('hidden');
  document.getElementById('myBookingsLink').classList.add('hidden');
  document.getElementById('adminLink').classList.add('hidden');
  showSection('home');
}

// ─── Modal Controls ───────────────────────────────────────────────────────────
function openModal(type) {
  document.getElementById('authModal').classList.add('open');
  switchModal(type);
}

function closeModal() {
  document.getElementById('authModal').classList.remove('open');
  clearFormMessages();
}

function closeModalOnOverlay(e) {
  if (e.target === document.getElementById('authModal')) closeModal();
}

function switchModal(type) {
  document.getElementById('loginForm').classList.toggle('hidden',    type !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', type !== 'register');
  clearFormMessages();
}

function clearFormMessages() {
  ['loginMsg','registerMsg','addBikeMsg'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = ''; el.className = 'form-message'; }
  });
}

function setMsg(id, text, type = 'error') {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className   = `form-message ${type}`;
}

// ─── Register ─────────────────────────────────────────────────────────────────
async function register(e) {
  e.preventDefault();
  const btn      = document.getElementById('registerBtn');
  const username = document.getElementById('regUsername').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;

  btn.disabled   = true;
  btn.textContent = 'Creating account...';

  try {
    const res  = await fetch(`${API}/api/auth/register`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, email, password })
    });
    const data = await res.json();

    if (!res.ok) {
      setMsg('registerMsg', data.error || 'Registration failed.');
      return;
    }

    saveSession(data.user, data.token);
    onLoginSuccess(data.user, data.token);
  } catch {
    setMsg('registerMsg', 'Network error. Please try again.');
  } finally {
    btn.disabled   = false;
    btn.textContent = 'Create Account';
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────
async function login(e) {
  e.preventDefault();
  const btn      = document.getElementById('loginBtn');
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  btn.disabled   = true;
  btn.textContent = 'Signing in...';

  try {
    const res  = await fetch(`${API}/api/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (!res.ok) {
      setMsg('loginMsg', data.error || 'Login failed.');
      return;
    }

    saveSession(data.user, data.token);
    onLoginSuccess(data.user, data.token);
  } catch {
    setMsg('loginMsg', 'Network error. Please try again.');
  } finally {
    btn.disabled   = false;
    btn.textContent = 'Sign In';
  }
}

// ─── Section Navigation ───────────────────────────────────────────────────────
function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Load data on demand
  if (id === 'bikes')       loadBikes();
  if (id === 'my-bookings') loadMyBookings();
  if (id === 'admin')       { loadAllBookings(); renderAdminBikes(); }

  // Close mobile menu
  document.getElementById('navLinks').classList.remove('open');
}

function toggleMobileMenu() {
  document.getElementById('navLinks').classList.toggle('open');
}

// ─── Load & Render Bikes ──────────────────────────────────────────────────────
async function loadBikes() {
  try {
    const res  = await fetch(`${API}/api/bikes`);
    allBikes   = await res.json();
    renderBikes(allBikes);
    updateStatCount();
  } catch {
    document.getElementById('bikesGrid').innerHTML =
      '<div class="empty-state"><div class="empty-icon">⚠️</div><p>Failed to load bikes.</p></div>';
  }
}

function updateStatCount() {
  const available = allBikes.filter(b => b.is_available).length;
  const el = document.getElementById('statBikes');
  if (el) el.textContent = available || allBikes.length || 4;
}

function filterBikes(type, btn) {
  currentBikeFilter = type;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  const filtered = type === 'all'       ? allBikes
                 : type === 'available' ? allBikes.filter(b =>  b.is_available)
                 :                        allBikes.filter(b => !b.is_available);
  renderBikes(filtered);
}

function renderBikes(bikes) {
  const grid = document.getElementById('bikesGrid');
  if (!bikes || bikes.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🚲</div>
        <p>No bikes found in this category.</p>
      </div>`;
    return;
  }

  grid.innerHTML = bikes.map(bike => `
    <div class="bike-card ${bike.is_available ? '' : 'unavailable'}">
      <div class="bike-img-wrap">
        <img
          src="${escHtml(bike.image_url || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80')}"
          alt="${escHtml(bike.brand + ' ' + bike.model)}"
          onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80'"
          loading="lazy"
        />
        <span class="pill ${bike.is_available ? 'pill-green' : 'pill-red'}">
          ${bike.is_available ? 'Available' : 'Booked'}
        </span>
      </div>
      <div class="bike-info">
        <div class="bike-brand">${escHtml(bike.brand)}</div>
        <div class="bike-model">${escHtml(bike.model)}</div>
        <div class="bike-desc">${escHtml(bike.description || 'Quality bike ready for your next adventure.')}</div>
        <div class="bike-footer">
          <div class="bike-price">$${Number(bike.price_per_hour).toFixed(2)} <span>/ hour</span></div>
          ${bike.is_available
            ? `<button class="btn btn-primary btn-sm" onclick="openBookingModal(${bike.id})">Book Now</button>`
            : `<button class="btn btn-ghost btn-sm" disabled>Unavailable</button>`
          }
        </div>
      </div>
    </div>
  `).join('');
}

// ─── Booking Modal ────────────────────────────────────────────────────────────
function openBookingModal(bikeId) {
  if (!currentUser) {
    openModal('login');
    return;
  }

  selectedBike = allBikes.find(b => b.id === bikeId);
  if (!selectedBike) return;

  const now   = new Date();
  const start = new Date(now.getTime() + 60 * 60 * 1000);   // +1 hour
  const end   = new Date(now.getTime() + 3  * 60 * 60 * 1000); // +3 hours

  const fmt = d => {
    // Format: YYYY-MM-DDTHH:MM (for datetime-local input)
    return d.toISOString().slice(0, 16);
  };

  document.getElementById('bookingContent').innerHTML = `
    <div class="booking-modal-header">
      <img
        src="${escHtml(selectedBike.image_url || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80')}"
        alt="${escHtml(selectedBike.model)}"
        onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80'"
      />
      <div class="booking-modal-meta">
        <div class="bike-brand">${escHtml(selectedBike.brand)}</div>
        <h3>${escHtml(selectedBike.model)}</h3>
        <p style="font-size:0.85rem; margin-top:4px;">${escHtml(selectedBike.description || '')}</p>
      </div>
    </div>

    <form class="form" onsubmit="confirmBooking(event)">
      <div class="form-row">
        <div class="form-group">
          <label>Start Date & Time</label>
          <input type="datetime-local" id="bookStart" value="${fmt(start)}"
            min="${fmt(now)}" onchange="updatePricePreview()" required />
        </div>
        <div class="form-group">
          <label>End Date & Time</label>
          <input type="datetime-local" id="bookEnd" value="${fmt(end)}"
            min="${fmt(start)}" onchange="updatePricePreview()" required />
        </div>
      </div>

      <div class="price-preview">
        <div>
          <div class="price-preview-label">Estimated Total</div>
          <div class="price-preview-hours" id="priceHours">2 hours</div>
        </div>
        <div class="price-preview-amount" id="priceAmount">
          $${(2 * selectedBike.price_per_hour).toFixed(2)}
        </div>
      </div>

      <button type="submit" class="btn btn-primary w-full" id="confirmBtn">
        Confirm Booking
      </button>
      <div id="bookingMsg" class="form-message"></div>
    </form>
  `;

  document.getElementById('bookingModal').classList.add('open');
  updatePricePreview();
}

function updatePricePreview() {
  const startEl = document.getElementById('bookStart');
  const endEl   = document.getElementById('bookEnd');
  if (!startEl || !endEl || !selectedBike) return;

  const start = new Date(startEl.value);
  const end   = new Date(endEl.value);

  if (isNaN(start) || isNaN(end) || end <= start) {
    document.getElementById('priceAmount').textContent = '--';
    document.getElementById('priceHours').textContent  = 'Invalid range';
    return;
  }

  const hours = (end - start) / (1000 * 60 * 60);
  const total = hours * selectedBike.price_per_hour;

  document.getElementById('priceHours').textContent  =
    hours < 1 ? `${Math.round(hours * 60)} mins`
              : `${hours % 1 === 0 ? hours : hours.toFixed(1)} hour${hours !== 1 ? 's' : ''}`;

  document.getElementById('priceAmount').textContent = `$${total.toFixed(2)}`;
}

async function confirmBooking(e) {
  e.preventDefault();
  const btn   = document.getElementById('confirmBtn');
  const start = document.getElementById('bookStart').value;
  const end   = document.getElementById('bookEnd').value;

  if (!start || !end) {
    setMsg('bookingMsg', 'Please select start and end times.');
    return;
  }
  if (new Date(end) <= new Date(start)) {
    setMsg('bookingMsg', 'End time must be after start time.');
    return;
  }

  btn.disabled   = true;
  btn.textContent = 'Confirming...';

  try {
    const res  = await fetch(`${API}/api/bookings`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        bike_id:    selectedBike.id,
        start_time: new Date(start).toISOString(),
        end_time:   new Date(end).toISOString()
      })
    });
    const data = await res.json();

    if (!res.ok) {
      setMsg('bookingMsg', data.error || 'Booking failed.');
      return;
    }

    closeBookingModal();
    showSuccessOverlay(data.booking);
    loadBikes(); // refresh availability

  } catch {
    setMsg('bookingMsg', 'Network error. Please try again.');
  } finally {
    btn.disabled   = false;
    btn.textContent = 'Confirm Booking';
  }
}

function closeBookingModal() {
  document.getElementById('bookingModal').classList.remove('open');
  selectedBike = null;
}

function closeBookingModalOnOverlay(e) {
  if (e.target === document.getElementById('bookingModal')) closeBookingModal();
}

// ─── Success Overlay ──────────────────────────────────────────────────────────
function showSuccessOverlay(booking) {
  const startFmt = new Date(booking.start_time).toLocaleString();
  const endFmt   = new Date(booking.end_time).toLocaleString();

  document.getElementById('successMsg').textContent =
    `Your ${booking.brand} ${booking.model} is reserved and waiting for you.`;

  document.getElementById('successDetails').innerHTML = `
    <div class="detail-row"><span>Booking ID</span><span>#${booking.id}</span></div>
    <div class="detail-row"><span>Bike</span><span>${escHtml(booking.brand + ' ' + booking.model)}</span></div>
    <div class="detail-row"><span>Start</span><span>${startFmt}</span></div>
    <div class="detail-row"><span>End</span><span>${endFmt}</span></div>
    <div class="detail-row"><span>Total Price</span><span style="color:var(--green);font-weight:700;">$${Number(booking.total_price).toFixed(2)}</span></div>
  `;

  document.getElementById('successOverlay').classList.remove('hidden');
}

function closeSuccess() {
  document.getElementById('successOverlay').classList.add('hidden');
  showSection('my-bookings');
}

// ─── My Bookings ──────────────────────────────────────────────────────────────
async function loadMyBookings() {
  if (!currentUser) {
    document.getElementById('myBookingsList').innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔑</div>
        <p>Please <a href="#" onclick="openModal('login')">log in</a> to view your bookings.</p>
      </div>`;
    return;
  }

  document.getElementById('myBookingsList').innerHTML =
    '<div class="loading-state"><div class="spinner"></div><p>Loading...</p></div>';

  try {
    const res      = await fetch(`${API}/api/bookings/my`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const bookings = await res.json();
    renderMyBookings(bookings);
  } catch {
    document.getElementById('myBookingsList').innerHTML =
      '<div class="empty-state"><div class="empty-icon">⚠️</div><p>Failed to load bookings.</p></div>';
  }
}

function renderMyBookings(bookings) {
  const list = document.getElementById('myBookingsList');
  if (!bookings || bookings.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🚲</div>
        <p>No bookings yet. <a href="#" onclick="showSection('bikes')">Browse bikes</a> to get started.</p>
      </div>`;
    return;
  }

  list.innerHTML = bookings.map(b => {
    const start  = new Date(b.start_time).toLocaleString();
    const end    = new Date(b.end_time).toLocaleString();
    const status = statusPill(b.status);

    return `
      <div class="booking-item">
        <img class="booking-img"
          src="${escHtml(b.image_url || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&q=60')}"
          alt="${escHtml(b.model)}"
          onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&q=60'"
        />
        <div class="booking-details">
          <h4>${escHtml(b.brand + ' ' + b.model)}</h4>
          <p>📅 ${start} → ${end}</p>
          <p style="margin-top:6px;">${status}</p>
        </div>
        <div class="booking-meta">
          <div class="booking-price">$${Number(b.total_price).toFixed(2)}</div>
          <div class="booking-actions">
            ${b.status === 'confirmed'
              ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking(${b.id})">Cancel</button>`
              : ''}
          </div>
        </div>
      </div>`;
  }).join('');
}

async function cancelBooking(id) {
  if (!confirm('Are you sure you want to cancel this booking?')) return;

  try {
    const res  = await fetch(`${API}/api/bookings/${id}/cancel`, {
      method:  'PATCH',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || 'Failed to cancel booking.');
      return;
    }

    loadMyBookings();
    loadBikes();
  } catch {
    alert('Network error. Please try again.');
  }
}

// ─── Admin Functions ──────────────────────────────────────────────────────────
async function addBike(e) {
  e.preventDefault();
  const btn = e.submitter || document.querySelector('#addBikeForm button[type="submit"]');
  btn.disabled   = true;
  btn.textContent = 'Adding...';

  const body = {
    brand:         document.getElementById('bikeBrand').value.trim(),
    model:         document.getElementById('bikeModel').value.trim(),
    price_per_hour: parseFloat(document.getElementById('bikePrice').value),
    image_url:     document.getElementById('bikeImage').value.trim() || null,
    description:   document.getElementById('bikeDesc').value.trim()  || null
  };

  try {
    const res  = await fetch(`${API}/api/bikes`, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(body)
    });
    const data = await res.json();

    if (!res.ok) {
      setMsg('addBikeMsg', data.error || 'Failed to add bike.');
      return;
    }

    setMsg('addBikeMsg', '✓ Bike added to the fleet!', 'success');
    document.getElementById('addBikeForm').reset();
    loadBikes();
    renderAdminBikes();
  } catch {
    setMsg('addBikeMsg', 'Network error.');
  } finally {
    btn.disabled   = false;
    btn.textContent = 'Add Bike to Fleet';
  }
}

async function loadAllBookings() {
  const list = document.getElementById('allBookingsList');
  list.innerHTML = '<div class="loading-state"><div class="spinner"></div></div>';

  try {
    const res      = await fetch(`${API}/api/bookings/all`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const bookings = await res.json();

    if (!res.ok || !Array.isArray(bookings) || bookings.length === 0) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No bookings yet.</p></div>';
      return;
    }

    list.innerHTML = bookings.map(b => `
      <div class="booking-item compact">
        <div class="booking-details">
          <h4>${escHtml(b.brand + ' ' + b.model)}</h4>
          <p>${escHtml(b.username)} · ${new Date(b.start_time).toLocaleDateString()} – ${new Date(b.end_time).toLocaleDateString()}</p>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
          <span>$${Number(b.total_price).toFixed(2)}</span>
          ${statusPill(b.status)}
        </div>
      </div>
    `).join('');
  } catch {
    list.innerHTML = '<div class="empty-state"><p>Failed to load bookings.</p></div>';
  }
}

function renderAdminBikes() {
  const grid = document.getElementById('adminBikesList');
  if (!allBikes.length) {
    grid.innerHTML = '<div class="loading-state"><div class="spinner"></div></div>';
    loadBikes().then(() => renderAdminBikes());
    return;
  }

  grid.innerHTML = allBikes.map(bike => `
    <div class="bike-card">
      <div class="bike-img-wrap">
        <img
          src="${escHtml(bike.image_url || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=60')}"
          alt="${escHtml(bike.model)}"
          onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=60'"
          loading="lazy"
        />
        <span class="pill ${bike.is_available ? 'pill-green' : 'pill-red'}">
          ${bike.is_available ? 'Available' : 'Booked'}
        </span>
      </div>
      <div class="bike-info">
        <div class="bike-brand">${escHtml(bike.brand)}</div>
        <div class="bike-model">${escHtml(bike.model)}</div>
        <div class="bike-footer" style="margin-top:12px;">
          <div class="bike-price">$${Number(bike.price_per_hour).toFixed(2)} <span>/ hr</span></div>
          <div style="display:flex;gap:6px;">
            <button
              class="btn btn-sm ${bike.is_available ? 'btn-danger' : 'btn-primary'}"
              onclick="toggleAvailability(${bike.id}, ${bike.is_available ? 0 : 1})"
            >
              ${bike.is_available ? 'Maintenance' : 'Set Available'}
            </button>
            <button class="btn btn-ghost btn-sm" onclick="deleteBike(${bike.id})">🗑</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

async function toggleAvailability(bikeId, newVal) {
  try {
    const res = await fetch(`${API}/api/bikes/${bikeId}/availability`, {
      method:  'PATCH',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ is_available: newVal })
    });
    if (res.ok) { loadBikes().then(renderAdminBikes); }
    else {
      const d = await res.json();
      alert(d.error || 'Failed to update availability.');
    }
  } catch { alert('Network error.'); }
}

async function deleteBike(bikeId) {
  if (!confirm('Delete this bike from the fleet? This cannot be undone.')) return;
  try {
    const res = await fetch(`${API}/api/bikes/${bikeId}`, {
      method:  'DELETE',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    if (res.ok) { loadBikes().then(renderAdminBikes); }
    else {
      const d = await res.json();
      alert(d.error || 'Failed to delete bike.');
    }
  } catch { alert('Network error.'); }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function escHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}

function statusPill(status) {
  const map = {
    confirmed:  'pill-blue',
    cancelled:  'pill-red',
    completed:  'pill-green'
  };
  return `<span class="pill ${map[status] || 'pill-amber'}">${status}</span>`;
}
