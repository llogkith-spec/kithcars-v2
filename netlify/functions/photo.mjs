// POST /api/photo/<ref>/<name>.jpg   body: the image   ->  { url }
// GET  /api/photo/<ref>/<name>.jpg                     ->  the image
//
// The NETLIFY copy. kithcars.com is served by Cloudflare Pages, so the live one is
// functions/api/photo/[[path]].js - this exists so the Netlify deploy of the same repo works
// too. Both import their rules from _photo-core.mjs; only the storage line differs.
//
// Where photographs attached in the quote funnel are kept. It runs on the site itself, next to
// /api/vehicle and /api/estimate, so there is no second service to sign up for, no key in the
// browser, and no cross-site request to get wrong.
//
// The browser never holds a credential: it posts the image here, and this function writes it.
// Nothing on the public page can be used to read, list or overwrite anybody else's photographs,
// because the only way in is one POST of one image to one path.
//
// Logan, 14 Dec 2026, after the Cloudflare dashboard refused to load.

import { getStore } from '@netlify/blobs';
import { allowedOrigin, json, throttled } from './_shared.mjs';
import { checkUpload, imageHeaders, keyFrom, preflight } from './_photo-core.mjs';

const STORE = 'quote-photos';

export default async (request, context) => {
  const url = new URL(request.url);
  const key = keyFrom(url.pathname);

  if (request.method === 'OPTIONS') return preflight(request);

  if (request.method === 'GET') {
    if (!key) return json({ error: 'bad_path' }, 400);
    const store = getStore({ name: STORE, consistency: 'strong' });
    const res = await store.getWithMetadata(key, { type: 'arrayBuffer' });
    if (!res) return json({ error: 'not_found' }, 404);
    return new Response(res.data, { headers: imageHeaders(res.metadata && res.metadata.type) });
  }

  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!allowedOrigin(request, context)) return json({ error: 'origin_not_allowed' }, 403);
  // A customer attaches a handful of photographs, not a hundred. This is the only write path
  // on the site, so it gets a tighter ceiling than the lookups.
  if (throttled(context, 40, 60000)) return json({ error: 'slow_down' }, 429);
  if (!key) return json({ error: 'bad_path' }, 400);

  const checked = await checkUpload(request);
  if (checked.error) return json(checked.error, checked.status);

  try {
    const store = getStore({ name: STORE, consistency: 'strong' });
    await store.set(key, checked.body, { metadata: { type: checked.type, at: new Date().toISOString() } });
  } catch (e) {
    // Say which step failed. A silent failure here cost a week of "photos not attaching".
    return json({ error: 'store_failed', detail: String((e && e.message) || e).slice(0, 200) }, 500);
  }

  return json({ url: url.origin + '/api/photo/' + key }, 200);
};

export const config = { path: '/api/photo/*' };
