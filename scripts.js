/* ============================================
   MOBILE NAV
   ============================================ */
const navToggle = document.querySelector('.nav-toggle');
const siteNav   = document.querySelector('.site-nav');

if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const isOpen = siteNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });

  siteNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', e => {
    if (!siteNav.contains(e.target) && !navToggle.contains(e.target)) {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ============================================
   SCROLL REVEAL
   ============================================ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('[data-reveal]').forEach(el => {
  revealObserver.observe(el);
});

/* 28 Dec 2026 (Logan: "track who's opened it"): Sarah's texts carry ?k=<token> on the link. When someone opens it,
   note it once per visit in the CRM (row __lo_<token>_<ms>__) so opens.html shows who opened it. Nothing personal sent. */
(function () {
  try {
    var k = (new URLSearchParams(location.search).get('k') || '').replace(/[^a-z0-9]/gi, '');
    if (!/^[a-z0-9]{6,16}$/i.test(k)) return;
    try { if (sessionStorage.getItem('kith-lo-' + k)) return; sessionStorage.setItem('kith-lo-' + k, '1'); } catch (e) {}
    var K = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14eXJ4eWh2am5kZ2pxdXBnc3R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTMyNjgsImV4cCI6MjA5Nzc4OTI2OH0.z7F_sUqx56bIcBLxjWFJSP3rT1jhNPAL9_1SWZ7cUog';
    var now = Date.now();
    fetch('https://mxyrxyhvjndgjqupgstu.supabase.co/rest/v1/jobs', { method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: K, Authorization: 'Bearer ' + K, Prefer: 'return=minimal' },
      body: JSON.stringify({ id: '__lo_' + k + '_' + now + '_' + Math.floor(Math.random() * 1000) + '__', updated_at: new Date(now).toISOString(),
        data: { tok: k, page: location.pathname, at: now } }) }).catch(function () {});
  } catch (e) {}
})();
