// /api/ctcarbon?make=BMW&model=M2&pkg=full
// 29 Dec 2026 (Logan): body kit prices from CT Carbon (ctcarbon.co), plus 10%.
// Searches CT Carbon's public shop search for the customer's make + model and the package's parts,
// and returns the cheapest-to-dearest matching price (their retail prices include VAT).
// Nothing matched = { found: false } and the site falls back to its own body kit range.
const PARTS = {
  full: [['full kit']],
  half: [['splitter'], ['diffuser']],
  front: [['splitter']],
  rear: [['diffuser'], ['spoiler']],
  skirts: [['side skirt']],
};
const STOP = new Set(['the', 'and', 'series', 'class', 'auto', 'automatic', 'manual', 'tdi', 'tsi', 'tfsi', 'd', 'i', 'se', 'sport', 'line']);

function words(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)); }

async function search(q) {
  const u = 'https://www.ctcarbon.co/search/suggest.json?q=' + encodeURIComponent(q) + '&resources[type]=product&resources[limit]=10';
  const r = await fetch(u, { headers: { accept: 'application/json' }, cf: { cacheTtl: 21600, cacheEverything: true } });
  if (!r.ok) return [];
  const j = await r.json().catch(() => null);
  return (j && j.resources && j.resources.results && j.resources.results.products) || [];
}

export async function onRequest({ request }) {
  const url = new URL(request.url);
  const make = (url.searchParams.get('make') || '').slice(0, 30);
  const model = (url.searchParams.get('model') || '').slice(0, 40);
  const pkg = url.searchParams.get('pkg') || '';
  const json = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=21600' } });
  if (!make || !PARTS[pkg]) return json({ found: false });
  const mk = words(make)[0];
  const mw = words(model).filter(w => w !== mk).slice(0, 2);
  if (!mk || !mw.length) return json({ found: false });
  try {
    let lo = 0, hi = 0; const items = [];
    for (const group of PARTS[pkg]) {
      const term = group[0];
      const res = await search([make, mw.join(' '), term].join(' '));
      const hits = res.filter(p => {
        const t = String(p.title || '').toLowerCase();
        return p.available !== false && t.includes(mk) && mw.some(w => t.includes(w)) && t.includes(term.split(' ')[0]);
      }).map(p => ({ title: p.title, price: Number(p.price), url: 'https://www.ctcarbon.co' + String(p.url || '').split('?')[0] }))
        .filter(p => p.price > 0).sort((a, b) => a.price - b.price);
      if (!hits.length) return json({ found: false });
      lo += hits[0].price; hi += hits[hits.length - 1].price;
      items.push(...hits.slice(0, 3));
    }
    return json({ found: true, low: lo, high: hi, items });
  } catch (e) { return json({ found: false }); }
}
