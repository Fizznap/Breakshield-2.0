// ── js/auth.js — BreakShield Auth Utilities ──

/**
 * Get the currently logged-in user object
 * @returns {Object|null}
 */
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('bs_current_user'));
  } catch(e) {
    return null;
  }
}

/**
 * Get the user type ('driver' or 'mechanic')
 * @returns {string|null}
 */
function getUserType() {
  return localStorage.getItem('bs_user_type');
}

/**
 * Log out the current user and redirect to auth
 */
function logout() {
  localStorage.removeItem('bs_current_user');
  localStorage.removeItem('bs_user_type');
  // Detect depth
  const path = window.location.pathname;
  const inSubfolder = path.includes('/user/') || path.includes('/mechanic/');
  window.location.href = inSubfolder ? '../auth.html' : 'auth.html';
}

/**
 * Guard: redirect to auth if not logged in or wrong type
 * @param {string|null} expectedType - 'driver' | 'mechanic' | null (any)
 */
function requireAuth(expectedType) {
  const user = getCurrentUser();
  const path = window.location.pathname;
  const inSubfolder = path.includes('/user/') || path.includes('/mechanic/');
  const authPath = inSubfolder ? '../auth.html' : 'auth.html';

  if (!user) {
    window.location.replace(authPath);
    return;
  }
  if (expectedType && getUserType() !== expectedType) {
    window.location.replace(authPath);
  }
}

/**
 * Get all mechanics stored in localStorage
 * @returns {Array}
 */
function getAllMechanics() {
  const mechanics = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('bs_mechanics_')) {
      try {
        const m = JSON.parse(localStorage.getItem(key));
        if (m) mechanics.push(m);
      } catch(e) {}
    }
  }
  return mechanics;
}

/**
 * Haversine distance between two lat/lng points
 * @returns {number} distance in km
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(1));
}

/**
 * Get city center coordinates
 * @param {string} city
 * @returns {{lat: number, lng: number}}
 */
function getCityCenter(city) {
  const centers = {
    'mumbai':  { lat: 19.0760, lng: 72.8777 },
    'pune':    { lat: 18.5204, lng: 73.8567 },
    'nagpur':  { lat: 21.1458, lng: 79.0882 },
    'nashik':  { lat: 20.0059, lng: 73.7898 },
    'Mumbai':  { lat: 19.0760, lng: 72.8777 },
    'Pune':    { lat: 18.5204, lng: 73.8567 },
    'Nagpur':  { lat: 21.1458, lng: 79.0882 },
    'Nashik':  { lat: 20.0059, lng: 73.7898 },
  };
  return centers[city] || { lat: 19.0760, lng: 72.8777 };
}

/**
 * Show a toast notification
 */
function showToast(msg, type='info') {
  let t = document.getElementById('bs-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'bs-toast';
    t.style.cssText = `
      position:fixed;bottom:90px;left:50%;transform:translateX(-50%) translateY(20px);
      padding:12px 20px;border-radius:10px;font-size:13px;font-weight:600;
      font-family:'Outfit',sans-serif;z-index:9999;opacity:0;
      transition:all 0.3s ease;pointer-events:none;max-width:90vw;text-align:center;
      box-shadow:0 4px 24px rgba(0,0,0,0.5);
    `;
    document.body.appendChild(t);
  }
  const colors = {
    info:    { bg:'#131720', color:'#dde3f0', border:'#1e2535' },
    success: { bg:'rgba(16,185,129,0.15)', color:'#10b981', border:'rgba(16,185,129,0.3)' },
    error:   { bg:'rgba(239,68,68,0.15)', color:'#ef4444', border:'rgba(239,68,68,0.3)' },
    warning: { bg:'rgba(245,158,11,0.15)', color:'#f59e0b', border:'rgba(245,158,11,0.3)' },
  };
  const c = colors[type] || colors.info;
  t.style.background = c.bg;
  t.style.color = c.color;
  t.style.border = `1px solid ${c.border}`;
  t.textContent = msg;
  t.style.opacity = '1';
  t.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'translateX(-50%) translateY(20px)';
  }, 3000);
}

/**
 * Check if mechanic is currently open
 * @param {Object} mechanic
 * @returns {boolean}
 */
function isMechanicOpen(mechanic) {
  if (mechanic.isOpen === false) return false;
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const nowMins = h * 60 + m;
  const [oh, om] = (mechanic.openTime || '08:00').split(':').map(Number);
  const [ch, cm] = (mechanic.closeTime || '20:00').split(':').map(Number);
  const openMins = oh * 60 + om;
  const closeMins = ch * 60 + cm;
  return nowMins >= openMins && nowMins < closeMins;
}

