/* Logan talks the customer through the quote form, one short clip per step.
   Asked for by Logan, 29 Dec 2026. Lives on /bodywork.

   To switch it on, add the clips to /video. Until guide-1.mp4 exists nothing shows at all.
     guide-1.mp4  Your car     welcome + number plate   (big, under the reg box)
     guide-2.mp4  The work     where does it hurt       (small bubble, mostly heard)
     guide-3.mp4  Details      where to send the price  (small bubble)
     guide-4.mp4  Your price   what happens next        (big again)
   Optional: guide-1.vtt and so on for captions, guide-poster.jpg for the still.
   Film 16:9 and stay in the middle: phones crop it to 4:5.

   It only watches the form's data-step, so quote.js does not know it is here and cannot be
   broken by it. One <video> is reused for every clip because phones allow sound per element:
   one tap on "Tap to hear Logan" covers the rest of the form. */
(function () {
  'use strict';
  var host = document.getElementById('kq-hero-host'), kq = document.getElementById('kq');
  if (!host || !kq || !window.MutationObserver || !window.fetch) return;
  var CLIP = { car: 1, build: 2, options: 2, photos: 2, details: 3, qualify: 3, more: 3, estimate: 4, calendar: 4, done: 4 };
  var BIG = { 1: true, 4: true };
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var box, video, btn, now = 0, sound = false, closed = false, known = {};

  // A missing file can come back as the homepage with a 200, so check it really is a video.
  function has(url, type) {
    if (!known[url]) known[url] = fetch(url, { method: 'HEAD' }).then(function (r) {
      return r.ok && (r.headers.get('content-type') || '').indexOf(type) === 0;
    }).catch(function () { return false; });
    return known[url];
  }
  function label() {
    btn.textContent = !sound ? 'Tap to hear Logan' : video.paused ? 'Play' : 'Pause';
    box.classList.toggle('is-sound', sound);
  }
  function play() { var p = video.play(); if (p && p.catch) p.catch(function () { label(); }); }
  function build() {
    box = document.createElement('div');
    box.className = 'fguide'; box.hidden = true;
    box.innerHTML = '<video playsinline muted preload="none" aria-label="Logan explains this step"></video>' +
      '<button type="button" class="fg-play"></button>' +
      '<button type="button" class="fg-close" aria-label="Close video">&times;</button>';
    host.appendChild(box);
    video = box.querySelector('video'); btn = box.querySelector('.fg-play');
    video.muted = true;
    btn.addEventListener('click', function () {
      if (!sound) { sound = true; video.muted = false; video.currentTime = 0; play(); }
      else if (video.paused) play(); else video.pause();
      label();
    });
    box.querySelector('.fg-close').addEventListener('click', function () { closed = true; video.pause(); box.hidden = true; });
    ['play', 'pause', 'ended'].forEach(function (e) { video.addEventListener(e, label); });
    video.addEventListener('ended', function () { if (!BIG[now]) box.hidden = true; });
    label();
  }
  function show() {
    var n = CLIP[kq.getAttribute('data-step')] || 0;
    if (closed || n === now) return;
    now = n;
    if (!n) { if (box) { video.pause(); box.hidden = true; } return; }
    var src = '/video/guide-' + n + '.mp4', vtt = '/video/guide-' + n + '.vtt';
    Promise.all([has('/video/guide-1.mp4', 'video/'), has(src, 'video/')]).then(function (ok) {
      if (now !== n || closed) return;
      if (!ok[0] || !ok[1]) { if (box) { video.pause(); box.hidden = true; } return; }
      if (!box) build();
      box.classList.toggle('is-small', !BIG[n]);
      box.hidden = false;
      video.innerHTML = '';
      video.src = src; video.muted = !sound;
      has(vtt, 'text/vtt').then(function (y) {
        if (!y || now !== n) return;
        var t = document.createElement('track');
        t.kind = 'captions'; t.srclang = 'en'; t.label = 'English'; t.src = vtt; t.default = true;
        video.appendChild(t);
      });
      if (sound || !still) play();
      label();
    });
  }
  new MutationObserver(show).observe(kq, { attributes: true, attributeFilter: ['data-step'] });
  show();
})();
