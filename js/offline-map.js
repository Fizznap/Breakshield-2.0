// ── offline-map.js — BreakShield Offline Map Downloader ──
// Caches tiles by programmatically panning the Leaflet map
// across the bounding box. Each map move triggers normal
// tile loading with valid headers, which the Service Worker
// caches automatically. No direct fetch() to tile servers.

/**
 * Wait for visible tiles to finish loading, with min/max bounds.
 * Uses the TileLayer's 'load' event for accuracy.
 */
function _waitForTileLoad(mapInstance, minDelay, maxDelay) {
  return new Promise(resolve => {
    let tileLayer = null;
    mapInstance.eachLayer(function (layer) {
      if (layer instanceof L.TileLayer) tileLayer = layer;
    });

    const start = Date.now();
    const maxTimer = setTimeout(resolve, maxDelay);

    if (!tileLayer) {
      setTimeout(resolve, minDelay);
      return;
    }

    tileLayer.once('load', function () {
      clearTimeout(maxTimer);
      var elapsed = Date.now() - start;
      var wait = Math.max(0, minDelay - elapsed);
      setTimeout(resolve, wait);
    });
  });
}

/**
 * Download the Chinchoti–Kaman area offline map by panning
 * the Leaflet map across a grid of positions at each zoom level.
 *
 * @param {HTMLButtonElement} buttonElement - the download button
 * @param {HTMLElement} progressElement - element to show progress text
 */
async function downloadChinchotiMap(buttonElement, progressElement) {
  var BOUNDS = {
    minLat: 19.105,
    maxLat: 19.465,
    minLng: 72.768,
    maxLng: 73.128
  };
  var ZOOM_LEVELS = [12, 13, 14, 15, 16];
  var MIN_DELAY = 300;  // ms — minimum wait per position
  var MAX_DELAY = 2000; // ms — maximum wait per position

  // Access the global Leaflet map instance from map.html
  if (typeof map === 'undefined' || !map) {
    progressElement.textContent = '❌ Map not ready — wait for it to load';
    progressElement.style.display = 'block';
    return;
  }

  // Save current view to restore later
  var savedCenter = map.getCenter();
  var savedZoom = map.getZoom();

  // Disable button
  buttonElement.disabled = true;
  buttonElement.textContent = '⏳ Caching tiles…';
  buttonElement.style.opacity = '0.7';
  buttonElement.style.cursor = 'not-allowed';
  progressElement.style.display = 'block';
  progressElement.textContent = 'Calculating coverage grid…';

  // ── Build grid of (lat, lng, zoom) positions ──
  var allPositions = [];
  var bboxCenterLat = (BOUNDS.minLat + BOUNDS.maxLat) / 2;
  var bboxCenterLng = (BOUNDS.minLng + BOUNDS.maxLng) / 2;

  for (var zi = 0; zi < ZOOM_LEVELS.length; zi++) {
    var z = ZOOM_LEVELS[zi];

    // Set view to bbox center at this zoom to measure viewport span
    map.setView([bboxCenterLat, bboxCenterLng], z, { animate: false });
    await new Promise(function (r) { setTimeout(r, 80); });

    var vb = map.getBounds();
    var viewLatSpan = vb.getNorth() - vb.getSouth();
    var viewLngSpan = vb.getEast() - vb.getWest();

    // Step at 65% of viewport span (35% overlap for full coverage)
    var stepLat = viewLatSpan * 0.65;
    var stepLng = viewLngSpan * 0.65;

    // Prevent infinite loop on tiny viewports
    if (stepLat < 0.0001) stepLat = 0.0001;
    if (stepLng < 0.0001) stepLng = 0.0001;

    // Generate lat/lng grid points
    var lats = [];
    for (var lat = BOUNDS.minLat; lat < BOUNDS.maxLat; lat += stepLat) {
      lats.push(lat);
    }
    lats.push(BOUNDS.maxLat); // ensure top edge is covered

    var lngs = [];
    for (var lng = BOUNDS.minLng; lng < BOUNDS.maxLng; lng += stepLng) {
      lngs.push(lng);
    }
    lngs.push(BOUNDS.maxLng); // ensure right edge is covered

    for (var li = 0; li < lats.length; li++) {
      for (var gi = 0; gi < lngs.length; gi++) {
        allPositions.push({ lat: lats[li], lng: lngs[gi], zoom: z });
      }
    }
  }

  var total = allPositions.length;

  try {
    // Disable map interaction during caching
    map.dragging.disable();
    if (map.touchZoom) map.touchZoom.disable();
    if (map.doubleClickZoom) map.doubleClickZoom.disable();
    if (map.scrollWheelZoom) map.scrollWheelZoom.disable();
    if (map.boxZoom) map.boxZoom.disable();
    if (map.keyboard) map.keyboard.disable();

    for (var i = 0; i < total; i++) {
      var pos = allPositions[i];
      map.setView([pos.lat, pos.lng], pos.zoom, { animate: false });

      var pct = Math.round(((i + 1) / total) * 100);
      progressElement.textContent =
        'Caching: ' + pct + '% (' + (i + 1) + '/' + total + ' · Zoom ' + pos.zoom + ')';

      // Wait for tiles to load (min 300ms, max 2000ms)
      await _waitForTileLoad(map, MIN_DELAY, MAX_DELAY);
    }

    // ── Success ──
    localStorage.setItem('bs_offline_map_chinchoti_kaman', 'true');

    buttonElement.textContent = '✅ Map Available Offline';
    buttonElement.style.opacity = '1';
    buttonElement.classList.add('downloaded');
    progressElement.textContent = 'Done! ' + total + ' map views cached for offline use';

    setTimeout(function () {
      progressElement.style.opacity = '0.5';
    }, 5000);

  } catch (err) {
    console.error('Offline map download error:', err);
    buttonElement.disabled = false;
    buttonElement.textContent = '📥 Download Chinchoti–Kaman Offline Map';
    buttonElement.style.opacity = '1';
    buttonElement.style.cursor = 'pointer';
    progressElement.textContent = '❌ Download failed — try again';
    progressElement.style.color = '#ef4444';

  } finally {
    // Re-enable map interaction
    map.dragging.enable();
    if (map.touchZoom) map.touchZoom.enable();
    if (map.doubleClickZoom) map.doubleClickZoom.enable();
    if (map.scrollWheelZoom) map.scrollWheelZoom.enable();
    if (map.boxZoom) map.boxZoom.enable();
    if (map.keyboard) map.keyboard.enable();

    // Restore original view
    map.setView(savedCenter, savedZoom, { animate: true, duration: 0.8 });
  }
}

/**
 * Auto-detect if map was already downloaded and update UI accordingly.
 */
function initOfflineMapUI() {
  var btn = document.getElementById('offlineMapBtn');
  var progress = document.getElementById('offlineMapProgress');
  if (!btn || !progress) return;

  if (localStorage.getItem('bs_offline_map_chinchoti_kaman') === 'true') {
    btn.textContent = '✅ Map Available Offline';
    btn.disabled = true;
    btn.style.opacity = '0.7';
    btn.style.cursor = 'default';
    btn.classList.add('downloaded');
    progress.textContent = 'Chinchoti–Kaman area cached for offline use';
    progress.style.display = 'block';
    progress.style.opacity = '0.5';
  }
}

// Run auto-detect on load
document.addEventListener('DOMContentLoaded', initOfflineMapUI);
