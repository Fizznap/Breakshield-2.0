const fs = require('fs');
const src = 'c:/Users/lowke/Music/BreakShield-Real Project/routing/kaman_chinchoti_graph.json';
const dest = 'c:/Users/lowke/Videos/BreakShield-Real Project/data/kaman_chinchoti_graph.json';

try {
  if (!fs.existsSync('c:/Users/lowke/Videos/BreakShield-Real Project/data')) {
    fs.mkdirSync('c:/Users/lowke/Videos/BreakShield-Real Project/data');
  }
  fs.copyFileSync(src, dest);
  console.log('✅ Graph file successfully copied to data folder!');
} catch (e) {
  console.error('Copy failed:', e);
}
