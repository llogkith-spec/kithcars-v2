// The rules for an uploaded photograph, kept in one place because both hosts need exactly these
// and a difference between them would be a hole.
//
// kithcars.com is served by Cloudflare Pages, which does not run Netlify Functions, so the photo
// endpoint exists twice: functions/api/photo/[[path]].js on R2 (the one that is actually live)
// and netlify/functions/photo.mjs on Netlify Blobs. Only storage differs. Everything that decides
// whether an upload is allowed - the key, the method, the origin, the throttle, the type and the
// size - is here, imported by both, so neither can drift into being the lax one.

export const MAX_BYTES = 12 * 1024 * 1024;
export const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
export const PREFIX = '/api/photo/';

// The key is ours to shape, not theirs. Letters, digits, dash, underscore, dot and one level of
// slash; everything else goes, and a run of dots cannot climb out of the prefix.
export function cleanKey(raw) {
  const k = decodeURIComponent(raw || '')
    .replace(/^\/+/, '')
    .replace(/\.{2,}/g, '.')
    .replace(/[^A-Za-z0-9._/-]/g, '')
    .slice(0, 160);
  return /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(k) ? k : '';
}

// The URL class resolves /api/photo/../../x to /x before we ever see it, so check the prefix is
// still there rather than stripping it blind. Without this, /api/photo/../../etc/passwd arrives
// as a key of its own and is accepted.
export function keyFrom(pathname) {
  return pathname.startsWith(PREFIX) ? cleanKey(pathname.slice(PREFIX.length)) : '';
}

export function preflight(request) {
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

export function imageHeaders(type) {
  return {
    'content-type': type || 'image/jpeg',
    // The key carries a timestamp, so a given address never changes content.
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  };
}

// Everything about a POST that can be judged before storage. Returns { error, status, body } to
// refuse, or { type, body } to go ahead.
export async function checkUpload(request) {
  const type = (request.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
  if (!OK_TYPES.includes(type)) return { error: { error: 'not_an_image', got: type }, status: 415 };

  let body;
  try { body = await request.arrayBuffer(); } catch { return { error: { error: 'unreadable' }, status: 400 }; }
  if (!body || !body.byteLength) return { error: { error: 'empty' }, status: 400 };
  if (body.byteLength > MAX_BYTES) return { error: { error: 'too_big', bytes: body.byteLength }, status: 413 };
  return { type, body };
}
