// ── js/trust-score.js — BreakShield Trust Score Calculator ──

/**
 * Calculate Trust Score (0–100) for a mechanic
 * @param {Object} mechanic
 * @returns {number}
 */
function calculateTrustScore(mechanic) {
  const ratings = [];
  try {
    const raw = localStorage.getItem('bs_ratings_' + mechanic.id);
    if (raw) ratings.push(...JSON.parse(raw));
  } catch(e) {}

  const avgRating = ratings.length > 0
    ? ratings.reduce((a, b) => a + b.stars, 0) / ratings.length
    : (mechanic.defaultRating || 3.5);

  const reviewCount = ratings.length;
  const yearsExp = mechanic.yearsExp || 0;

  const openTime  = mechanic.openTime  || '08:00';
  const closeTime = mechanic.closeTime || '20:00';
  const openH  = parseInt(openTime.split(':')[0], 10);
  const closeH = parseInt(closeTime.split(':')[0], 10);
  const hoursPerDay = Math.max(0, closeH - openH);

  const fields = [
    mechanic.name,
    mechanic.phone,
    mechanic.address,
    mechanic.services && mechanic.services.length > 0,
    mechanic.openTime,
    mechanic.garageType,
  ];
  const profileComplete = fields.every(Boolean);

  const score =
    (avgRating / 5 * 30) +
    (Math.min(reviewCount, 50) / 50 * 20) +
    (Math.min(yearsExp, 20) / 20 * 15) +
    (hoursPerDay / 16 * 20) +
    (profileComplete ? 15 : 0);

  return Math.round(Math.min(100, score));
}

/**
 * Get badge style for a trust score
 * @param {number} score
 * @returns {{ color: string, bg: string, label: string }}
 */
function trustScoreBadge(score) {
  if (score >= 80) return { color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', label: 'Trusted' };
  if (score >= 60) return { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)', label: 'Good' };
  return { color: '#ef4444', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)', label: 'New' };
}

/**
 * Render a trust score badge HTML string
 * @param {number} score
 * @returns {string}
 */
function trustScoreBadgeHTML(score) {
  const b = trustScoreBadge(score);
  return `<span style="
    display:inline-flex;align-items:center;gap:5px;
    padding:3px 10px;border-radius:999px;
    background:${b.bg};color:${b.color};
    border:1px solid ${b.border};
    font-size:11px;font-weight:700;letter-spacing:0.05em;
  ">⭐ ${score} · ${b.label}</span>`;
}
