const fs = require('fs');

const raw = JSON.parse(fs.readFileSync('roads.geojson', 'utf8'));

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
            Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) *
            Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

const graph = {};

raw.features.forEach(feature => {
  if (!feature.geometry) return;
  if (feature.geometry.type !== 'LineString') return;

  const coords = feature.geometry.coordinates;

  coords.forEach(([lng, lat], i) => {
    const id = `${lat.toFixed(5)},${lng.toFixed(5)}`;
    if (!graph[id]) graph[id] = { lat, lng, edges: {} };

    if (i > 0) {
      const [pLng, pLat] = coords[i - 1];
      const prevId = `${pLat.toFixed(5)},${pLng.toFixed(5)}`;
      const dist = haversine(pLat, pLng, lat, lng);
      const roundedDist = parseFloat(dist.toFixed(4));

      // Overwrite/assign to handle duplicates implicitly
      if (!graph[prevId].edges[id] || graph[prevId].edges[id] > roundedDist) {
        graph[prevId].edges[id] = roundedDist;
        graph[id].edges[prevId] = roundedDist;
      }
    }
  });
});

const output = JSON.stringify(graph);
fs.writeFileSync('data/kaman_chinchoti_graph.json', output);

console.log(`✅ Done. Nodes: ${Object.keys(graph).length}`);
console.log(`✅ Build Graph File size: ${(output.length / 1024 / 1024).toFixed(2)} MB`);