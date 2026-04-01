// ── js/router.js — BreakShield Offline Router v4 (JSON Graph) ──

var OfflineRouter = (function () {

  var _graphData = null; 
  var _nodesList = []; 
  var _built = false;
  var _polyline = null;
  var _infoEl = null;

  // ── Haversine distance in km ──
  function _hav(lat1, lng1, lat2, lng2) {
    if (lat1 === lat2 && lng1 === lng2) return 0;
    var R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180;
    var a = Math.sin(dLat/2)*Math.sin(dLat/2) +
            Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  // ── Min Heap Priority Queue for Dijkstra ──
  class MinHeap {
      constructor() { this.heap = []; }
      push(nodeId, dist) {
          this.heap.push({id: nodeId, priority: dist});
          this.bubbleUp(this.heap.length - 1);
      }
      pop() {
          if(this.heap.length === 0) return null;
          const min = this.heap[0];
          const end = this.heap.pop();
          if (this.heap.length > 0) {
              this.heap[0] = end;
              this.sinkDown(0);
          }
          return min;
      }
      bubbleUp(n) {
          const elm = this.heap[n];
          while(n > 0) {
              let p = Math.floor((n - 1) / 2);
              let pElm = this.heap[p];
              if(elm.priority >= pElm.priority) break;
              this.heap[p] = elm;
              this.heap[n] = pElm;
              n = p;
          }
      }
      sinkDown(n) {
          const len = this.heap.length;
          const elm = this.heap[n];
          while(true) {
              let leftI = 2*n + 1, rightI = 2*n + 2;
              let left, right, swap = null;
              if (leftI < len) {
                  left = this.heap[leftI];
                  if (left.priority < elm.priority) swap = leftI;
              }
              if (rightI < len) {
                  right = this.heap[rightI];
                  if ((swap === null && right.priority < elm.priority) || 
                      (swap !== null && right.priority < left.priority)) swap = rightI;
              }
              if (swap === null) break;
              this.heap[n] = this.heap[swap];
              this.heap[swap] = elm;
              n = swap;
          }
      }
  }

  // ── Async Load Graph ──
  async function loadGraph() {
    if (_built && _graphData !== null) return true;
    try {
      const response = await fetch('../data/kaman_chinchoti_graph.json');
      if (!response.ok) throw new Error("Failed to load graph JSON");
      
      _graphData = await response.json();
      _nodesList = Object.keys(_graphData);
      _built = true;
      console.log('✅ Offline Router Graph Loaded! Nodes:', _nodesList.length);
      return true;
    } catch(err) {
      console.error("Offline Router Init failed:", err);
      return false;
    }
  }

  // ── Find nearest graph node to a lat/lng ──
  function findNearestNode(lat, lng) {
    if (!_built || !_graphData) return null;
    var bestId = null, bestDist = Infinity;
    
    // Quick search with spatial bounding
    for (var i = 0; i < _nodesList.length; i++) {
        var id = _nodesList[i];
        var node = _graphData[id];
        if (Math.abs(node.lat - lat) > 0.05 || Math.abs(node.lng - lng) > 0.05) continue; 
        
        var d = _hav(lat, lng, node.lat, node.lng);
        if (d < bestDist) { bestDist = d; bestId = id; }
    }
    
    // Fallback to full search 
    if (bestId === null) {
        for (var i = 0; i < _nodesList.length; i++) {
            var id = _nodesList[i];
            var node = _graphData[id];
            var d = _hav(lat, lng, node.lat, node.lng);
            if (d < bestDist) { bestDist = d; bestId = id; }
        }
    }

    if (bestId === null) return null;
    return { id: bestId, dist: bestDist, lat: _graphData[bestId].lat, lng: _graphData[bestId].lng };
  }

  // ── Fast Dijkstra shortest path using Binary Min-Heap ──
  function dijkstra(startId, endId) {
    if (!_built || !_graphData) return null;
    
    var dist = {};
    var prev = {};
    var pq = new MinHeap();
    
    dist[startId] = 0;
    pq.push(startId, 0);
    
    while(pq.heap.length > 0) {
        var minNode = pq.pop();
        var currId = minNode.id;
        var currDist = minNode.priority;
        
        if (currId === endId) break; 
        if (currDist > (dist[currId] || Infinity)) continue;
        
        var neighbors = _graphData[currId].edges || {};
        for (var nId in neighbors) {
            var alt = currDist + neighbors[nId];
            if (dist[nId] === undefined || alt < dist[nId]) {
                dist[nId] = alt;
                prev[nId] = currId;
                pq.push(nId, alt);
            }
        }
    }

    if (dist[endId] === undefined || dist[endId] === Infinity) return null;

    // Reconstruct path
    var pathIds = [];
    var curr = endId;
    while (curr) {
      pathIds.unshift(curr);
      curr = prev[curr];
    }
    return { pathIds: pathIds, distance: parseFloat(dist[endId].toFixed(2)) };
  }

  // ── Convert Route ID array to Polyline coordinates ──
  function convertToPolyline(pathResult) {
    if (!pathResult || !pathResult.pathIds || pathResult.pathIds.length === 0) return [];
    var coords = [];
    for (var i = 0; i < pathResult.pathIds.length; i++) {
        var id = pathResult.pathIds[i];
        var node = _graphData[id];
        coords.push([node.lat, node.lng]);
    }
    return coords;
  }

  // ── Draw route polyline on Leaflet map ──
  function drawRoute(mapInstance, coords) {
    if (!mapInstance || !coords || coords.length < 2) return null;
    if (_polyline) mapInstance.removeLayer(_polyline);
    _polyline = L.polyline(coords, {
      color: '#3b82f6', weight: 5, opacity: 0.9,
      lineJoin: 'round', lineCap: 'round'
    }).addTo(mapInstance);
    return _polyline;
  }

  // ── Show route info bar ──
  function _showInfo(distKm, etaMin, destName, isFallback) {
    _removeInfo();
    var el = document.createElement('div');
    el.id = 'routeInfoBar';
    el.style.cssText =
      'position:fixed;bottom:72px;left:50%;transform:translateX(-50%);' +
      'z-index:800;background:#131720;border:1px solid #252d40;' +
      'border-radius:12px;padding:10px 16px;display:flex;align-items:center;' +
      'gap:12px;font-family:Outfit,sans-serif;color:#dde3f0;font-size:13px;' +
      'box-shadow:0 4px 24px rgba(0,0,0,0.6);max-width:92vw;';
    var label = isFallback ? ' (approx)' : '';
    el.innerHTML =
      '<span style="font-size:16px">🗺️</span>' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
          'To ' + destName + '</div>' +
        '<div style="font-size:11px;color:#8e9ab8;margin-top:2px">' +
          '📏 ' + distKm + ' km' + label +
          ' &nbsp;·&nbsp; ⏱️ ~' + etaMin + ' min</div>' +
      '</div>' +
      '<div onclick="OfflineRouter.clearRoute(window.map || null)" ' +
        'style="cursor:pointer;width:28px;height:28px;border-radius:8px;' +
        'background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.25);' +
        'display:flex;align-items:center;justify-content:center;font-size:14px;' +
        'flex-shrink:0">✕</div>';
    document.body.appendChild(el);
    _infoEl = el;
  }

  function _removeInfo() {
    if (_infoEl && _infoEl.parentNode) _infoEl.parentNode.removeChild(_infoEl);
    _infoEl = null;
  }

  // ── Main routing entry point (ASYNC NOW) ──
  async function getRoute(mapInstance, startLat, startLng, destLat, destLng, destName) {
    if (!mapInstance) return null;
    
    // Ensure JSON graph is fetched and parsed
    const ready = await loadGraph();
    if (!ready) {
        console.warn("Graph failed to load. Using fallback.");
        return _fallbackRoute(mapInstance, startLat, startLng, destLat, destLng, destName);
    }

    var startSnap = findNearestNode(startLat, startLng);
    var endSnap   = findNearestNode(destLat, destLng);

    // Provide threshold: if nearest node is > 3km away, fall back to straight line
    if (startSnap && endSnap && startSnap.dist < 3 && endSnap.dist < 3 && startSnap.id !== endSnap.id) {
      
      var result = dijkstra(startSnap.id, endSnap.id);

      if (result && result.pathIds.length > 0) {
        var coords = convertToPolyline(result);

        // Snap precisely to user's exact coordinates to avoid visual jumping
        coords.unshift([startLat, startLng]);
        coords.push([destLat, destLng]);

        var totalDist = parseFloat((startSnap.dist + result.distance + endSnap.dist).toFixed(1));
        var etaMin = Math.max(1, Math.round((totalDist / 25) * 60));

        drawRoute(mapInstance, coords);
        mapInstance.fitBounds(_polyline.getBounds(), { padding: [50, 50] });
        _showInfo(totalDist, etaMin, destName || 'Destination', false);

        return { distance_km: totalDist, eta_minutes: etaMin, coords: coords };
      }
    }

    return _fallbackRoute(mapInstance, startLat, startLng, destLat, destLng, destName);
  }

  function _fallbackRoute(mapInstance, sLat, sLng, dLat, dLng, destName) {
    var coords = [[sLat,sLng],[dLat,dLng]];
    var dist = parseFloat(_hav(sLat,sLng,dLat,dLng).toFixed(1));
    var eta = Math.max(1, Math.round((dist/25)*60));

    if (_polyline) mapInstance.removeLayer(_polyline);
    _polyline = L.polyline(coords, {
      color: '#3b82f6', weight: 4, opacity: 0.6, dashArray: '10, 8'
    }).addTo(mapInstance);

    mapInstance.fitBounds(_polyline.getBounds(), { padding: [50, 50] });
    _showInfo(dist, eta, destName || 'Destination', true);

    return { distance_km: dist, eta_minutes: eta, coords: coords, fallback: true };
  }

  function clearRoute(mapInstance) {
    if (_polyline && mapInstance) mapInstance.removeLayer(_polyline);
    _polyline = null;
    _removeInfo();
  }

  return {
    loadGraph: loadGraph,
    findNearestNode: findNearestNode,
    dijkstra: dijkstra,
    convertToPolyline: convertToPolyline,
    getRoute: getRoute,
    clearRoute: clearRoute
  };

})();