// ── KAMAN & CHINCHOTI SEED DATA ──
const BS_SEED_VERSION = 'v3'; // bump to force re-seed
(function seedKamanVasaiMechanics() {
  // Clear old seed data
  const oldIds = ['M-KAMAN-1','M-KAMAN-2','M-KAMAN-3','M-KAMAN-4','M-KAMAN-5'];
  oldIds.forEach(id => localStorage.removeItem('bs_mechanics_' + id));

  // Re-seed if version changed
  if (localStorage.getItem('bs_seed_version') === BS_SEED_VERSION) return;

  // Clear previous seed entries before re-seeding
  const prevIds = ['M-NEEL-1','M-NN-1','M-LAXMI-1','M-OMSAI-1','M-IAW-1'];
  prevIds.forEach(id => localStorage.removeItem('bs_mechanics_' + id));

  const kamanMechanics = [
    {
      id: "M-NEEL-1",
      type: "mechanic",
      name: "Neel Auto Garage",
      owner: "Neel",
      phone: "08530488277",
      address: "Shop No.19, Chinchoti Anjur Phata Rd, Kaman Bhiwandi Road, Near Bhawani Hotel, Bhiwandi Kaman, Bhiwandi East, Vasai-Virar, Maharashtra 421302",
      city: "Mumbai",
      district: "Palghar",
      lat: 19.35344975608939,
      lng: 72.90918943666803,
      garageType: "Auto Repair Shop",
      services: ["Engine & Oil", "Brake & Clutch", "Electrical", "Tyre & Puncture", "AC Repair"],
      vehicles: ["Car", "SUV", "Motorcycle"],
      charges: [{ service: "General Service", min: 500, max: 3000 }],
      openTime: "08:00",
      closeTime: "21:00",
      workingDays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
      yearsExp: 10,
      staffCount: 3,
      isOpen: true,
      defaultRating: 100,
      description: "Trusted auto repair shop on Chinchoti Anjur Phata Rd near Bhawani Hotel. 5-star rated on Google Maps.",
      registeredAt: new Date().toISOString()
    },
    {
      id: "M-LAXMI-1",
      type: "mechanic",
      name: "Laxmi Car Garage",
      owner: "Laxmi",
      phone: "",
      address: "Naigaon–Kaman Road, Vasai-Virar",
      city: "Mumbai",
      district: "Palghar",
      lat: 19.406368023626484,
      lng: 72.84981310999379,
      garageType: "General Repair",
      services: ["Engine & Oil", "Brake & Clutch", "Tyre & Puncture"],
      vehicles: ["Car", "SUV"],
      charges: [{ service: "Oil Service", min: 500, max: 2000 }],
      openTime: "08:00",
      closeTime: "20:00",
      workingDays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
      yearsExp: 6,
      staffCount: 3,
      isOpen: true,
      defaultRating: 72,
      description: "Car repair and oil service on Naigaon-Kaman road. Rated 3.6 on Google Maps.",
      registeredAt: new Date().toISOString()
    },
    {
      id: "M-OMSAI-1",
      type: "mechanic",
      name: "Om Sai Motors",
      owner: "Om Sai",
      phone: "",
      address: "Vasai East, Vasai-Virar",
      city: "Mumbai",
      district: "Palghar",
      lat: 19.4413098259802,
      lng: 72.8793422235571,
      garageType: "Multi-Brand Service Center",
      services: ["Engine & Oil", "Brake & Clutch", "Towing", "Electrical"],
      vehicles: ["Car", "SUV"],
      charges: [{ service: "Car Repair", min: 500, max: 3000 }],
      openTime: "08:00",
      closeTime: "21:00",
      workingDays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
      yearsExp: 8,
      staffCount: 4,
      isOpen: true,
      defaultRating: 94,
      description: "Car repair and pickup service. Rated 4.7 on Google Maps.",
      registeredAt: new Date().toISOString()
    },
    {
      id: "M-IAW-1",
      type: "mechanic",
      name: "Indian Auto Works Mechanic And Garage",
      owner: "Indian Auto Works",
      phone: "",
      address: "Vasai East, Vasai-Virar",
      city: "Mumbai",
      district: "Palghar",
      lat: 19.368478158138288,
      lng: 72.89517092596826,
      garageType: "General Repair",
      services: ["Engine & Oil", "Brake & Clutch", "Electrical", "Tyre & Puncture", "AC Repair"],
      vehicles: ["Car", "SUV", "Motorcycle"],
      charges: [{ service: "Automobile Repair", min: 500, max: 3000 }],
      openTime: "08:00",
      closeTime: "21:00",
      workingDays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
      yearsExp: 10,
      staffCount: 4,
      isOpen: true,
      defaultRating: 100,
      description: "Car repair and maintenance service. 5-star rated on Google Maps.",
      registeredAt: new Date().toISOString()
    }
  ];

  kamanMechanics.forEach(m => {
    localStorage.setItem('bs_mechanics_' + m.id, JSON.stringify(m));
  });
  localStorage.setItem('bs_seed_version', BS_SEED_VERSION);
})();

