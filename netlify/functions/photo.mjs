// POST /api/photo/<ref>/<name>.jpg   body: the image   ->  { url }
// GET  /api/photo/<ref>/<name>.jpg                     ->  the image
//
// Where photographs attached in the quote funnel are kept. It runs on kithcars.com itself,
// next to /api/vehicle and /api/estimate, so there is no second service to sign up for, no
// key in the browser, and no cross-site request to get wrong. Storage is Netlify Blobs, which
// comes with the site - nothing to create in a dashboard.
//
// The browser never holds a credential: it posts the image here, and this function writes it.
// Nothing on the public page can be used to read, list or overwrite anybody else's photographs,
// because the only way in is one POST of one image to one path.
//
// Logan, 14 Dec 2026, after the Cloudflare dashboard refused to load.

import { getStore } from '@netlify/blobs';
import { allowedOrigin, json, throttled } from './_shared.mjs';

const STORE = 'quote-photos';
const MAX_BYTES = 12 * 1024 * 1024;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

// The key is ours to shape, not theirs. Letters, digits, dash, underscore, dot and one level of
// slash; everything else goes, and a run of dots cannot climb out of the prefix.
function cleanKey(raw) {
  const k = decodeURIComponent(raw || '')
    .replace(/^\/+/, '')
    .replace(/\.{2,}/g, '.')
    .replace(/[^A-Za-z0-9._/-]/g, '')
    .slice(0, 160);
  return /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(k) ? k : '';
}

export default async (request, context) => {
  const url = new URL(request.url);
  // The URL class resolves /api/photo/../../x to /x before we ever see it, so check the prefix
  // is still there rather than stripping it blind. Without this, /api/photo/../../etc/passwd
  // arrives as a key of its own and is accepted.
  const PREFIX = '/api/photo/';
  const key = url.pathname.startsWith(PREFIX) ? cleanKey(url.pathname.slice(PREFIX.length)) : '';

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': request.headers.get('origin') || '*',
        'access-control-allow-methods': 'POST, GET, OPTIONS',
        'access-control-allow-headers': 'content-type',
        'access-control-max-age': '86400',
        vary: 'Origin',
      },
    });
  }

  if (request.method === 'GET') {
    if (!key) return json({ error: 'bad_path' }, 400);
    const store = getStore({ name: STORE, consistency: 'strong' });
    const res = await store.getWithMetadata(key, { type: 'arrayBuffer' });
    if (!res) return json({ error: 'not_found' }, 404);
    return new Response(res.data, {
      headers: {
        'content-type': (res.metadata && res.metadata.type) || 'image/jpeg',
        // The key carries a timestamp, so a given address never changes content.
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
      },
    });
  }

  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!allowedOrigin(request, context)) return json({ error: 'origin_not_allowed' }, 403);
  // A customer attaches a handful of photographs, not a hundred. This is the only write path
  // on the site, so it gets a tighter ceiling than the lookups.
  if (throttled(context, 40, 60000)) return json({ error: 'slow_down' }, 429);
  if (!key) return json({ error: 'bad_path' }, 400);

  const type = (request.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
  if (!OK_TYPES.includes(type)) return json({ error: 'not_an_image', got: type }, 415);

  let body;
  try { body = await request.arrayBuffer(); } catch { return json({ error: 'unreadable' }, 400); }
  if (!body || !body.byteLength) return json({ error: 'empty' }, 400);
  if (body.byteLength > MAX_BYTES) return json({ error: 'too_big', bytes: body.byteLength }, 413);

  try {
    const store = getStore({ name: STORE, consistency: 'strong' });
    await store.set(key, body, { metadata: { type, at: new Date().toISOString() } });
  } catch (e) {
    // Say which step failed. A silent failure here cost a week of "photos not attaching".
    return json({ error: 'store_failed', detail: String((e && e.message) || e).slice(0, 200) }, 500);
  }

  return json({ url: url.origin + '/api/photo/' + key }, 200);
};

export const config = { path: '/api/photo/*' };
