/**
 * BreakShield — Shared Nav Component
 * Usage: initNav('driver', 'home')  or  initNav('mechanic', 'dashboard')
 */
(function () {
  /* ── SVG icon library ── */
  const ICONS = {
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"/><path d="M9 21V12h6v9"/></svg>`,
    map:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>`,
    wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>`,
    person: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  };

  /* ── Tab definitions ── */
  const DRIVER_TABS = [
    { id: 'home',      icon: ICONS.home,   href: 'home.html' },
    { id: 'map',       icon: ICONS.map,    href: 'map.html'  },
    { id: 'diagnosis', icon: ICONS.wrench, href: 'diagnosis.html' },
    { id: 'profile',   icon: ICONS.person, href: 'profile.html'  },
  ];

  const MECHANIC_TABS = [
    { id: 'dashboard',    icon: ICONS.grid,   href: 'dashboard.html' },
    { id: 'profile-edit', icon: ICONS.wrench, href: 'profile-edit.html' },
    { id: 'reviews',      icon: ICONS.person, href: 'reviews.html' },
  ];

  /* ── CSS injected once ── */
  const NAV_CSS = `
  /* ——— BreakShield shared nav ——— */
  :root{
    --nav-accent:#f59e0b;
    --nav-subtle:#8e9ab8;
    --nav-text:#dde3f0;
    --nav-bg-top:rgba(7,9,14,0.92);
    --nav-bg-bottom:rgba(10,12,18,0.96);
  }

  /* ---- DESKTOP TOP NAV ---- */
  .bs-nav-top{
    display:none; /* hidden on mobile, shown via media query */
    position:fixed;top:0;left:0;right:0;z-index:1000;
    height:56px;padding:0 32px;
    align-items:center;justify-content:space-between;
    background:var(--nav-bg-top);
    backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);
    border-bottom:1px solid rgba(255,255,255,0.04);
    box-shadow:0 1px 0 rgba(245,158,11,0.06);
  }
  .bs-wordmark{
    font-family:'Syne',sans-serif;font-size:16px;font-weight:800;
    color:var(--nav-accent);letter-spacing:0.06em;
    display:flex;align-items:center;gap:8px;
    text-decoration:none;
  }
  .bs-wordmark-dot{
    width:6px;height:6px;border-radius:50%;
    background:var(--nav-accent);flex-shrink:0;
    animation:bs-pulse 2s ease-in-out infinite;
  }
  @keyframes bs-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.3;transform:scale(0.75)}}

  .bs-tabs-top{
    display:flex;align-items:center;gap:8px;
  }
  .bs-tab-top{
    width:40px;height:40px;border-radius:10px;
    display:flex;align-items:center;justify-content:center;
    position:relative;cursor:pointer;
    text-decoration:none;
    transition:all 0.2s ease;
    color:var(--nav-subtle);
  }
  .bs-tab-top:hover{
    color:var(--nav-text);
    background:rgba(255,255,255,0.05);
  }
  .bs-tab-top.active{
    color:var(--nav-accent);
  }
  .bs-tab-top svg{
    width:18px;height:18px;display:block;
  }
  /* side dot — desktop active indicator */
  .bs-tab-top .bs-dot{
    display:none;
    position:absolute;right:-2px;top:50%;transform:translateY(-50%);
    width:4px;height:4px;border-radius:50%;
    background:var(--nav-accent);
    box-shadow:0 0 6px rgba(245,158,11,0.8);
  }
  .bs-tab-top.active .bs-dot{display:block;}

  /* ---- MOBILE BOTTOM NAV ---- */
  .bs-nav-bottom{
    position:fixed;bottom:0;left:0;right:0;z-index:1000;
    height:64px;padding-bottom:env(safe-area-inset-bottom);
    display:flex;align-items:center;justify-content:space-around;
    background:var(--nav-bg-bottom);
    backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);
    border-top:1px solid rgba(255,255,255,0.05);
  }
  .bs-tab-bot{
    width:48px;height:48px;border-radius:14px;
    display:flex;align-items:center;justify-content:center;
    position:relative;cursor:pointer;
    text-decoration:none;
    color:var(--nav-subtle);
    transition:color 0.18s ease, background 0.18s ease, transform 0.15s ease;
    -webkit-tap-highlight-color:transparent;
  }
  .bs-tab-bot.active{
    color:var(--nav-accent);
    background:rgba(245,158,11,0.08);
  }
  .bs-tab-bot svg{
    width:22px;height:22px;display:block;
  }
  /* top dot — mobile active indicator */
  .bs-tab-bot .bs-dot{
    display:none;
    position:absolute;top:6px;left:50%;transform:translateX(-50%);
    width:4px;height:4px;border-radius:50%;
    background:var(--nav-accent);
    box-shadow:0 0 8px rgba(245,158,11,0.9);
  }
  .bs-tab-bot.active .bs-dot{display:block;}
  .bs-tab-bot:active{transform:scale(0.92);}

  /* ---- BODY PADDING via media query ---- */
  @media(min-width:769px){
    body{padding-top:56px!important;padding-bottom:0!important;}
    .bs-nav-top{display:flex;}
    .bs-nav-bottom{display:none!important;}
  }
  @media(max-width:768px){
    body{padding-bottom:80px!important;padding-top:0!important;}
    .bs-nav-top{display:none!important;}
    .bs-nav-bottom{display:flex;}
  }
  `;

  function injectCSS() {
    if (document.getElementById('bs-nav-css')) return;
    const style = document.createElement('style');
    style.id = 'bs-nav-css';
    style.textContent = NAV_CSS;
    document.head.appendChild(style);
  }

  function buildTab(tab, activeId, isTop) {
    const cls = isTop ? 'bs-tab-top' : 'bs-tab-bot';
    const isActive = tab.id === activeId;
    const a = document.createElement('a');
    a.className = cls + (isActive ? ' active' : '');
    a.href = tab.href;
    a.setAttribute('aria-label', tab.id);
    a.innerHTML = tab.icon + '<span class="bs-dot"></span>';
    return a;
  }

  window.initNav = function (userType, activePage) {
    injectCSS();

    const tabs = userType === 'mechanic' ? MECHANIC_TABS : DRIVER_TABS;

    /* — detect active from pathname if not passed — */
    if (!activePage) {
      const p = window.location.pathname;
      if (p.includes('home'))         activePage = 'home';
      else if (p.includes('map'))     activePage = 'map';
      else if (p.includes('diagnosis')) activePage = 'diagnosis';
      else if (p.includes('profile-edit')) activePage = 'profile-edit';
      else if (p.includes('profile')) activePage = 'profile';
      else if (p.includes('dashboard')) activePage = 'dashboard';
      else if (p.includes('reviews')) activePage = 'reviews';
    }

    /* ── Desktop top nav ── */
    const topNav = document.createElement('nav');
    topNav.className = 'bs-nav-top';
    topNav.setAttribute('aria-label', 'Main navigation');

    const wordmark = document.createElement('a');
    wordmark.className = 'bs-wordmark';
    wordmark.href = userType === 'mechanic' ? 'dashboard.html' : 'home.html';
    wordmark.innerHTML = '<span class="bs-wordmark-dot"></span>BreakShield';
    topNav.appendChild(wordmark);

    const tabsTop = document.createElement('div');
    tabsTop.className = 'bs-tabs-top';
    tabs.forEach(t => tabsTop.appendChild(buildTab(t, activePage, true)));
    topNav.appendChild(tabsTop);

    /* ── Mobile bottom nav ── */
    const botNav = document.createElement('nav');
    botNav.className = 'bs-nav-bottom';
    botNav.setAttribute('aria-label', 'Main navigation');
    tabs.forEach(t => botNav.appendChild(buildTab(t, activePage, false)));

    /* ── Inject into body (prepend top, append bottom) ── */
    document.body.insertBefore(topNav, document.body.firstChild);
    document.body.appendChild(botNav);
  };
})();
