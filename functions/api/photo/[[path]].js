// POST /api/photo/<ref>/<name>.jpg   body: the image   ->  { url }
// GET  /api/photo/<ref>/<name>.jpg                     ->  the image
//
// THE LIVE ONE. kithcars.com is served by Cloudflare Pages, so this is the file that actually
// answers, and netlify/functions/photo.mjs is the Netlify twin of it. Both take every rule from
// _photo-core.mjs; the only difference is the two storage lines below.
//
// [[path]] rather than photo.js because the key has a slash in it: a single-segment route would
// not match /api/photo/<ref>/<name>.jpg at all - which is exactly how the Netlify version came to
// be deployed into a site that never ran it, and why "it says the upload failed" went on for a
// week. Logan, 15 Dec 2026.
//
// Storage is an R2 bucket bound as QUOTE_PHOTOS in the Pages project. The bucket stays private:
// the image is read back out through the GET above, so there is no public bucket URL, no key in
// the browser, and nothing on the page that can list or overwrite anybody else's photographs.

import { allowedOrigin, json, throttled } from '../../../netlify/functions/_shared.mjs';
import { checkUpload, imageHeaders, keyFrom, preflight } from '../../../netlify/functions/_photo-core.mjs';

export async function onRequest({ request, env }) {
  // _shared.mjs reads its settings from process.env, which Cloudflare does not have.
  const g = globalThis;
  if (!g.process) g.process = { env: {} };
  if (!g.process.env) g.process.env = {};
  for (const k in env) if (typeof env[k] === 'string') g.process.env[k] = env[k];
  const context = { ip: request.headers.get('CF-Connecting-IP') || 'anon', site: { name: '' } };

  const url = new URL(request.url);
  const key = keyFrom(url.pathname);
  const bucket = env.QUOTE_PHOTOS;

  if (request.method === 'OPTIONS') return preflight(request);

  if (request.method === 'GET') {
    if (!key) return json({ error: 'bad_path' }, 400);
    if (!bucket) return json({ error: 'no_bucket' }, 500);
    const obj = await bucket.get(key);
    if (!obj) return json({ error: 'not_found' }, 404);
    return new Response(obj.body, { headers: imageHeaders(obj.httpMetadata && obj.httpMetadata.contentType) });
  }

  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!allowedOrigin(request, context)) return json({ error: 'origin_not_allowed' }, 403);
  // A customer attaches a handful of photographs, not a hundred. This is the only write path
  // on the site, so it gets a tighter ceiling than the lookups.
  if (throttled(context, 40, 60000)) return json({ error: 'slow_down' }, 429);
  if (!key) return json({ error: 'bad_path' }, 400);
  // Named, not generic. "store_failed" with no detail is what hid this fault for a week: say
  // plainly that the bucket is not attached, so the next person reads the cause off the screen.
  if (!bucket) return json({ error: 'no_bucket', detail: 'R2 binding QUOTE_PHOTOS is not set on this Pages project' }, 500);

  const checked = await checkUpload(request);
  if (checked.error) return json(checked.error, checked.status);

  try {
    await bucket.put(key, checked.body, {
      httpMetadata: { contentType: checked.type },
      customMetadata: { at: new Date().toISOString() },
    });
  } catch (e) {
    return json({ error: 'store_failed', detail: String((e && e.message) || e).slice(0, 200) }, 500);
  }

  return json({ url: url.origin + '/api/photo/' + key }, 200);
}
