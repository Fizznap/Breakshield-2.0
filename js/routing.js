const Routing = (() => {
  let graph = null;
  let worker = null;
  let workerReady = false;
  let currentResolve = null;

  async function loadGraph() {
      try {
          const cachedVersion = localStorage.getItem('bs_graph_version');
          const cachedGraph = localStorage.getItem('bs_graph_cache');
          
          if (cachedGraph) {
              try {
                  graph = JSON.parse(cachedGraph);
                  initWorker();
                  return;
              } catch (e) {
                  // Fallback to fetch if parse fails
              }
          }
          
          // Using your exact data node reference for Chinchoti map
          const res = await fetch('../graph.json');
          if (!res.ok) throw new Error('Network response non-ok');
          const text = await res.text();
          
          graph = JSON.parse(text);
          
          try {
              localStorage.setItem('bs_graph_cache', text);
              localStorage.setItem('bs_graph_version', text.length.toString());
          } catch(e) {
              // Quota error silently handled
          }
          
          initWorker();
      } catch (err) {
          console.error("Routing Module: Graph failed to load.", err);
      }
  }

  function initWorker() {
      if (!graph) return;
      worker = new Worker('../js/router-worker.js');
      worker.postMessage({ type: 'init', graph: graph });
      
      worker.onmessage = function(e) {
          if (e.data.type === 'ready') {
              workerReady = true;
          } else {
              if (currentResolve) {
                  currentResolve(e.data);
                  currentResolve = null;
              }
          }
      };
      
      worker.onerror = function(e) {
          console.error("Routing Worker error:", e.message);
      };
  }

  function drawRoute(map, path) {
      clearRoute(map);
      window._routeLayer = L.polyline(path, { color: '#f59e0b', weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
      map.fitBounds(window._routeLayer.getBounds(), { padding: [60, 60] });
  }

  function drawFallback(map, fromLat, fromLng, destLat, destLng) {
      clearRoute(map);
      window._routeLayer = L.polyline([[fromLat, fromLng], [destLat, destLng]], { color: '#f59e0b', weight: 3, dashArray: '10,8', opacity: 0.65, lineCap: 'round' }).addTo(map);
      map.fitBounds(window._routeLayer.getBounds(), { padding: [60, 60] });
  }

  function clearRoute(map) {
      if (window._routeLayer) {
          map.removeLayer(window._routeLayer);
          window._routeLayer = null;
      }
  }

  async function route(map, fromLat, fromLng, destLat, destLng, destName) {
      if (!graph || !workerReady) {
          if (typeof showToast !== 'undefined') showToast("Road map loading, try again");
          drawFallback(map, fromLat, fromLng, destLat, destLng);
          return Promise.resolve();
      }
      
      return new Promise((resolve) => {
          currentResolve = function(result) {
              if (result.found) {
                  drawRoute(map, result.path);
                  
                  const distM = result.distanceM;
                  const distDisplay = distM < 1000 ? Math.round(distM) + " m" : (distM / 1000).toFixed(1) + " km";
                  const eta = Math.ceil(distM / 1000 / 30 * 60) || 1;
                  
                  if (typeof showToast !== 'undefined') {
                      showToast("Route to " + destName + " - " + distDisplay + " · ~" + eta + " min");
                  }
              } else {
                  drawFallback(map, fromLat, fromLng, destLat, destLng);
                  if (typeof showToast !== 'undefined') showToast("Route not found — showing approximate");
              }
              resolve();
          };
          worker.postMessage({ startLat: fromLat, startLng: fromLng, endLat: destLat, endLng: destLng });
      });
  }

  return { loadGraph, route, clearRoute };
})();
