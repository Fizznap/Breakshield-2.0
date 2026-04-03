let graph = null;

function haversine(lat1, lng1, lat2, lng2) {
    const R = 6371e3; // meters
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLng = (lng2 - lng1) * rad;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function snapToNearestNode(graphData, lat, lng) {
    let bestId = null;
    let bestDist = Infinity;
    
    // Quick search bounds to filter massive graphs (approx +- 0.05 degrees)
    for (const [id, node] of Object.entries(graphData)) {
        if (Math.abs(node.lat - lat) > 0.05 || Math.abs(node.lng - lng) > 0.05) continue;
        const d = haversine(lat, lng, node.lat, node.lng);
        if (d < bestDist) {
            bestDist = d;
            bestId = id;
        }
    }
    
    // Fallback if none found within the bounding box
    if (bestId === null) {
        for (const [id, node] of Object.entries(graphData)) {
            const d = haversine(lat, lng, node.lat, node.lng);
            if (d < bestDist) {
                bestDist = d;
                bestId = id;
            }
        }
    }
    return bestId;
}

function astar(graphData, startId, endId) {
    const endNode = graphData[endId];
    if (!endNode) return { pathIds: [], distance: 0, found: false };

    const openSet = []; 
    const cameFrom = new Map();
    const gScore = new Map();

    openSet.push({ id: startId, f: 0 });
    gScore.set(startId, 0);

    while (openSet.length > 0) {
        // Find node in openSet with lowest f score
        let minIndex = 0;
        let minF = openSet[0].f;
        for (let i = 1; i < openSet.length; i++) {
            if (openSet[i].f < minF) {
                minF = openSet[i].f;
                minIndex = i;
            }
        }
        
        const current = openSet.splice(minIndex, 1)[0];
        const currId = current.id;
        
        if (currId === endId) {
            // Reconstruct the path backwards
            const pathIds = [currId];
            let temp = currId;
            while (cameFrom.has(temp)) {
                temp = cameFrom.get(temp);
                pathIds.unshift(temp);
            }
            return { pathIds, distance: gScore.get(currId), found: true };
        }
        
        const node = graphData[currId];
        if (!node || !node.e) continue;
        
        for (let i = 0; i < node.e.length; i++) {
            const neighborId = node.e[i].t;
            const weight = node.e[i].w;
            
            if (!graphData[neighborId]) continue;

            const tentative_gScore = gScore.get(currId) + weight;
            
            if (!gScore.has(neighborId) || tentative_gScore < gScore.get(neighborId)) {
                cameFrom.set(neighborId, currId);
                gScore.set(neighborId, tentative_gScore);
                
                const neighborNode = graphData[neighborId];
                const h = haversine(neighborNode.lat, neighborNode.lng, endNode.lat, endNode.lng);
                const f = tentative_gScore + h;
                
                // If neighbor already in openSet, update it. Else push it.
                let foundOpen = false;
                for (let j = 0; j < openSet.length; j++) {
                    if (openSet[j].id === neighborId) {
                        openSet[j].f = f;
                        foundOpen = true;
                        break;
                    }
                }
                if (!foundOpen) {
                    openSet.push({ id: neighborId, f: f });
                }
            }
        }
    }

    return { pathIds: [], distance: 0, found: false };
}

self.onmessage = function(e) {
    const data = e.data;
    
    // Store graph initially to prevent massive copy overheads on each route
    if (data.type === 'init') {
        graph = data.graph;
        self.postMessage({ type: 'ready' });
        return;
    }
    
    if (!graph) {
        self.postMessage({ path: [], distanceM: 0, found: false });
        return;
    }

    const { startLat, startLng, endLat, endLng } = data;
    
    const startId = snapToNearestNode(graph, startLat, startLng);
    const endId = snapToNearestNode(graph, endLat, endLng);
    
    if (!startId || !endId) {
        self.postMessage({ path: [], distanceM: 0, found: false });
        return;
    }

    const result = astar(graph, startId, endId);
    
    if (result.found) {
        const path = result.pathIds.map(id => {
            const n = graph[id];
            return [n.lat, n.lng];
        });
        
        // Anchor perfectly to the user and destination coordinates
        path.unshift([startLat, startLng]);
        path.push([endLat, endLng]);
        
        self.postMessage({ path: path, distanceM: result.distance, found: true });
    } else {
        self.postMessage({ path: [], distanceM: 0, found: false });
    }
};
