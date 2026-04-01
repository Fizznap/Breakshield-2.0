// ── js/network.js — BreakShield Network Detection ──

(function() {
  // Create banner element
  const banner = document.createElement('div');
  banner.id = 'bs-network-banner';
  banner.style.cssText = `
    position: fixed;
    top: 68px; left: 50%;
    transform: translate(-50%, calc(-100% - 80px));
    z-index: 9998;
    width: max-content;
    max-width: 92%;
    padding: 10px 18px;
    border-radius: 999px;
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    font-weight: 700;
    text-align: center;
    letter-spacing: 0.03em;
    transition: transform 0.4s cubic-bezier(0.32, 0.72, 0, 1);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: #ffffff;
    box-shadow: 0 8px 32px rgba(0,0,0,0.6);
    border: 1px solid rgba(255,255,255,0.08);
    backdrop-filter: blur(12px);
  `;
  document.body.insertBefore(banner, document.body.firstChild);

  let hideTimeout;

  function updateBanner(isOnline) {
    clearTimeout(hideTimeout);
    if (!isOnline) {
      if (sessionStorage.getItem('bs_offline_closed') === 'true') return;
      
      banner.style.background = 'rgba(185,28,28,0.85)';
      banner.style.borderColor = 'rgba(239,68,68,0.3)';
      banner.innerHTML = `
        <div style="flex:1; line-height:1.5;">📵 OFFLINE MODE &nbsp;·&nbsp; ✅ Map &nbsp; ✅ Diagnosis &nbsp; ✅ Mechanics &nbsp; ❌ Sync</div>
        <div onclick="document.getElementById('bs-network-banner').style.transform='translate(-50%, calc(-100% - 80px))'; sessionStorage.setItem('bs_offline_closed', 'true');" 
             style="cursor:pointer; padding:4px 8px; margin-right:-8px; opacity:0.8; font-size:15px; line-height:1;">✕</div>
      `;
      banner.style.transform = 'translate(-50%, 0)';
    } else {
      sessionStorage.removeItem('bs_offline_closed');
      banner.style.background = 'rgba(6,78,59,0.85)';
      banner.style.borderColor = 'rgba(16,185,129,0.3)';
      banner.innerHTML = `
        <div style="flex:1;">✅ Back Online &nbsp;·&nbsp; Syncing queued data...</div>
      `;
      banner.style.transform = 'translate(-50%, 0)';
      hideTimeout = setTimeout(() => {
        banner.style.transform = 'translate(-50%, calc(-100% - 80px))';
      }, 4000);
    }
  }

  window.addEventListener('online', () => updateBanner(true));
  window.addEventListener('offline', () => updateBanner(false));

  // Initial state — only show if offline
  if (!navigator.onLine) {
    updateBanner(false);
  }
})();
