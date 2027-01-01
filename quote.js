/* KITH instant quote.
   Four flows, each built for what that customer actually knows:
     mechanical  pick the jobs off a card          tyres  read your sidewall
     bodywork    tap the damaged panel on the car  tuning pick a stage, see the power
   Then: estimate (with the £50 book-online offer and its hold timer) -> details -> pick a slot -> booked.
   Prices always come from quote-catalogue.json. Reg lookup (/api/vehicle) and the AI book-time estimate
   (/api/estimate) are optional; with neither, everything still prices from the price book.
   Leads go out three ways: Web3Forms by email, the unified inbox (always), and the CRM's jobs
   table when the crm keys in the catalogue are filled in - which they are not yet. */
(function () {
  'use strict';
  var E = window.KithQuoteEngine, root = document.getElementById('kq');

  /* Before the early return below, because a page can carry an enquiry form without carrying
     the funnel, and a number typed into that form is worth exactly as much as one typed into
     this one. Function declarations hoist, and the script is deferred, so the DOM is ready. */
  try { guardOtherForms(); enquiryForms(); } catch (e) {}

  if (!E || !root) return;

  var WEB3FORMS_KEY = 'db31da4b-5331-453a-9b9c-d6fb1fbbd264';
  var PHONE = '020 4629 9469', PHONE_TEL = '02046299469', WA = '447923688259';
  var C = null, TICK = null, PENDING = null;   // PENDING: a click that landed before the price book finished loading

  var FLOWS = {
    mechanical: { label: 'Mechanical', sub: 'Servicing, MOT, brakes, repairs', cal: 'mechanical' },
    tyres:      { label: 'Tyres',      sub: 'Priced by your tyre size',        cal: 'mechanical' },
    bodywork:   { label: 'Bodywork',   sub: 'Bumpers, panels, dents, paint',   cal: 'bodywork' },
    tuning:     { label: 'Tuning',     sub: 'Remaps, lowering, wheels',        cal: 'mechanical' },
    recovery:   { label: 'Recovery',   sub: 'Broken down, or needs collecting', cal: 'mechanical' },
    /* Fixed-price packages rather than a rate-card job, so this one produces a single figure
       and not a span - the only flow in the funnel that does. It lives on its own landing page
       and is deliberately not on the homepage service chooser: nobody arrives at a garage
       site looking for a starlight headliner, they arrive from an advert for one. */
    starlight:  { label: 'Starlight headliner', sub: 'Fibre-optic stars in your roof', cal: 'bodywork' },
    // Not priced from the rate card: a claim is handled, not quoted. This one collects the
    // incident and gets a callback booked, which is what a non-fault claim actually needs.
    accident:   { label: 'Accident management', sub: 'Not your fault? Nothing for you to pay', cal: 'bodywork' }
  };

  /* Flows that have no rate-card price and go straight from the intake to taking details. */
  function callbackFlow() { return S.flow === 'accident' || (S.flow === 'recovery' && S.rec.when === 'now'); }
  /* The registration comes first, then what they want done. It used to be the other way round,
     and on a service page the flow was taken from the page's data-flow attribute, so someone who
     entered a reg on the bumper page was dropped straight into the bodywork questions and never
     got asked what they actually wanted. If they had come for a service and a bumper, there was
     no way to say so. The page's own flow is now a suggestion that arrives pre-selected on the
     choice step rather than something that skips it. */
  /* Details before the price, 22 Nov 2026. The funnel used to hand the estimate over and only
     then ask who you are, so anyone who looked at the figure and left took their details with
     them - and at the volume this site runs at, that is most of them. The lead is now captured
     at the point the customer has done the work of describing the job, and the price is what
     they get back for it. The copy that promised a price in thirty seconds was changed with it;
     promising an instant price and then asking for a phone number first is bait. */
  var STEPS = ['car', 'flow', 'build', 'details', 'estimate', 'calendar', 'done'];
  var STEP_LABEL = { flow: 'Service', car: 'Your car', build: 'The work', estimate: 'Your price', details: 'Details', calendar: 'Your slot', done: 'Booked' };

  /* Panels of a car seen from above. key = the price-book panel it charges as. */
  var CAR_PANELS = [
    { id: 'fbumper', key: 'front-bumper', label: 'Front bumper', d: 'M62 14 Q130 -2 198 14 L204 46 L56 46 Z' },
    { id: 'bonnet', key: 'bonnet', label: 'Bonnet', d: 'M60 50 L200 50 L196 150 L64 150 Z' },
    { id: 'roof', key: 'roof', label: 'Roof', d: 'M70 196 L190 196 L190 318 L70 318 Z' },
    { id: 'boot', key: 'boot', label: 'Boot / tailgate', d: 'M64 362 L196 362 L200 448 L60 448 Z' },
    { id: 'rbumper', key: 'rear-bumper', label: 'Rear bumper', d: 'M56 452 L204 452 L198 486 Q130 500 62 486 Z' },
    { id: 'lfwing', key: 'front-wing', label: 'Left front wing', d: 'M22 60 Q30 40 56 46 L60 150 L22 150 Z' },
    { id: 'rfwing', key: 'front-wing', label: 'Right front wing', d: 'M238 60 Q230 40 204 46 L200 150 L238 150 Z' },
    { id: 'lfdoor', key: 'door', label: 'Left front door', d: 'M22 154 L62 154 L66 256 L22 256 Z' },
    { id: 'rfdoor', key: 'door', label: 'Right front door', d: 'M238 154 L198 154 L194 256 L238 256 Z' },
    { id: 'lrdoor', key: 'door', label: 'Left rear door', d: 'M22 260 L66 260 L66 350 L22 350 Z' },
    { id: 'rrdoor', key: 'door', label: 'Right rear door', d: 'M238 260 L194 260 L194 350 L238 350 Z' },
    { id: 'lrq', key: 'rear-quarter', label: 'Left rear quarter', d: 'M22 354 L62 354 L56 452 Q30 460 22 440 Z' },
    { id: 'rrq', key: 'rear-quarter', label: 'Right rear quarter', d: 'M238 354 L198 354 L204 452 Q230 460 238 440 Z' },
    /* 31 Dec 2026 (Logan): mirror caps can be tapped — charged as painted trim (£100 + VAT = £120 each). Drawn in the
       side margin by the front doors; no neighbours, so no "does it run onto…" question for them. */
    { id: 'lmirror', key: 'trim', label: 'Left mirror cap', d: 'M22 160 L5 165 Q0 174 5 183 L22 186 Z' },
    { id: 'rmirror', key: 'trim', label: 'Right mirror cap', d: 'M238 160 L255 165 Q260 174 255 183 L238 186 Z' }
  ];

  /* Which panels touch which. A scuff on a rear quarter that runs onto the door was being
     quoted as one panel when it is two (Logan, 30 Nov 2026), so once panels are tapped we name
     the neighbours and ask before showing a price. */
  var PANEL_ADJ = {
    fbumper: ['bonnet', 'lfwing', 'rfwing'],
    bonnet: ['fbumper', 'lfwing', 'rfwing'],
    roof: ['boot'],
    boot: ['rbumper', 'lrq', 'rrq', 'roof'],
    rbumper: ['boot', 'lrq', 'rrq'],
    lfwing: ['fbumper', 'bonnet', 'lfdoor'],
    rfwing: ['fbumper', 'bonnet', 'rfdoor'],
    lfdoor: ['lfwing', 'lrdoor'],
    rfdoor: ['rfwing', 'rrdoor'],
    lrdoor: ['lfdoor', 'lrq'],
    rrdoor: ['rfdoor', 'rrq'],
    lrq: ['lrdoor', 'rbumper', 'boot'],
    rrq: ['rrdoor', 'rbumper', 'boot']
  };
  function panelById(id) { return CAR_PANELS.filter(function (x) { return x.id === id; })[0]; }
  /* Undamaged panels touching a damaged one. A panel already marked as carrying the damage is
     not offered again: that is an answer, not a question, and unlike a second damaged panel it
     brings no neighbours of its own. The damage stops where it stops. */
  /* Panels that cannot be blended into. Logan, 8 Dec 2026: "we can't blend into a bonnet, must
     be a full panel" - and the same goes for the roof and the boot lid. They are big, flat and
     horizontal, they catch the light across their whole surface, and a blend that dies halfway
     across one is visible from any angle. There is no cheap version of these: the panel gets
     done or it does not.

     So they are not offered on the adjacent-panel question at all. Offering a bonnet at the
     £120 carry rate would quote a price we cannot do the work for, and offering it at the full
     panel rate turns a question about blending into an upsell the customer did not ask for.
     Where the damage really has run onto one, it is picked up when the car is looked at. */
  var NO_CARRY = { bonnet: 1, roof: 1, boot: 1 };

  function neighbours() {
    var out = [], seen = {};
    Object.keys(S.body).forEach(function (id) {
      (PANEL_ADJ[id] || []).forEach(function (n) {
        if (S.body[n] || S.carry[n] || seen[n] || NO_CARRY[n]) return;
        seen[n] = true; out.push({ id: n, from: id });
      });
    });
    return out;
  }
  /* Blending is charged, not free: about £50 for each panel the new paint is carried into,
     doors included (Logan, 30 Nov 2026). The customer cannot judge it, so we assume one blend
     per damaged panel that has an undamaged panel beside it. Two exceptions: a dent marked well
     inside the panel, where there is nothing to blend, and a neighbour the damage has actually
     run onto -- that panel is already on the quote at the carry rate, which is the same
     brushwork done further, so charging the ordinary blend into it as well would bill it twice. */
  function panelBlend(id) {
    if (S.mark[id]) return needsBlend(id, S.mark[id]);
    return (PANEL_ADJ[id] || []).some(function (n) { return !S.body[n] && !S.carry[n]; });
  }
  function adjWaiting() { return !S.adjOk && Object.keys(S.body).length > 0 && neighbours().length > 0; }
  /* A carry only means anything next to the panel it runs from. Untick that panel and the carry
     goes with it, or the quote keeps charging a blend onto a wing from a door that is no longer
     on the job. */
  function pruneCarry() {
    Object.keys(S.carry).forEach(function (id) {
      if (S.body[id] || !S.body[S.carry[id]]) delete S.carry[id];
    });
  }
  // In diagram order, so the estimate reads down the car.
  function carryLabels() {
    return CAR_PANELS.filter(function (p) { return S.carry[p.id]; }).map(function (p) { return p.label; });
  }



  /* Where the damage sits on the panel, and what that means for blending.

     A dent near the middle of a panel is painted and that is the end of it. A dent near an edge
     has to have the new colour carried into the panel next door, or the repair stops at a hard
     line that catches the light -- so the customer is asked to show us where it is and roughly
     how big, and we work the rest out rather than asking them to judge it. Everything here is in
     the car diagram's own units; PANEL_BOX is each panel's bounding box, read off its path. */
  var PANEL_BOX = {};
  function panelBox(id) {
    if (PANEL_BOX[id]) return PANEL_BOX[id];
    var p = CAR_PANELS.filter(function (x) { return x.id === id; })[0];
    if (!p) return null;
    // Pull every coordinate pair out of the path and take the extremes. The paths are simple
    // enough (lines and one quadratic each) that the control points sit inside the real bounds.
    var nums = (p.d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), xs = [], ys = [];
    for (var i = 0; i + 1 < nums.length; i += 2) { xs.push(nums[i]); ys.push(nums[i + 1]); }
    var box = { x: Math.min.apply(null, xs), y: Math.min.apply(null, ys),
                w: Math.max.apply(null, xs) - Math.min.apply(null, xs),
                h: Math.max.apply(null, ys) - Math.min.apply(null, ys) };
    PANEL_BOX[id] = box;
    return box;
  }

  // Dent sizes the customer can actually picture, with the radius each draws on the panel.
  var MARK_SIZES = [
    { id: 's', label: 'Coin', hint: 'up to 5cm', r: 7 },
    { id: 'm', label: 'Phone', hint: 'up to 15cm', r: 13 },
    { id: 'l', label: 'Dinner plate', hint: 'up to 30cm', r: 22 },
    { id: 'xl', label: 'Bigger', hint: 'more than 30cm', r: 34 }
  ];
  function markSize(id) {
    for (var i = 0; i < MARK_SIZES.length; i++) if (MARK_SIZES[i].id === id) return MARK_SIZES[i];
    return MARK_SIZES[1];
  }

  /* Does this mark reach close enough to an edge that the repair has to be blended out?
     Measured as the gap between the edge of the dent and the edge of the panel: inside about a
     fifth of the panel's smaller dimension, the paint has nowhere to fade out. */
  function needsBlend(panelId, mark) {
    var box = panelBox(panelId);
    if (!box || !mark) return false;
    var r = markSize(mark.size).r;
    var gap = Math.min(mark.x - box.x, box.x + box.w - mark.x, mark.y - box.y, box.y + box.h - mark.y) - r;
    return gap < Math.min(box.w, box.h) * 0.2;
  }


  /* The wheels sit outside the body outline on the diagram, because a kerbed alloy is a
     different job from a damaged panel and should not look like one. Tapping a wheel counts it;
     the price is per wheel. */
  var CAR_WHEELS = [
    /* Widened from 22 units to 28 on 7 Dec 2026. At 22 they rendered 19px across on a phone,
       under the 24px minimum, and a fingertip is about twice that. They grow outwards into the
       margin, away from the body panels: widening inwards would have taken taps meant for the
       wing beside them. The viewBox is 260 wide, so 4..32 and 226..254 both sit inside it. */
    { id: 'wfl', label: 'Front left alloy',  x: 2,   y: 92,  w: 31, h: 54 },
    { id: 'wfr', label: 'Front right alloy', x: 227, y: 92,  w: 31, h: 54 },
    { id: 'wrl', label: 'Rear left alloy',   x: 2,   y: 360, w: 31, h: 54 },
    { id: 'wrr', label: 'Rear right alloy',  x: 227, y: 360, w: 31, h: 54 }
  ];

  var S = {
    flow: '', suggest: '', step: 'car', reg: '', vehicle: null, manual: false, model: '', band: 'medium',
    acc: { fault: '', drivable: '', replacement: '', reported: '' },  // accident management intake
    /* How the bodywork damage happened. Asked on the bodywork step because a non-fault
       accident and a kerbed bumper arrive at this funnel looking identical, and they are
       not the same job at all: one is a repair the customer pays for, the other is a claim
       that pays for itself. Left unasked, every non-fault job was being quoted as a cash
       repair and the claim never came up. */
    cause: '', bfault: '',
    carry: {},  // panelId -> the damaged panel the damage runs onto it from (charged as a blend)
    adjOk: false,  // they have confirmed no further panel is involved
    mark: {},   // panelId -> {x, y, size} in car-diagram units: where the dent is and how big
    wheels: {}, // wheelId -> true for each kerbed alloy the customer taps
    collectBand: '', // which distance band for collection and return, '' until asked
    bandAuto: false, bandOpen: false,   // bandAuto: we worked the size out; bandOpen: they asked to change it
    mech: [], tyre: { w: 205, p: 55, r: 16, qty: 4, tier: 'mid', rf: false },
    body: {}, tune: { fuel: 'tp', bhp: '', stage: 's1', addons: [] }, rec: { what: '', where: '', when: 'book' },
    ai: {}, lines: [], totals: null, power: null, expires: 0, offerGone: false,
    /* The two questions between the details and the price. Both are compulsory: the price
       screen is not reachable without them. They are not here to sort the customer out, they
       are here to sort the callback order out - "this week" and "quality" is a job to ring
       first, "six months" and "price" is one to send the written estimate to and leave alone.
       netSent records that the safety net below fired before they answered, so the answers go
       out as a follow-up to a lead already on the desk instead of as a second customer. */
    star: '',   // chosen starlight package id
    photosAsked: false, photosLater: false,  // the photo step: answered, and how
    motClass: '',     // 29 Dec: MOT class first — '4' car / small van, '7' van 3,000–3,500kg
    dueSeen: false,   // 29 Dec: shown the 'by the way, these are due' step after liking the range
    dueStep: false,
    accepted: false,  // they pressed "I like this range" on a funnel with no slot step
    qual: { when: '', budget: '', care: '' }, netSent: false, qualSent: false, photoTried: false,
    doneFired: false,
    ref: '', crmId: '',   // the CRM job this link came from / the job this form is filling in
    more: { pay: '', company: '', miles: '', kind: '', ins: '', signs: [], day: '', notes: '', code: '' }, moreSent: false,
    /* Set when every route out failed. It no longer stops the customer - it only tells the
       estimate screen to show the "ring us if you hear nothing" line, and arms the retry. */
    sendFailed: false,
    // Public links to the photographs they attached on the page, in the order they sent them.
    photos: [], photoSent: false,
    lead: null, day: null, time: null, sent: false, wantMot: false, addTo: '',
    cc: null, ccBand: null, oil: null, parts: null, addons: []
  };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '£' + Number(n).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  /* Prices are shown in whole pounds.

     The catalogue holds no pence - every figure in it is a round number - but the servicing
     prices are built by multiplying an ex-VAT rate by 1.2, and that lands on pence. The result
     was a job list where "Full service £210 - £270" sat directly above "Major service £248.30 -
     £312.11". Pence on a price read as a spreadsheet leaking onto the page rather than a price
     somebody set, and it only happened to three lines, so it looked like a fault rather than a
     convention.

     Rounded UP at both ends, not to nearest. The house rule everywhere else is that a quoted
     figure is a floor we will honour, so the displayed number must never sit under what the
     arithmetic actually produced. 48p is immaterial either way; the principle is not.

     Only range() does this. money() is left alone because it also prints per-litre oil rates,
     where the pence are the point. */
  /* 29 Dec 2026 (Logan: "never show a fixed price"). One figure becomes a range running upwards from it
     (+20%), the same way the final estimate's range runs upwards — the figure is the floor. */
  function upRange(lo) { return isFinite(lo) && lo > 0 ? range(lo, lo * 1.2) : money(lo); }
  function range(lo, hi) {
    var l = isFinite(lo) ? Math.ceil(lo) : lo, h = isFinite(hi) ? Math.ceil(hi) : hi;
    return l === h ? money(l) : money(l) + ' – ' + money(h);
  }

  /* An estimate shown as a range, which is what the small print under it has always promised.
     Once engine size, oil and parts are all answered the rate card produces one exact figure and
     the range collapsed to a single number, contradicting the copy beside it.

     The range runs UPWARDS from that figure, never downwards. The exact price is what we would
     charge for the job as quoted, so it is the floor; the ceiling covers what genuinely varies
     once the car is on the ramp - an engine that takes more oil than its band allows, a
     non-standard filter, a bolt that has seized. Padding downwards would advertise a number no
     customer ever actually pays, which is the one thing a price range must not do. */
  /* True when every priced line is a genuinely fixed price rather than a figure that could move.
     An MOT is a statutory test at a fixed fee, a code read is a fixed fee, wheel fitting is a
     fixed fee. Nothing in those jobs varies with what we find. */
  function allLinesFixed(lines) {
    var priced = (lines || []).filter(function (l) {
      return l && typeof l.low === 'number' && isFinite(l.low) && isFinite(l.high);
    });
    return priced.length > 0 && priced.every(function (l) {
      return l.kind === 'fixed' && l.high === l.low;
    });
  }

  function spread(t, lines) {
    if (!t || typeof t.low !== 'number' || typeof t.high !== 'number') return t;
    if (t.high > t.low) return t;                       // a genuine range already
    /* A fixed price is not an estimate and must not be padded into one.

       The spread exists to cover "an engine that takes more oil than its band, a non-standard
       filter, or a seized bolt", which is sound for labour. It is nonsense on a fixed fee, and on
       the MOT it was actively damaging: the line note says "MOT is outside VAT, so £50 is the
       whole price. The DVSA maximum is £54.85", and the total directly beneath it read
       "£50 - £65". Three problems at the moment a customer decides whether to trust the price -
       it contradicts the sentence above it, it quotes a top end above the legal maximum the same
       sentence cites, and it does it on the commonest reason anyone rings a garage.

       The other three fixed jobs were doing the same quietly: a £36 code read shown as £36-£55,
       £146 diagnostics as £146-£165, £80 wheel fitting as £80-£95. */
    if (allLinesFixed(lines)) return t;
    var s = C.estimate_spread;
    if (!s) return t;
    var step = s.round_to || 5;
    var pad = Math.max(s.min || 0, Math.round(t.low * (s.pct || 0)));
    // Capped. On a big job 10% runs away with itself, and a range wider than £50 stops reading
    // as an estimate and starts reading as a refusal to quote.
    if (s.max) pad = Math.min(pad, s.max);
    return { low: t.low, high: Math.ceil((t.low + pad) / step) * step };
  }
  function rangeOf(t, lines) { var r = spread(t, lines); return range(r.low, r.high); }
  function $(s) { return root.querySelector(s); }
  function $$(s) { return [].slice.call(root.querySelectorAll(s)); }
  function title(s) { s = String(s || ''); if (s.length <= 3) return s.toUpperCase(); return s.toLowerCase().replace(/\b[\w']/g, function (c) { return c.toUpperCase(); }); }
  /* The shape of the saved state, taken from the defaults above before anything touches them.
     State is restored by copying every stored key over S, with no check that the two agree. That
     is fine until the widget changes shape - which it does on most deploys - and then a visitor
     whose tab still holds yesterday's state gets a half-populated S and a widget that throws,
     which the customer reads as "Instant quotes are unavailable right now. Please call us."
     Nobody reports that; they just ring, or they don't.

     Deriving the stamp from the keys rather than a hand-bumped number means it invalidates
     itself whenever a field is added or removed, with nothing to remember. */
  var STATE_SHAPE = Object.keys(S).sort().join(',');

  function save() {
    try { sessionStorage.setItem('kq2', JSON.stringify(Object.assign({ __shape: STATE_SHAPE }, S))); sessionStorage.setItem('kq2-page', location.pathname); } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(sessionStorage.getItem('kq2') || 'null');
      if (!s || s.sent) return;
      // Saved by a different version of this widget: start clean rather than merge two shapes.
      // A customer losing a half-filled quote is a small cost; a dead widget is the whole booking.
      if (s.__shape !== STATE_SHAPE) { try { sessionStorage.removeItem('kq2'); } catch (e) {} return; }
      /* 1 Jan 2027 (found testing every service page): answers saved on one price page were restored on ANOTHER — go
         from the bumper page to the servicing page and it opened on "Your price is ready" with an empty job. A different
         page now keeps only the car and who they are, and starts its own questions from the top. */
      var sp = ''; try { sp = sessionStorage.getItem('kq2-page') || ''; } catch (e) {}
      if (sp && sp !== location.pathname) {
        ['vehicle', 'reg', 'model', 'band', 'bandAuto', 'cc', 'ccBand', 'motClass'].forEach(function (k) { if (s[k] != null && s[k] !== '') S[k] = s[k]; });
        if (s.lead && (s.lead.name || s.lead.phone || s.lead.email)) S.lead = { name: s.lead.name || '', phone: s.lead.phone || '', email: s.lead.email || '' };
        return;
      }
      Object.keys(s).forEach(function (k) { if (k !== '__shape') S[k] = s[k]; });
    } catch (e) {}
  }
  /* ---------- one enquiry per customer per day ----------
     The funnel is on every service page and on the landing pages, each with its own flow. The
     same person could send bodywork from the landing page, then wander onto servicing and fill
     it in again, and both arrived as separate leads: two rows for Logan to ring, and two Leads
     for Meta, which makes the cost per lead look half what it is and teaches the campaign to
     chase the wrong people.

     So the funnel remembers, for 24 hours, that this browser already sent something. It does
     not lock anyone out - a second car, or someone else using the same phone, is a real second
     enquiry - it just asks which it is before opening a blank form. Adding to the existing
     enquiry still sends Logan the work; it simply does not raise a second Lead. */
  var SEEN_KEY = 'kith_lead_recent';
  var SEEN_WINDOW = 24 * 60 * 60 * 1000;

  function recentLead() {
    var raw = null;
    try { raw = localStorage.getItem(SEEN_KEY); } catch (e) {}
    if (!raw) return null;
    var r;
    try { r = JSON.parse(raw); } catch (e) { return null; }
    if (!r || typeof r.at !== 'number') return null;
    if (Date.now() - r.at >= SEEN_WINDOW) { forgetLead(); return null; }
    return r;
  }
  function rememberLead(rec) {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(rec)); } catch (e) {}
  }

  /* The reference that stops one customer counting as two.
     A customer fills the funnel in, we have their details, and then they open WhatsApp to send
     a photo - which is exactly what we asked them to do. It arrives as a separate conversation
     with nothing tying it to the quote they just submitted, so the desk sees two enquiries and
     works them twice, and the cost-per-lead arithmetic is wrong in the same direction.

     The message itself carries the reference, so the two can be matched by eye without any
     integration between WhatsApp and the CRM. It survives the browser being closed, because it
     comes out of the same stored record the 24-hour dedupe already keeps. */
  function leadRef() {
    var id = (S.lead && S.lead.id) || '';
    if (!id) {
      var seen = recentLead();
      id = (seen && seen.id) || '';
    }
    if (!id) return '';
    var tail = String(id).replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase();
    return tail ? 'KQ-' + tail : '';
  }

  /* Opens with the reference and says plainly that it is the same enquiry, so whoever picks it
     up knows to find the quote rather than start a new one. */
  function waPrefix() {
    var ref = leadRef();
    return ref ? 'Ref ' + ref + ' — following up on the quote I just sent through.\n' : '';
  }
  function forgetLead() {
    try { localStorage.removeItem(SEEN_KEY); } catch (e) {}
  }

  /* Through analytics.js where it is loaded, not straight to Google. That file is the one place
     that knows every destination an event has to reach - Google, the Meta pixel, and whatever
     comes next - so an event sent past it arrives at one of them and silently misses the rest.
     This widget raises the only events worth paying for (a price shown, details submitted, a slot
     booked), and those were going to Google alone. gtag and the dataLayer remain the fallback for
     a page that loads the widget without analytics.js. */
  function track(n, p) {
    try {
      if (window.kithTrack) return window.kithTrack(n, p || {});
      if (window.gtag) return window.gtag('event', n, p || {});
      (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: n }, p || {}));
    } catch (e) {}
  }

  /* The make, for the main-dealer comparison. "An Audi main dealer" lands where "a main dealer"
     does not, because the reader is picturing the garage they would otherwise be ringing. It
     comes from the reg lookup where there is one, and from what they typed otherwise: the model
     list in the price book is keyed on make and model, so the first word of a known key is the
     make. Falls back to no brand at all rather than guessing wrong. */
  var MAKES = ['AUDI','BMW','MERCEDES-BENZ','MERCEDES','VOLKSWAGEN','VW','FORD','VAUXHALL','TOYOTA',
    'HONDA','NISSAN','HYUNDAI','KIA','PEUGEOT','CITROEN','RENAULT','SEAT','SKODA','FIAT','MAZDA',
    'MINI','VOLVO','LAND ROVER','RANGE ROVER','JAGUAR','LEXUS','PORSCHE','SUZUKI','SUBARU','DACIA',
    'MITSUBISHI','ALFA ROMEO','TESLA','CUPRA','SSANGYONG','ISUZU','JEEP','CHEVROLET','SMART','ABARTH'];

  function vehicleMake() {
    var v = S.vehicle || {};
    var raw = String(v.make || S.model || '').toUpperCase();
    if (!raw) return '';
    for (var i = 0; i < MAKES.length; i++) {
      if (raw.indexOf(MAKES[i]) !== -1) {
        var m = MAKES[i];
        if (m === 'VW') m = 'VOLKSWAGEN';
        if (m === 'MERCEDES') m = 'MERCEDES-BENZ';
        return title(m);
      }
    }
    return '';
  }

  // "An Audi main dealer" / "A Ford main dealer" / "A main dealer" when we do not know.
  function dealerLabel() {
    var mk = vehicleMake();
    if (!mk) return { a: 'A', text: 'main dealer' };
    return { a: /^[AEIOU]/i.test(mk) ? 'An' : 'A', text: mk + ' main dealer' };
  }

  /* Falls back to the plate before it falls back to "your vehicle". On the claim and urgent
     funnels there is no DVLA lookup, so year/make/model are empty and every lead reached the
     desk headed "your vehicle" - which tells an adviser nothing and cannot be searched for. */
  function vehicleName() {
    var v = S.vehicle || {};
    return [v.yearOfManufacture, title(v.make), S.model].filter(Boolean).join(' ')
      || v.registrationNumber || S.reg || (S.lead && S.lead.reg) || 'your vehicle';
  }
  function post(url, body, ms) {
    var ctrl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, ms || 9000);
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl && ctrl.signal })
      .then(function (r) { clearTimeout(t); return r.json().then(function (j) { j._status = r.status; return j; }); })
      .catch(function () { clearTimeout(t); return { _status: 0, error: 'network' }; });
  }
  /* Keep the widget in one place.

     This used to scroll only when the widget had drifted outside a window - top above -40px or
     below 60% of the viewport - and leave it alone otherwise. The effect was that the funnel
     moved for some steps and not others, and since each step is a different height, the card
     appeared to walk down the page as you went through it. Reported as "step two is moving
     down".

     Now every step lands the top of the widget in the same place, so the funnel sits still and
     the next question is always where the last one was. Instant rather than smooth: a smooth
     scroll on each step is the movement being complained about. */
  /* Where the funnel runs.
     ----------------------------------------------------------------------------------------
     The funnel lives in its own section well down the page, so starting it from the hero used
     to mean throwing the reader down there, and then nudging the page on every step after. If
     the page offers a hero slot, the funnel is moved into it the first time it is opened and
     runs in the spot the reader is already looking at - and once it is docked there, nothing
     scrolls at all. Pages with no slot keep the old behaviour. */
  var HOST = document.getElementById('kq-hero-host');

  function docked() { return !!(HOST && HOST.contains(root)); }

  function dock() {
    if (!HOST || docked()) return;
    HOST.appendChild(root);
    HOST.hidden = false;
    var card = document.querySelector('.qcard, .kx-qcard');
    if (card) card.hidden = true;
    var note = document.getElementById('kq-moved');
    if (note) note.hidden = false;
    document.documentElement.classList.add('kq-docked');
  }

  /* Put the funnel where it can be seen. Docking counts as showing it, so there is no scroll. */
  function reveal() {
    dock();
    if (docked()) return;
    reveal();
  }

  /* A URL per step of the funnel, for Meta and Google.
     ------------------------------------------------------------------------------------------
     Logan, 16 Dec 2026: "for each section of the landing page funnel 1-4 I want a separate url
     so I can track."
       /quote/1-your-car   /quote/2-the-work   /quote/3-details   /quote/4-your-price   /lead

     The number and the name come from shownSteps() and STEP_LABEL - the same two things that
     draw the bar at the top of the card - so the URL can never say step 3 while the customer is
     looking at step 2. Flows with their own shape get their own paths from the same source: a
     claim's middle step is "what happened", so its URL is too.

     Only the recording is a URL; the address bar is swapped and restored in a single instant.
     analytics.js explains why, and what that means for checking it. */
  function stepUrl(step) {
    var shown = shownSteps();
    var key = step === 'options' || step === 'photos' ? 'build' : step === 'qualify' ? 'details' : step;
    var n = shown.indexOf(key);
    if (n < 0) return '';
    var name = (S.flow === 'accident' && key === 'build') ? 'What happened' : STEP_LABEL[key];
    if (!name) return '';
    return '/quote/' + (n + 1) + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  var URL_SEEN = {};
  function stepPing(step) {
    /* Once per step per visit. Stepping back and forward over the same screen is one visitor
       looking around, not two page views, and counting it twice would quietly inflate every
       drop-off rate in the report this exists to produce. */
    var path = stepUrl(step);
    if (!path || URL_SEEN[path] || !window.kithUrlPing) return;
    URL_SEEN[path] = true;
    window.kithUrlPing(path);
  }
  /* Step 1 fires on first contact, not when the card appears. The funnel sits on 762 pages, so
     pinging it on render would make "step 1" mean "any page view of the site at all" and drown
     the drop-off report this exists to produce. Touching the card is the first thing only an
     interested customer does, and it is the honest top of this funnel. */
  function stepPingArm(el) {
    if (!el || el.kqArmed) return;
    el.kqArmed = true;
    var once = function () {
      el.removeEventListener('input', once, true);
      el.removeEventListener('pointerdown', once, true);
      stepPing(S.step);
    };
    el.addEventListener('input', once, true);
    el.addEventListener('pointerdown', once, true);
  }

  /* Raises the one conversion event. Called from go() on the price screen and the confirmation,
     and from the "price matters more" route, which leaves for the film without passing either -
     until 16 Dec 2026 those customers sent their details and Meta was never told.
     Remembers the flow rather than true/false: bodywork and starlight are separate campaigns, and
     somebody who finishes both is a conversion for each. */
  function funnelDone() {
    if (!S.flow || S.doneFired === S.flow) return;
    if (!(S.sent || S.netSent || S.qualSent || !qualifyNeeded())) return;
    S.doneFired = S.flow;
    track('quote_complete', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
  }

  function go(step) {
    /* The end of the funnel, counted once.
       -------------------------------------------------------------------------------------
       Logan, 15 Dec: "once it goes through the whole sales funnel it should come as a URL, /lead."
       The estimate screen is that end: the details are in, the lead has gone to the desk, and the
       customer is looking at their price. Everything before it - the reg, the panels, the photos,
       the three detail fields - is a step inside the funnel, not a conversion. This is the only
       event that raises Meta's Lead, and the flag means a Back and forward again does not raise a
       second one even before analytics.js dedupes it.
       'done' counts too: an urgent recovery and a claim have no price screen, so for those the
       confirmation IS the end. A booking lands there as well and already fires quote_booked -
       harmless, because Meta is told once either way. */
    stepPing(step);
    if (step === 'estimate' || step === 'done') funnelDone();
    /* Hold the page still across a step change.
       -------------------------------------------------------------------------------------
       Logan, 6 Dec: "after the panel bit the page jumped down and I had to scroll up."
       Nothing in this file was scrolling - no scrollTo fired at all. The browser moves the
       page itself when a tall step is replaced by a short one, and on the landing pages it
       was lurching 912px down, landing the customer below the form they had just asked for.

       So the funnel stops reasoning about it and simply asserts the scroll position it had.
       Twice: once on the next frame, and once a beat later, because the move was happening
       after the first frame had already been painted. Cheap, and it cannot be argued with.

       It only asserts while the funnel is on screen. Somebody arriving from the film on #book,
       or tapping a docked bar from halfway down the page, still gets brought to it. */
    var was = window.pageYOffset;
    var r0 = root.getBoundingClientRect();
    var visible = r0.bottom > 0 && r0.top < window.innerHeight;
    /* Holding the scroll is only right while the customer can still see the START of the
       funnel. Logan, 6 Dec 2026, on the photo step: "when I press next I see this and then
       have to scroll up again."
       He was reading the bottom of a tall step - the Back button and the opt-out link - when he
       pressed Next. The funnel counted as visible, so the position was held, and the next step
       rendered above where he was looking: he landed on its last two lines with the rest of the
       landing page below, and had to scroll back up to find the question he had just been
       asked. Held position only makes sense when the top is already on screen. When it is not,
       the step change is exactly the moment to bring him back to it. */
    var topShowing = r0.top >= -4 && r0.top < window.innerHeight * 0.5;
    S.step = step; save(); render();

    /* Logan, 14 Dec 2026: "each page on the sales funnel keeps shifting the page - like it
       doesn't stay in one place."
       -------------------------------------------------------------------------------------
       Holding the scroll position was the wrong instrument. It works, but it lets go the
       instant anybody touches the page - and on a phone the card runs to 1,094px against an
       844px screen, so touching the page is not optional, they have to scroll to read the
       question. By the second step the hold has already released and every step after that
       lands wherever the last one left off. Measured on christmas-bodywork: the card swings
       between 694px and 1,094px, so the ground moves 400px under them between steps.
       So each step now starts in the same place: the top of the card, just under the header.
       That is what a multi-step form is supposed to do, and it is the only thing that survives
       the customer scrolling. The hold stays for the second render - the one the pricing call
       triggers that nobody pressed a button for. */
    void topShowing; void visible;
    {
      /* Docked in a hero or standing in the page, the rule is the same - the step they were
         just given should start at the top of the screen. The only case worth leaving alone is
         when it already does, which is most desktop presses, where the whole card fits and
         scrolling anything would just twitch. */
      var rNow = root.getBoundingClientRect();
      if (rNow.top >= -4 && rNow.top < window.innerHeight * 0.25) { void was; return; }
      // Deliberate move: suspend the hold, place the funnel, then let it resume.
      HOLD_OFF = true; HOLD_Y = null;
      /* Two frames, not one. The step renders, and the card's height settles on the frame
         after that - placing it on the first frame lands tens of pixels out, and the steps
         stop starting in the same place, which is the whole point of doing this. */
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        var header = document.querySelector('header');
        var offset = (header ? header.getBoundingClientRect().height : 0) + 12;
        var box = root.getBoundingClientRect();
        var target = Math.max(0, box.top + window.pageYOffset - offset);
        /* Already there: do not scroll at all, or a desktop where the whole card fits would
           twitch on every button press. */
        if (Math.abs(window.pageYOffset - target) > 2) {
          window.scrollTo({ top: target, behavior: 'auto' });
        }
        HOLD_OFF = false;
      }); });
      return;
    }
    /* On-screen step change: render() has already taken the hold, and `was` is only kept so
       the intent of this branch stays readable. Nothing else to do. */
    void was;
  }
  function chips(items, current, act) {
    return items.map(function (i) {
      return '<button type="button" class="kq-pill' + (String(i.id) === String(current) ? ' on' : '') + '" data-act="' + act + '" data-v="' + esc(i.id) + '">' + esc(i.label) + '</button>';
    }).join('');
  }

  /* ---------- progress ---------- */
  function progress() {
    var urgent = callbackFlow();
    /* A page that declares its own service never asks which service it is - the bodywork
       landing page sends you straight from the reg to the panels. The bar was still carrying
       "2 Service" anyway, so six steps were shown on a journey of five and the customer saw a
       step go by without ever answering it, which reads as something skipped or missed rather
       than something not needed. It is dropped on those pages, and comes back the moment
       somebody uses Back to reach the chooser themselves. */
    /* One definition of which steps this flow has, shared with prevStep, so the bar and the Back
       button can never disagree about where the customer is. */
    var shown = shownSteps();
    // "How you want it done" is a second page of the same step, not a sixth dot on the bar: the
    // customer is still answering "the work", and a bar that grows mid-flow reads as going backwards.
    // "Two last things" is the back half of the details step, not a seventh dot. The customer is
    // still finishing their enquiry, and the price step after it is the one they are counting to.
    var i = shown.indexOf(S.step === 'options' ? 'build' : S.step === 'qualify' ? 'details' : S.step === 'photos' ? 'build' : S.step);
    if (S.step === 'done') i = shown.length;
    // On a claim the middle step is not "the work" - there is no work priced yet, there is an
    // incident being taken down.
    var label = function (s) { return (S.flow === 'accident' && s === 'build') ? 'What happened' : STEP_LABEL[s]; };
    return '<ol class="kq-steps">' + shown.map(function (s, n) {
      return '<li class="' + (n < i ? 'done' : n === i ? 'on' : '') + '"><span>' + (n + 1) + '</span>' + label(s) + '</li>';
    }).join('') + '</ol>';
  }

  /* ---------- step: choose a service ---------- */
  function viewFlow() {
    var v = S.vehicle || {};
    // Name the car back to them. They have just typed the reg and this is the step that confirms
    // we found the right vehicle, so the choice is made against a car rather than in the abstract.
    var car = (!S.manual && v.make)
      ? '<div class="kq-car kq-car-sm"><div class="kq-car-plate">' + esc(v.registrationNumber || S.reg) + '</div><div><strong>' +
        esc([v.yearOfManufacture, title(v.make)].filter(Boolean).join(' ')) + '</strong><span>' +
        esc([v.engineCapacity ? v.engineCapacity + 'cc' : '', title(v.fuelType), title(v.colour)].filter(Boolean).join(' · ')) + '</span></div></div>'
      : '';
    var sel = S.flow || S.suggest;
    return '<h2 class="kq-h">What does it need?</h2>' + car +
      '<p class="kq-help">Pick one to get started. You can add more once we have priced the first.</p>' +
      '<div class="kq-picks">' + Object.keys(FLOWS).map(function (f) {
        return '<button type="button" class="kq-pick' + (sel === f ? ' on' : '') + '" data-act="flow" data-v="' + f + '"><b>' +
          esc(FLOWS[f].label) + '</b><small>' + esc(FLOWS[f].sub) + '</small></button>';
      }).join('') + '</div>' +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="car">Back</button></div>';
  }

  /* ---------- step: accident management ---------- */
  function viewAccident() {
    var a = S.acc;
    function row(label, key, opts) {
      return '<label class="kq-label">' + label + '</label><div class="kq-pills">' + opts.map(function (o) {
        return '<button type="button" class="kq-pill' + (a[key] === o[0] ? ' on' : '') +
          '" data-act="acc" data-v="' + key + ':' + o[0] + '">' + esc(o[1]) + '</button>';
      }).join('') + '</div>';
    }
    /* A claim is not quoted, so this screen says what it costs instead of what it costs.
       Whose fault it was decides everything that follows, and it is the one thing we cannot
       work out for them - so it is the one question, and then we want the phone number.
       Drivable, replacement car and whether they have told their insurer were three more taps
       standing between a person who has just been hit and somebody ringing them back; they are
       quicker asked on the call, by someone who can act on the answer. */
    var mine = a.fault === 'mine';
    /* The cost line is a claim about non-fault claims, so it is not left standing over someone
       who has just told us they are not sure yet. Unasked it is a question; answered it has to
       match the answer. */
    var h = '<h2 class="kq-h">' +
        (mine ? 'We&rsquo;ll price the repair for you'
         : a.fault === 'unsure' ? 'Let&rsquo;s find out where you stand'
         : 'Not your fault? There&rsquo;s nothing for you to pay') + '</h2>' +
      '<p class="kq-help">' +
      (mine
        ? 'An at-fault claim is a different thing, and we will be straight with you about it on the call. ' +
          'We can also just quote you for the repair &mdash; often the better answer on a smaller job than ' +
          'claiming and losing your no-claims.'
        : (a.fault === 'unsure'
          ? 'If it turns out the other driver was at fault, the costs go to their insurer rather than to ' +
            'you &mdash; which is why there is no price on this screen. Our claims partner is the regulated ' +
            'firm and confirms what applies once they have the facts.'
          : 'When the other driver&rsquo;s insurer accepts liability the costs go to them rather than to you, ' +
            'which is why there is no price on this screen. Our claims partner is the regulated firm and ' +
            'confirms what applies once they have the facts.')) +
      '</p>' +
      row('Whose fault was it?', 'fault', [['theirs', 'Not my fault'], ['mine', 'My fault'], ['unsure', 'Not sure yet']]);

    if (a.fault === 'theirs') {
      h += '<p class="kq-note">On a non-fault claim a like-for-like replacement vehicle and your excess ' +
        'are usually recoverable from the other side. Nobody can promise either before the facts are ' +
        'known, but both get missed if nobody asks for them. ' +
        '<a href="/non-fault-accident-what-to-do" target="_blank" rel="noopener">What to do next</a>.</p>';
    }
    if (mine) {
      h += '<p class="kq-note">Want a price for the repair instead? ' +
        '<button type="button" class="kq-link" data-act="flow" data-v="bodywork">Get a bodywork quote</button>.</p>';
    }
    if (a.fault === 'unsure') {
      h += '<p class="kq-note">That is normal, and it does not hold anything up. Liability is settled ' +
        'between the insurers on the facts, not by what either driver thought at the scene.</p>';
    }
    /* Kept out of the opening paragraph, which was five lines deep in a hero card before anyone
       had been asked anything. It is a selling point, not a preamble, so it sits where it is
       read after the decision rather than in front of it. */
    h += '<p class="kq-small">We are on no insurer&rsquo;s panel &mdash; which is exactly why you can ' +
      'choose who repairs the car, rather than being sent where they send you.</p>';
    var ready = !!a.fault;
    return h + nav('flow', 'to-details', ready ? 'Next: your number' : 'Pick one above', !ready);
  }

  /* ---------- step: the car ---------- */
  function viewCar() {
    /* Only over a blank first step. Someone mid-funnel keeps their answers; this is for the
       person who has already sent us something today and has landed back on step one. */
    var seen = (!S.addTo && !S.reg && !S.vehicle && !S.manual && !(S.lines && S.lines.length))
      ? recentLead() : null;
    if (seen) {
      /* Logan, 6 Dec: "never let one reg number that has already come through the landing page
         go and enter another job. If they want other services, tell them to reach us on our
         website. It is so we don't get double entries on Meta."

         The "Add another job to it" button came off. It was built to keep a second job on the
         same reference rather than raising a second lead, which it did - but it still sends a
         second enquiry through this funnel for a car already on the board, and from an advert
         that is a second conversion against one customer. Meta then optimises towards whatever
         produced the duplicate.

         So the funnel stops here for that car. Not a dead end: a person is already coming, and
         anything else they want is one message away on a route that does not count as a new
         lead from the advert. "It's a different car" stays, because it is a different car -
         somebody with two on the drive is two jobs, and refusing that would cost real work. */
      var waMsg = 'Hi KITH' + (seen.reg ? ' - about ' + seen.reg : '') +
        '. I have already sent an enquiry through and I would like to ask about something else.';
      return '<h2 class="kq-h">You&rsquo;re already with us</h2>' +
        '<p class="kq-note">We have your ' + esc(seen.service || 'enquiry') +
          (seen.name ? ' under ' + esc(seen.name) : '') +
          (seen.reg ? ' for ' + esc(seen.reg) : '') +
        '. Someone will be in touch &mdash; there is no need to send it twice, and sending it ' +
        'again puts the same car on our board twice.</p>' +
        '<p class="kq-help">Want something else doing to it as well? Tell whoever rings you, or ' +
        'message us and we will add it to the job you already have.</p>' +
        '<div class="kq-nav-wrap">' +
          '<a class="kq-btn kq-btn-main" href="tel:' + PHONE_TEL + '">Call ' + PHONE + '</a>' +
        '</div>' +
        '<p class="kq-small kq-change"><button type="button" class="kq-link-btn" data-act="lead-new">' +
        'It&rsquo;s a different car</button></p>';
    }
    var v = S.vehicle || {}, found = !S.manual && v.make;
    /* The heading asks for the reg and says what you get back for it. "Which car is it?" asked
       the customer to do something without telling them why, on the one step the whole funnel
       depends on. Once the car is known the heading goes back to naming the step, because by
       then the price has been promised and the question is whether we got the car right. */
    /* The heading names the service they picked. Someone who taps "Bodywork & paint" in the hero
       and then reads "Enter your reg for a price" has no confirmation that the tap did anything,
       and the funnel looks identical whichever of the three they chose. Naming the service is
       the receipt for the tap. */
    /* 29 Dec 2026: the MOT, exhaust and repairs pages said "for a servicing price" — name each page's own service. */
    function pageRegH() {
      var ds = (root && root.dataset) || {};
      if (S.flow !== 'mechanical') return '';
      if (ds.motFunnel) return 'Enter your reg for an MOT price';
      if (ds.exhaust) return 'Enter your reg for an exhaust price';
      if (ds.repairs) return 'Enter your reg for a repair price';
      return '';
    }
    var REG_H = {
      bodywork:   'Enter your reg for a bodywork quote',
      mechanical: 'Enter your reg for a servicing price',
      tyres:      'Enter your reg for a tyre price',
      tuning:     'Enter your reg for a tuning price',
      recovery:   'Enter your reg and we&rsquo;ll come to you'
    };
    var REG_SUB = {
      bodywork:   'Bumpers, panels, dents, scratches and paint.',
      mechanical: 'Servicing, MOT, brakes and the quick jobs.',
      tyres:      'Priced by your tyre size.',
      tuning:     'Remaps, lowering and wheels.',
      recovery:   'Tell us where the car is and we&rsquo;ll come out.'
    };
    var heading = found ? (S.flow === 'tyres' ? 'Which car are the tyres for?' : 'Which car is it?')
      : S.manual ? 'Tell us about the car'
      : (pageRegH() || REG_H[S.flow] || 'Enter your reg for a price');
    var h = '<h2 class="kq-h">' + heading + '</h2>';
    if (!found && !S.manual) {
      /* The site stopped promising a price in seconds on 22 Nov, because details now come
         before the price. This label was the last place still promising it, and it sat on
         the first step of every funnel on the site. */
      return h + '<form class="kq-reg" novalidate><label class="kq-label" for="kq-plate">' +
        (REG_SUB[S.flow] ? REG_SUB[S.flow] + ' A couple of minutes &mdash; no obligation' : 'A couple of minutes &mdash; no obligation') + '</label>' +
        '<div class="kq-plate"><span class="kq-gb">UK</span><input id="kq-plate" name="reg" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AB12 CDE" value="' + esc(S.reg) + '"/></div>' +
        /* With a campaign running, the discount belongs on the button people actually press.
           "Get my price" and "Get my 30% off price" ask for the same tap; only one of them
           says what they get for it. */
        /* A page can name this button itself with data-cta on #kq, for a landing page whose
           whole job is this one tap and whose wording is set by the ad that sent them. */
        '<button class="kq-btn kq-btn-main" type="submit">' +
          (function () {
            var own = root && root.dataset ? root.dataset.cta : '';
            if (own) return esc(own);
            var pr = promoOn();
            return pr && pr.percent ? 'Get my ' + pr.percent + '% off price' : 'Get my price';
          })() +
        '</button>' +
        '<p class="kq-help">We look up the make, engine, fuel and MOT date. <button type="button" class="kq-link" data-act="manual">No reg to hand?</button></p>' +
        '<p class="kq-err" role="alert" hidden></p></form>';
    }
    if (found) {
      var ulez = E.ulezLikely(v), mot = motDate(v);
      var days = motDays(v);
      h += '<div class="kq-car"><div class="kq-car-plate">' + esc(v.registrationNumber || S.reg) + '</div><div><strong>' +
        esc([v.yearOfManufacture, title(v.make)].filter(Boolean).join(' ')) + '</strong><span>' +
        esc([v.engineCapacity ? v.engineCapacity + 'cc' : '', title(v.fuelType), title(v.colour)].filter(Boolean).join(' · ')) + '</span></div></div>' +
        '<ul class="kq-facts">' +
        (mot ? '<li class="' + (days < 45 ? 'warn' : '') + '">' + motPhrase(v) + '</li>' : '') +
        // The nudge used to appear only on the mechanical flow, so someone booking bodywork with
        // three weeks of MOT left was told the date and then nothing. Offer it in every flow:
        // on mechanical it adds the job, elsewhere it flags it for the call.
        (mot && days < 45
          ? (S.flow === 'mechanical'
              ? (S.mech.indexOf('mot') === -1 ? '<li class="kq-add"><button type="button" class="kq-link" data-act="add-mot">+ Add the MOT (' + money(E.priceJob(C, 'mot', S.band).low) + ')</button></li>' : '')
              : '<li class="kq-add"><button type="button" class="kq-link" data-act="flag-mot"' + (S.wantMot ? ' disabled' : '') + '>' + (S.wantMot ? '✓ We&rsquo;ll sort the MOT at the same visit' : '+ Do the MOT at the same visit (' + money(E.priceJob(C, 'mot', S.band).low) + ')') + '</button></li>')
          : '') +
        (ulez === true ? '<li>Likely ULEZ compliant</li>' : ulez === false ? '<li class="warn">Likely not ULEZ compliant · <a href="https://tfl.gov.uk/modes/driving/check-your-vehicle/" target="_blank" rel="noopener">check with TfL</a></li>' : '') +
        '</ul><label class="kq-label" for="kq-model">Model <span class="kq-opt">(optional, sharpens the price)</span></label>' +
        '<input class="kq-input" id="kq-model" maxlength="40" placeholder="e.g. 320d, Focus 1.0 EcoBoost" value="' + esc(S.model) + '"/>';
    } else {
      h += '<p class="kq-note">' + (S.reg ? 'We couldn’t check that reg just now — tell us about the car and we’ll price it from that.' : 'Tell us about the car.') + '</p><div class="kq-row">' +
        '<div><label class="kq-label" for="kq-make">Make &amp; model</label><input class="kq-input" id="kq-make" maxlength="40" placeholder="e.g. Ford Focus" value="' + esc([v.make, S.model].filter(Boolean).join(' ')) + '"/></div>' +
        '<div><label class="kq-label" for="kq-year">Year</label><input class="kq-input" id="kq-year" inputmode="numeric" maxlength="4" placeholder="2016" value="' + esc(v.yearOfManufacture || '') + '"/></div></div>';
    }
    h += '<div class="kq-size">' + viewSize(found) + '</div>';
    // The car step is now the first step, so Back has nowhere to go. It does the thing someone
    // actually wants here instead: clear the car and let them type the plate again, which is
    // what you need when the lookup returned the wrong vehicle or you mistyped it.
    return h + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="recar">' +
      (found ? 'Not my car' : 'Use a registration') + '</button>' +
      '<button type="button" class="kq-btn kq-btn-main" data-act="to-build">Next</button></div>';
  }
  /* The size band decides the labour time, but a customer has no reason to know whether their car counts as
     an estate. So we work it out — from the DVLA record when we have one, otherwise from the make and model
     they typed — and only ask when we genuinely can't tell. They can always correct it. */
  /* What the price is made of, and what the job covers. Folded away by default so the estimate
     still reads as a price rather than an invoice, but there for anyone who wants to check it. */
  /* What a service actually buys, listed on the estimate rather than only on the page that sold
     it. A customer reading "£247" with nothing under it has to take the number on trust; the same
     number above a list of eight jobs is obviously a fair one. It also means the promise and the
     price are read together, which is how the cabin-filter mix-up got as far as it did. */
  function includesFor(l) {
    var job = E.findJob(C, l.id);
    var items = job && job.includes;
    if (!items || !items.length) return '';
    return '<details class="kq-incl"><summary>What&rsquo;s included</summary><ul>' +
      items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') +
      '</ul></details>';
  }

  function breakdown(l) {
    // A service shows its working the same way a repair does, from the rate card's own figures.
    if (typeof l.low === 'number' && l.rateIncVat && l.hoursCharged) {
      var v = isFinite(Number(C.vat_rate)) ? Number(C.vat_rate) : 0.2;
      var ex = Math.round((l.rateIncVat / (1 + v)) * 100) / 100;
      var r = ['<li><span>Labour</span><em>' + l.hoursCharged + ' hrs at ' + money(ex) + ' an hour plus VAT</em></li>'];
      if (l.litres) r.push('<li><span>Oil</span><em>' + l.litres + ' litres' +
        (l.oil === 'specialist' ? ', ' + esc(C.servicing.oil.specialist_brand) + ' specialist' : '') + '</em></li>');
      if (l.dealer) { var sd = dealerLabel(); r.push('<li><span>' + esc(sd.a + ' ' + sd.text) +
        ', same service</span><em>around ' + money(l.dealer) + '</em></li>'); }
      return '<details class="kq-breakdown"><summary>How this is worked out</summary><ul>' + r.join('') + '</ul></details>';
    }
    if (typeof l.low !== 'number' || !l.hours || !l.rate) return '';
    // Hours as charged, which is the book time times the multiplier - that is what the price is
    // built from, so this is the figure that reconciles with it.
    var m = l.multiplier || 1;
    var round1 = function (x) { return Math.round(x * m * 10) / 10; };
    var lo = round1(l.hours[0]), hi = round1(l.hours[1]);
    var hrs = lo === hi ? lo + ' hrs' : lo + '–' + hi + ' hrs';
    // KITH quote the rate ex VAT, the way the workshop says it: "£50 an hour plus VAT".
    var vat = isFinite(Number(C.vat_rate)) ? Number(C.vat_rate) : 0.2;
    var exRate = Math.round((l.rate / (1 + vat)) * 100) / 100;
    var rows = ['<li><span>Labour</span><em>' + hrs + ' at ' + money(exRate) + ' an hour plus VAT</em></li>'];
    if (l.parts && (l.parts[0] || l.parts[1])) {
      /* "Parts and oil" was hardcoded, so a brake job listed oil it does not use - and a customer
         reading a breakdown line by line is exactly the one who notices. None of the 33 repair
         jobs in the catalogue involve oil today, but the test is on the job rather than a flat
         rename, so one that does will still say so. */
      var oily = /\boils?\b|\bfluid\b/i.test([l.name || '', (l.includes || []).join(' ')].join(' '));
      rows.push('<li><span>' + (oily ? 'Parts and oil' : 'Parts') + '</span><em>' + range(l.parts[0], l.parts[1]) + '</em></li>');
    }
    if (l.dealer) { var dl = dealerLabel(); rows.push('<li><span>' + esc(dl.a + ' ' + dl.text) + ', same job</span><em>around ' + money(l.dealer) + '</em></li>'); }
    var items = (l.includes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    return '<details class="kq-break"><summary>' + (l.includes ? 'What’s included' : 'How this is worked out') + '</summary>' +
      (items ? '<ul class="kq-inc">' + items + '</ul>' : '') +
      '<ul class="kq-calc">' + rows.join('') + '</ul></details>';
  }

  function viewSize(found) {
    var known = found || S.bandAuto;
    if (known && !S.bandOpen) {
      return '<p class="kq-note kq-sized">Priced as a <b>' + esc(C.bands[S.band].label).toLowerCase() + '</b>. ' +
        '<button type="button" class="kq-link" data-act="band-open">Not right?</button></p>';
    }
    return '<fieldset class="kq-bands"><legend class="kq-label">' +
      (known ? 'Pick the closest' : 'Which is closest? <span class="kq-opt">(so we can price the labour)</span>') + '</legend>' +
      Object.keys(C.bands).map(function (b) {
        return '<label class="kq-chip' + (S.band === b ? ' on' : '') + '"><input type="radio" name="band" value="' + b + '"' +
          (S.band === b ? ' checked' : '') + '/><b>' + esc(C.bands[b].label) + '</b><small>' + esc(C.bands[b].hint) + '</small></label>';
      }).join('') + '</fieldset>';
  }
  function readCar() {
    var m = $('#kq-model'), mk = $('#kq-make'), yr = $('#kq-year');
    if (m) S.model = m.value.trim();
    if (mk) {
      var parts = mk.value.trim().split(' ');
      S.vehicle = Object.assign({}, S.vehicle || {}, { make: parts[0] || '', yearOfManufacture: yr && Number(yr.value) || undefined });
      S.model = parts.slice(1).join(' ');
    }
  }

  /* ---------- step: build (per flow) ---------- */
  function viewBuild() {
    if (S.flow === 'accident') return viewAccident();
    if (S.flow === 'recovery') return viewRecovery();
    if (S.flow === 'tyres') return viewTyres();
    if (S.flow === 'bodywork') return viewBody();
    if (S.flow === 'tuning') return viewTune();
    if (S.flow === 'starlight') return viewStarlight();
    return viewMech();
  }

  /* Recovery: what happened, where the car is, and whether it needs someone now. Price is a fixed band,
     so the customer sees the figure before they ring rather than after. */
  /* 27 Dec 2026: one place works out the recovery price (drop-off anywhere, skates) for both the page and the total. */
  function recJob() {
    var R = C.recovery, rec = S.rec, sit = R.situations.filter(function (s) { return s.id === rec.what; })[0];
    var towing = sit && sit.mode !== 'roadside';
    var jobWhere = rec.where;
    if (towing && rec.dest === 'else') jobWhere = rec.destPc && rec.destPc.state === 'ok' && rec.car ? { miles: E.milesFrom(C, rec.destPc.lat, rec.destPc.lon, rec.car), label: (rec.car.label || '') + ' \u2192 ' + rec.destPc.label } : null;
    var truck = sit && sit.mode === 'recovery';
    var line = rec.what && jobWhere && (!towing || rec.dest) && (!truck || rec.roll) ? E.recoveryLine(C, rec.what, jobWhere) : null;
    /* 27 Dec 2026 (Logan): +£100 if the car won't roll and we have to use skates. */
    var SK = (R.customer_rule || {}).skates || 0;
    if (line && truck && line.kind === 'fixed' && SK && rec.roll !== 'yes') {
      line = Object.assign({}, line, { low: line.low + SK, high: line.high + SK, label: '\u00a3' + (line.low + SK) + ' fixed',
        note: line.note + ' Includes \u00a3' + SK + ' for skates' + (rec.roll === 'unsure' ? ' \u2014 taken off if the wheels turn when we get there.' : ' because the wheels won\u2019t turn.') });
    }
    return { towing: towing, truck: truck, line: line };
  }
  function viewRecovery() {
    var R = C.recovery, rec = S.rec;
    var sit = R.situations.filter(function (s) { return s.id === rec.what; })[0];
    var rj = recJob(), towing = rj.towing, truck = rj.truck, line = rj.line;
    /* 27 Dec 2026 (Logan): one question at a time — what's happened → where is it → price, £50 deposit, when. */
    if (!rec.what) {
      return '<h2 class="kq-h">What\u2019s happened?</h2><div class="kq-picks kq-picks-sm">' + R.situations.map(function (s) {
        return '<button type="button" class="kq-pick" data-act="rwhat" data-v="' + s.id + '"><b>' + esc(s.label) + '</b><small>' + esc(s.sub) + '</small></button>'; }).join('') + '</div>' +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="' + (pageOwnsFlow() ? 'car' : 'flow') + '">Back</button></div>';
    }
    var h = '<h2 class="kq-h">' + (line ? 'Your price' : 'Where is the car?') + '</h2><p class="kq-help">' + esc(sit ? sit.label : '') + ' \u00b7 <a href="#" data-act="rwhat" data-v="">change</a></p><div style="display:none">' +
      '<div class="kq-picks kq-picks-sm">' + R.situations.map(function (s) {
        return '<button type="button" class="kq-pick' + (rec.what === s.id ? ' on' : '') + '" data-act="rwhat" data-v="' + s.id + '"><b>' + esc(s.label) + '</b><small>' + esc(s.sub) + '</small></button>';
      }).join('') + '</div></div>';
    if (rec.what && !line && !(towing && rec.where && rec.dest)) {
      // A postcode gives a real distance, which is what the price is actually based on. The area
      // buttons stay underneath for anyone who doesn't know the postcode they're standing in —
      // broken down on a slip road, that is most people.
      var pc = rec.pc || {};
      h += '<label class="kq-label" for="kq-pc">Where is the car?</label>' +
        '<div class="kq-pcrow">' +
        '<input id="kq-pc" class="kq-pcinput" type="text" inputmode="text" autocomplete="postal-code" ' +
        'placeholder="Postcode, e.g. CR0 2RF" value="' + esc(pc.typed || '') + '"/>' +
        '<button type="button" class="kq-pcbtn" data-act="rpc">Work out my price</button></div>';
      if (pc.state === 'busy') h += '<p class="kq-pcout">Measuring the distance…</p>';
      else if (pc.state === 'bad') h += '<p class="kq-pcout kq-pcbad">We couldn’t find that postcode. Check it and try again.</p>';
      else if (pc.state === 'off') h += '<p class="kq-pcout kq-pcbad">The postcode lookup isn’t responding. Pick the nearest area below and we’ll confirm on the call.</p>';
      else if (pc.state === 'ok') h += '<p class="kq-pcout kq-pcok"><b>' + esc(pc.label) + '</b> — ' +
        (pc.miles < 1 ? 'under a mile' : 'about ' + pc.miles.toFixed(1) + ' miles') + ' by road from the workshop.</p>';
      /* 29 Dec 2026 (Logan): "forget the nearest area bit" — postcode only. The area list comes back
         only if the postcode lookup itself is down, so nobody is stuck with no way on. */
      if (pc.state === 'off') h += '<div class="kq-pills">' +
        R.areas.map(function (a) {
          var on = typeof rec.where === 'string' && rec.where === a.id;
          return '<button type="button" class="kq-pill' + (on ? ' on' : '') + '" data-act="rwhere" data-v="' + a.id + '">' + esc(a.label) + '</button>';
        }).join('') + '</div>';
    }
    if (truck && rec.where && rec.dest && (rec.dest === 'kith' || (rec.destPc && rec.destPc.state === 'ok')) && !rec.roll) {
      h += '<label class="kq-label" style="margin-top:14px">Will the wheels roll?</label><p class="kq-help">In neutral, with the handbrake off, can the car be pushed and steered?</p><div class="kq-pills">' +
        '<button type="button" class="kq-pill" data-act="rroll" data-v="yes">Yes, it rolls</button>' +
        '<button type="button" class="kq-pill" data-act="rroll" data-v="no">No \u2014 wheels locked or won\u2019t steer</button>' +
        '<button type="button" class="kq-pill" data-act="rroll" data-v="unsure">Not sure</button></div>';
    }
    if (towing && rec.where && !line) {
      h += '<label class="kq-label" style="margin-top:14px">Where\u2019s it going?</label><div class="kq-pills">' +
        '<button type="button" class="kq-pill' + (rec.dest === 'kith' ? ' on' : '') + '" data-act="rdest" data-v="kith">Our workshop in Hackbridge</button>' +
        '<button type="button" class="kq-pill' + (rec.dest === 'else' ? ' on' : '') + '" data-act="rdest" data-v="else">Somewhere else</button></div>';
      if (rec.dest === 'else') {
        var dp = rec.destPc || {};
        h += (rec.car ? '' : '<p class="kq-pcout kq-pcbad">Put the car\u2019s postcode in above so we can measure the trip.</p>') +
          '<div class="kq-pcrow"><input id="kq-destpc" class="kq-pcinput" type="text" autocomplete="off" placeholder="Drop-off postcode" value="' + esc(dp.typed || '') + '"/>' +
          '<button type="button" class="kq-pcbtn" data-act="rdestpc">Work out my price</button></div>' +
          (dp.state === 'busy' ? '<p class="kq-pcout">Measuring the trip\u2026</p>' : dp.state === 'bad' ? '<p class="kq-pcout kq-pcbad">We couldn\u2019t find that postcode \u2014 check it and try again.</p>' : dp.state === 'off' ? '<p class="kq-pcout kq-pcbad">The postcode lookup isn\u2019t responding \u2014 try again in a moment.</p>' : '');
      }
    }
    if (line) {
      h += '<div class="kq-recprice">' + (line.kind === 'fixed'
        ? '<b>' + money(line.low) + '</b><span>' + esc(line.note) + '</span>'
        : '<b>We price this one on the phone</b><span>' + esc(line.note) + '</span>') + '</div>' +
        '<p class="kq-help" style="margin-top:6px"><a href="#" data-act="rwhere" data-v="">Change where the car is</a>' + (towing ? ' \u00b7 <a href="#" data-act="rdest" data-v="">Change drop-off</a>' : '') + (towing && rec.dest === 'else' && rec.destPc ? ' \u00b7 to ' + esc(rec.destPc.label) : '') + '</p>' +
        '<label class="kq-label">When do you need us?</label><div class="kq-pills">' +
        '<button type="button" class="kq-pill' + (rec.when === 'now' ? ' on' : '') + '" data-act="rwhen" data-v="now">Right now</button>' +
        '<button type="button" class="kq-pill' + (rec.when === 'book' ? ' on' : '') + '" data-act="rwhen" data-v="book">Book a time</button></div>' +
        (rec.when === 'now' ? '<p class="kq-note">We will take your details and ring you straight back. Stay with the car if it is safe to, and put your hazards on.</p>' : '');
    }
    return h + nav('flow', 'to-estimate', line ? 'Continue' : 'Tell us where the car is', !line);
  }

  /* Postcode -> distance -> price. postcodes.io is the Ordnance Survey's open postcode data, free
     and keyless, so there is nothing to break when a key expires. If it is unreachable the area
     buttons still price the job, which is why they stay on the page. */
  function lookupDest() {
    var box = $('#kq-destpc'); if (!box) return;
    var typed = box.value.trim(), pc = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (pc.length < 5 || pc.length > 7) { S.rec.destPc = { typed: typed, state: 'bad' }; save(); render(); return; }
    S.rec.destPc = { typed: typed, state: 'busy' }; save(); render();
    fetch('https://api.postcodes.io/postcodes/' + encodeURIComponent(pc)).then(function (r) { return r.json(); }).then(function (j) {
      var res = j && j.result;
      if (!res || !isFinite(res.latitude)) { S.rec.destPc = { typed: typed, state: 'bad' }; save(); render(); return; }
      S.rec.destPc = { typed: typed, state: 'ok', label: res.postcode, lat: res.latitude, lon: res.longitude };
      track('recovery_dropoff', {}); save(); render();
    }).catch(function () { S.rec.destPc = { typed: typed, state: 'off' }; save(); render(); });
  }
  function lookupPostcode() {
    var box = $('#kq-pc');
    if (!box) return;
    var typed = box.value.trim();
    var pc = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (pc.length < 5 || pc.length > 7) {
      S.rec.pc = { typed: typed, state: 'bad' }; save(); render(); return;
    }
    S.rec.pc = { typed: typed, state: 'busy' }; save(); render();

    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { ctrl && ctrl.abort(); }, 7000);
    fetch('https://api.postcodes.io/postcodes/' + encodeURIComponent(pc), { signal: ctrl && ctrl.signal })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        var res = j && j.result;
        if (!res || !isFinite(res.latitude) || !isFinite(res.longitude)) {
          S.rec.pc = { typed: typed, state: 'bad' }; save(); render(); return;
        }
        var miles = E.milesFrom(C, res.latitude, res.longitude);
        S.rec.pc = { typed: typed, state: 'ok', label: res.postcode, miles: miles };
        // The measured distance becomes the thing the price is worked out from.
        S.rec.where = { miles: miles, label: res.postcode }; S.rec.car = { lat: res.latitude, lon: res.longitude, label: res.postcode };
        track('recovery_postcode', { miles: Math.round(miles * 10) / 10 });
        save(); render();
      })
      .catch(function () {
        clearTimeout(timer);
        S.rec.pc = { typed: typed, state: 'off' }; save(); render();
      });
  }

  /* MOT expiry comes back with the reg lookup, so the customer never has to remember it. Saying
     only the date leaves them to do the arithmetic; saying how long is what actually makes
     someone book both in one visit. */
  /* £50 off most work, £20 on servicing. A booking that is nothing but servicing takes the
     smaller one; mix in any other work and the £50 applies, because that work is what carries
     it. Every place the offer is shown reads this, so they cannot drift apart. */
  var SERVICE_IDS = ['service-interim', 'service-full', 'service-major', 'oil-filter-change'];
  function coupon() {
    var base = C.coupon;
    if (!base.servicing) return base;
    var jobs = (S.mech || []);
    // An MOT taken alongside a service is still a service booking, so it must not tip the
    // customer into the larger offer. It is kept out of SERVICE_IDS because that list decides
    // engine-size pricing, and an MOT is a flat fee.
    var servicingish = SERVICE_IDS.concat(['mot']);
    var hasOther = S.flow !== 'mechanical' ||
      jobs.some(function (id) { return servicingish.indexOf(id) === -1; }) ||
      Object.keys(S.body || {}).length > 0 ||
      Object.keys(S.wheels || {}).length > 0;
    var hasRealService = jobs.some(function (id) { return SERVICE_IDS.indexOf(id) !== -1; });
    var onlyServicing = hasRealService && !hasOther;
    return stampReg(onlyServicing
      ? { amount: base.servicing.amount, code: base.servicing.code,
          min_spend: base.min_spend, hold_minutes: base.hold_minutes }
      : base);
  }

  /* The code carries the car's registration - KITHPO13VFL rather than KITHSERV20 - so a code
     read out at the counter names the booking it came from, and Logan can see who the discount
     actually went to. Where there is no registration (the customer entered the car by hand) the
     generic code stands, because a code still has to be sayable down a phone. */
  function stampReg(c) {
    var reg = ((S.vehicle || {}).registrationNumber || S.reg || '')
      .toUpperCase().replace(/[^A-Z0-9]/g, '');
    return reg ? Object.assign({}, c, { code: 'KITH' + reg }) : c;
  }

  function motDate(v) {
    var d = (v || {}).motExpiryDate ? new Date(v.motExpiryDate) : null;
    return d && !isNaN(d) ? d : null;
  }
  function motDays(v) {
    var d = motDate(v);
    return d ? Math.round((d - new Date()) / 864e5) : null;
  }
  function motWhen(v) {
    var d = motDate(v);
    return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  }
  function motHowLong(days) {
    if (days < 0) return '';
    if (days === 0) return 'today';
    if (days === 1) return 'tomorrow';
    if (days < 14) return 'in ' + days + ' days';
    if (days < 60) return 'in ' + Math.round(days / 7) + ' weeks';
    return 'in ' + Math.round(days / 30) + ' months';
  }
  /* One line on the confirmation screen. Nothing is claimed that the DVSA data does not say,
     and an MOT already booked in this job is not nagged about again. */
  function motReminder() {
    var days = motDays(S.vehicle);
    if (days === null) return '';
    var booking = S.mech.indexOf('mot') !== -1 || S.wantMot;
    if (days < 0) {
      return '<p class="kq-motnote warn"><b>Your MOT ran out on ' + motWhen(S.vehicle) + '.</b> ' +
        (booking ? 'We are doing it at this visit.'
                 : 'Until it is retested the car can only be driven to a booked appointment &mdash; tell us and we will test it while it is here.') + '</p>';
    }
    if (booking) {
      return '<p class="kq-motnote"><b>MOT:</b> due ' + motWhen(S.vehicle) + ', and we are doing it at this visit.</p>';
    }
    if (days < 90) {
      return '<p class="kq-motnote"><b>Your MOT is due ' + motWhen(S.vehicle) + ', ' + motHowLong(days) + '.</b> ' +
        'We can do it on the same visit for ' + money(E.priceJob(C, 'mot', S.band).low) + ' &mdash; just say when we call.</p>';
    }
    return '<p class="kq-motnote"><b>MOT:</b> due ' + motWhen(S.vehicle) + ', ' + motHowLong(days) + '. We will remind you nearer the time.</p>';
  }

  function motPhrase(v) {
    var days = motDays(v);
    if (days === null) return '';
    if (days < 0) {
      var over = Math.abs(days);
      return 'MOT expired ' + motWhen(v) + ' &mdash; ' + over + ' day' + (over === 1 ? '' : 's') +
             ' ago. The car can only be driven to a booked test.';
    }
    return 'MOT due ' + motWhen(v) + ' &mdash; ' + motHowLong(days);
  }

  /* Servicing prices off engine size, not body size. The lookup usually hands us the exact
     capacity; where it doesn't, the customer picks a band and we say so rather than guessing a
     price from the model name. */
  /* Engine size, best source first: what the customer picked, then the capacity the lookup gave
     us, then the commonest engine for the body size they already told us. The last of those is a
     guess, so it is never silent - engineSizeUI shows what was assumed and offers to change it. */
  function svcBandId() {
    if (S.ccBand) return S.ccBand;
    var b = S.cc ? E.svcBand(C, S.cc) : null;
    if (b) return b.id;
    return E.ccFromCarSize(S.band);
  }
  function ccIsGuess() { return !S.ccBand && !S.cc; }
  function svcBandKnown() { return !!svcBandId(); }

  /* Engine size. Shown as a confirmation when the lookup gave it to us, as a question when it
     didn't — never silently guessed, because it moves the price by up to £100. */
  function engineSizeUI() {
    var id = svcBandId();
    if (id && S.cc && !S.ccBand) {
      var b = E.svcBandById(C, id);
      return '<p class="kq-ccnote">Priced for your <b>' + S.cc + 'cc</b> engine (' + esc(b.label) + '). ' +
        '<button type="button" class="kq-link" data-act="cc-edit">Not right?</button></p>';
    }
    // Answered or inferred, so it stays a single line. Six options with example cars is a tall
    // list; opened by default it buries everything under it. "Not right?" opens it for the
    // customer whose car is a 1.0 or a 3.0 and whose price would otherwise be wrong.
    if (!S.ccOpen) {
      var cb = E.svcBandById(C, svcBandId());
      return '<p class="kq-ccnote">' + (ccIsGuess() ? 'Priced as a ' : 'Priced as a ') +
        '<b>' + esc(cb.pick || cb.label) + '</b> engine' +
        (ccIsGuess() ? ', going by the size of the car' : ' (' + esc(cb.label) + ')') + '. ' +
        '<button type="button" class="kq-link" data-act="cc-edit">Not right?</button></p>';
    }
    var chosen = S.ccBand;
    return '<div class="kq-ccpick"><label class="kq-label">What size is the engine?</label>' +
      '<p class="kq-help">Pick the one your car is sold as &mdash; a &ldquo;1.6&rdquo; or a &ldquo;2.0 TDI&rdquo;. ' +
      'It is on the boot badge, your insurance, or your V5C. It sets how much oil goes in, so it moves the price.</p>' +
      '<div class="kq-pills kq-ccopts">' + C.servicing.bands.map(function (b) {
        return '<button type="button" class="kq-pill kq-ccopt' + (chosen === b.id ? ' on' : '') +
          '" data-act="ccband" data-v="' + b.id + '">' +
          '<b>' + esc(b.pick || b.label) + '</b>' +
          (b.examples ? '<small>' + esc(b.examples) + '</small>' : '') +
          '<i>' + esc(b.label) + '</i></button>';
      }).join('') + '</div></div>';
  }

  /* Service add-ons. Only shown once a service is chosen, because they only make sense
     alongside one, and never offering what that service already contains. */
  function addonUI() {
    var picked = S.mech.filter(function (id) { return SERVICE_IDS.indexOf(id) !== -1; });
    if (!picked.length || !svcBandKnown()) return '';
    var levels = picked.map(function (id) {
      return { 'service-interim': 'interim', 'service-full': 'full',
               'service-major': 'major', 'oil-filter-change': 'oil-change' }[id];
    }).filter(Boolean);
    var fuel = (S.vehicle || {}).fuelType || '';
    var ids = E.addonsFor(C, levels, fuel);
    if (!ids.length) return '';

    var h = '<div class="kq-addons"><label class="kq-label">Anything else while it is in?</label>';
    h += '<div class="kq-addonlist">' + ids.map(function (id) {
      var l = E.addonLine(C, id, svcBandId(), { parts: S.parts, levels: levels });
      if (!l) return '';
      var on = (S.addons || []).indexOf(id) !== -1;
      var price = l.kind === 'enquiry' ? 'we price it' : (typeof l.low === 'number' && l.low > 0 ? upRange(l.low) : l.label);
      return '<label class="kq-addon' + (on ? ' on' : '') + '">' +
        '<input type="checkbox" class="kq-svcaddon" data-svcaddon="' + id + '"' + (on ? ' checked' : '') + '/>' +
        '<span><b>' + esc(l.name) + '</b>' + (function () { var d = svcPage() ? svcDue()[id] : ''; return d ? ' <i class="kq-pop" style="background:#b7661a">We think this is due</i><small style="display:block;color:#b7661a">' + esc(d) + '</small>' : ''; })() + '<small>' + esc(l.note || '') + '</small></span>' +
        '<em>' + esc(price) + '</em></label>';
    }).join('') + '</div></div>';
    return h;
  }

  /* Parts grade. OEM costs 40% more on parts and runs a dearer oil with it; aftermarket is what
     the headline figures assume. Both choices have to be made before a single price exists, so
     the range stays on screen until they are. */
  /* Which service a delta is quoted against. Asked up front, nothing is ticked yet, so the full
     service stands in: it is the one most people are here for and the difference is honest for it. */
  function svcLevelOf(id) {
    return { 'service-interim': 'interim', 'service-full': 'full',
             'service-major': 'major', 'oil-filter-change': 'oil-change' }[id];
  }
  function basisLevel() {
    var picked = S.mech.filter(function (id) { return SERVICE_IDS.indexOf(id) !== -1; });
    return picked.length ? svcLevelOf(picked[0]) : 'full';
  }
  function basisIsGuess() {
    return !S.mech.some(function (id) { return SERVICE_IDS.indexOf(id) !== -1; });
  }

  function partsUI() {
    var grades = C.servicing.parts_grade.grades;
    // The uplift quoted is what OEM adds to everything ticked, not just to the service. It used
    // to be the servicing difference alone, which understated it on any basket with a repair in
    // it - and the repair parts did not actually change anyway.
    var diff = partsUplift();
    if (!diff) return '';
    var h = '<div class="kq-parts"><label class="kq-label">Which parts?</label>' +
      '<div class="kq-pills kq-choice">' + grades.map(function (g) {
        var best = g.id === 'oem';
        var extra = best && diff > 0 ? '<i>+' + money(diff) + ' on this job' + (S.mech.length > 1 ? ' card' : '') + '</i>' : '';
        return '<button type="button" class="kq-pill kq-ccopt' + (S.parts === g.id ? ' on' : '') +
          '" data-act="parts" data-v="' + g.id + '">' +
          '<b>' + esc(g.label) + (best ? ' <span class="kq-rec">what we’d fit</span>' : '') + '</b>' +
          '<small>' + esc(g.note || '') + '</small>' + extra + '</button>';
      }).join('') + '</div>';
    // The case for OEM is made to the person who has not taken it, and made once. Anyone who has
    // already chosen it is told what they are getting instead of sold it a second time.
    if (S.parts === 'oem') {
      h += '<p class="kq-partsnote">OEM parts throughout, and we run the ' +
        esc(C.servicing.oil.specialist_brand) + ' grade with them.</p>';
    } else if (S.parts === 'aftermarket') {
      h += '<p class="kq-partsadvice"><b>Worth ' + money(diff) + ' to think about.</b> ' +
        'OEM is the same part your car left the factory with, so it fits first time and lasts the ' +
        'interval it was designed for. It also keeps the service record clean if you sell the car ' +
        'or the warranty gets looked at. The aftermarket parts we fit are good ones and we stand ' +
        'behind them &mdash; this is a choice, not a warning.</p>';
    } else {
      h += '<p class="kq-help">Pick one to firm up your price.</p>';
    }
    return h + '</div>';
  }

  /* Oil grade. Logan wants the choice offered, and wants anyone picking standard to hear the
     case for the specialist grade — so the advice appears on that choice, not as a nag before
     they have chosen anything. */
  function oilUI() {
    // No service in the basket means no oil change, so the question has nothing to change.
    if (!hasService() || !svcBandKnown()) return '';
    var O = C.servicing.oil, band = E.svcBandById(C, svcBandId());
    var lvlId = basisLevel();
    var pg = S.parts || 'aftermarket';
    var diff = Math.round(E.svcPrice(C, lvlId, band.id, 'specialist', false, pg) -
                          E.svcPrice(C, lvlId, band.id, 'standard', false, pg));
    var on = basisIsGuess() ? ' on a full service' : '';
    var h = '<div class="kq-oil"><label class="kq-label">Which oil?</label>' +
      '<div class="kq-pills kq-choice">' +
      '<button type="button" class="kq-pill kq-ccopt' + (S.oil === 'standard' ? ' on' : '') +
      '" data-act="oil" data-v="standard"><b>Standard</b>' +
      '<small>Matched to your engine&rsquo;s grade and meets the manufacturer&rsquo;s minimum. ' +
      'A perfectly good service.</small></button>' +
      '<button type="button" class="kq-pill kq-ccopt' + (S.oil === 'specialist' ? ' on' : '') +
      '" data-act="oil" data-v="specialist"><b>' + esc(O.specialist_brand) +
      ' specialist <span class="kq-rec">what we&rsquo;d use</span></b>' +
      '<small>Holds its protection longer between services. It is what we run in our own ' +
      'vehicles, and all we put in a KITH service.</small>' +
      '<i>+' + money(Math.round(diff)) + esc(on) + '</i></button></div>';
    if (S.oil === 'standard') {
      h += '<p class="kq-oiladvice"><b>We\u2019d point you at the ' + esc(O.specialist_brand) + ' grade.</b> ' +
        'It holds its protection longer between services, which matters most on turbocharged and ' +
        'direct-injection engines \u2014 most cars built in the last ten years. It is ' +
        money(O.specialist_uplift_ex_vat_per_litre) + ' a litre more, so ' + money(Math.round(diff)) +
        ' on your ' + band.litres + '-litre fill, and it is what we run in our own vehicles. ' +
        'Standard oil is a perfectly safe service and meets the manufacturer\u2019s minimum.</p>';
    } else if (S.oil === 'specialist') {
      h += '<p class="kq-oilnote">' + esc(O.specialist_brand) + ' specialist grade, ' + band.litres + ' litres. ' +
        'We confirm the exact specification your engine needs before we fill it.</p>';
    }
    // No prompt in this block: the parts question above already carries one, and the same
    // sentence twice on a page this short reads as a mistake.
    return h + '</div>';
  }

  /* An MOT is £21 alongside a full or major service. Offer it there and nowhere else. */
  function motBundleUI() {
    var levels = S.mech.map(function (id) {
      return { 'service-full': 'full', 'service-major': 'major' }[id];
    }).filter(Boolean);
    var bundle = E.motWithService(C, levels);
    if (!bundle) return '';
    var on = S.mech.indexOf('mot') !== -1;
    return '<div class="kq-motbundle' + (on ? ' on' : '') + '">' +
      '<button type="button" class="kq-motbtn" data-act="bundle-mot">' +
      (on ? '\u2713 MOT added at ' + money(bundle.low) + ' with this service'
          : '+ Add an MOT for ' + money(bundle.low) + ' with this service') +
      '</button><span>' + money(bundle.low) + ' is the price <b>alongside a full or major service</b>. ' +
      'On its own an MOT is ' + money(bundle.was) + ', so if you drop the service the MOT goes back to ' +
      money(bundle.was) + '.</span></div>';
  }

  /* 26 Dec 2026 (Logan: "the servicing funnel must be better — one question at a time, what service do you want,
     and at the bottom a drop-down of what's included"; "exactly like the bodywork one, tailored, a 5-step process").
     On the servicing / MOT pages the work step is ONE question: which service. Three cards with the fixed price for
     this car (the rate-card figure — the low end of the range), how often, how many checks, and "What's included"
     opening underneath. Repairs are not on this page; extras and the £21 MOT sit under the cards. */
  function svcPage() { return S.flow === 'mechanical' && /^service-/.test(root.dataset.job || ''); }
  var SVC_COL = { 'service-interim': 'i', 'service-full': 'f', 'service-major': 'm' };
  function svcIncluded(col) {
    var M = C.service_matrix; if (!M || !col) return '';
    return M.groups.map(function (g) {
      var rows = g.rows.filter(function (r) { return r.in.indexOf(col) !== -1; });
      return rows.length ? '<div class="kq-inc-g"><b>' + esc(g.label) + '</b><ul>' + rows.map(function (r) { return '<li>' + esc(r.label) + '</li>'; }).join('') + '</ul></div>' : '';
    }).join('');
  }
  /* 26 Dec 2026 (Logan): question 2 is "When was it last serviced?" — the answer picks the service we recommend. */
  // Logan 26 Dec: within 2 months = oil & filter; about 3 months = interim; about 6 months = full; a year or more = major.
  var LAST_SVC = [['2m', 'Less than 2 months ago', 'oil-filter-change'], ['3m', '2 to 4 months ago', 'service-interim'],
    ['6m', '4 to 12 months ago', 'service-full'], ['12m', 'Over a year ago / not sure', 'service-major']];
  // Miles since the last service, in bands (Logan 26 Dec: tailored to their last-service mileage). [from, to, service]
  // 29 Dec 2026 (Logan: "make it 4 options max"): one band per service — oil & filter / interim / full / major.
  var MILE_BANDS = [[0, 3000, 'oil-filter-change'], [3000, 6000, 'service-interim'], [6000, 12000, 'service-full'], [12000, 0, 'service-major']];
  var SVC_RANK = { 'oil-filter-change': 0, 'service-interim': 1, 'service-full': 2, 'service-major': 3 };
  function readLastSvc() { var lm = $('#kq-lastmiles'), nb = $('#kq-nowband'); if (lm) S.lastMiles = lm.value; if (nb) S.nowBand = nb.value; if (nowMilesN()) S.miles = String(nowMilesN()); }
  function lastMilesN() { return Number(String(S.lastMiles || '').replace(/[^0-9]/g, '')) || 0; }
  function kmiles(n) { return Number(n).toLocaleString('en-GB'); }
  function nowMilesN() { if (!MILE_BANDS[S.nowBand]) S.nowBand = ''; var b = MILE_BANDS[S.nowBand]; return b && lastMilesN() ? lastMilesN() + b[0] : 0; }
  var LAST_DONE = [['oil', 'Oil and oil filter'], ['air', 'Air filter'], ['cabin', 'Cabin / pollen filter'], ['plugs', 'Spark plugs'], ['unsure', 'Not sure']];
  // 29 Dec 2026 (Logan): brake fluid, coolant flush and cambelt taken off this list — they're asked one by one on the
  // next screen instead ("Did you know your car is very likely due for…? Have you had it done?").
  // 26 Dec 2026 (Logan): "with that mileage we can upsell cambelts, coolant flush, brake fluid — anything serviceable".
  // Priced on the car (we confirm before any work), so they are a tick to say "yes, look at it", not a fixed line.
  var DUE_EXTRAS = { cambelt: 'Cambelt / timing belt kit + water pump', coolant: 'Coolant flush', brakefluid: 'Brake fluid change' };
  function dueExtras() {
    var done = S.lastDone || [], miles = nowMilesN() || Number(String(S.miles || '').replace(/[^0-9]/g, '')) || 0, rec = lastSvcRec(), out = {};
    var old = S.lastService === '12m' || done.indexOf('unsure') !== -1;
    if (done.indexOf('cambelt') === -1 && miles >= 60000) out.cambelt = 'At ' + kmiles(miles) + ' miles most cambelts are due (usually every 60,000\u2013100,000) \u2014 we check your car\u2019s interval';
    if (done.indexOf('coolant') === -1 && (miles >= 60000 || old)) out.coolant = 'Coolant loses its protection over time \u2014 not flushed last time';
    if (done.indexOf('brakefluid') === -1 && rec !== 'service-major') out.brakefluid = 'Brake fluid should be changed every 2 years \u2014 not done last time';
    return out;
  }
  /* 26 Dec 2026 (Logan): ask it as a question — "Did you know your car is very likely due for a cambelt? Have you had it
     done?" Yes = "great, you're keeping on top of it". No = "that's fine, we can do it for you" and it goes on the job. */
  /* 29 Dec 2026 (Logan: "when I press no it should ask do you want an estimate for this, and provide them with an estimate"). */
  var DUE_JOB = { cambelt: 'timing-belt', coolant: 'coolant-flush', brakefluid: 'brake-fluid' };
  function dueEst(k) {
    var id = DUE_JOB[k]; if (!id || !S.band || !C || !C.jobs.some(function (j) { return j.id === id; })) return '';
    var p = apSafeP(function () { return E.priceJob(C, id, S.band, { ai: (S.ai || {})[id] }); });
    return p && typeof p.low === 'number' ? range(p.low, p.high) : '';
  }
  function apSafeP(f) { try { return f(); } catch (e) { return null; } }
  /* 29 Dec 2026 (Logan: "I asked for a cambelt to be changed, so it must show this"): every item the customer
     said yes to an estimate for is a real line on the price, and counts in the OEM difference too. */
  function dueJobIds() {
    return (S.dueAdds || []).map(function (k) { return DUE_JOB[k]; }).filter(function (id) {
      return id && S.mech.indexOf(id) === -1 && C && C.jobs.some(function (j) { return j.id === id; });
    });
  }
  var DUE_Q = { cambelt: 'a cambelt (timing belt) replacement', coolant: 'a coolant flush', brakefluid: 'a brake fluid change' };
  /* 26 Dec 2026 (Logan): "mention all the other serviceable items for that car, and explain what it does and why they
     should be doing it". Every serviceable item: included in the service they picked / due (with the question or the extra
     to tick) / fine for now — each with a short "what it does and why". */
  var SVC_ITEMS = [
    ['oil', 'Engine oil and filter', 'Keeps the engine lubricated and cool. Old oil thickens into sludge and wears the engine from the inside \u2014 the cheapest way to make an engine last.'],
    ['air', 'Air filter', 'Cleans the air the engine breathes. A clogged filter costs you fuel and power and makes the engine work harder.'],
    ['cabin', 'Cabin / pollen filter', 'Cleans the air you breathe inside the car and keeps the windscreen clearing quickly. A dirty one smells damp and lets pollen in.'],
    ['plugs', 'Spark plugs', 'Light the fuel in a petrol engine. Worn plugs cause misfires, hard starting and worse fuel economy. Usually every 40,000\u201360,000 miles.', 'petrol'],
    ['fuelfilter', 'Fuel filter', 'Stops dirt and water reaching a diesel\u2019s injectors. A blocked filter means lost power \u2014 and injectors are expensive to replace.', 'diesel'],
    ['brakefluid', 'Brake fluid', 'Soaks up water over time, which lowers its boiling point \u2014 the brakes can fade when they get hot. Should be changed every 2 years.'],
    ['coolant', 'Coolant', 'Stops the engine overheating in summer and freezing in winter, and protects it from rusting inside. It wears out over the years.'],
    ['cambelt', 'Cambelt (timing belt)', 'Keeps the engine\u2019s valves and pistons in time. If it snaps the engine is usually wrecked \u2014 a far bigger bill than the belt.']];
  function svcChecklistUI() {
    var picked = S.mech.filter(function (id) { return SERVICE_IDS.indexOf(id) !== -1; })[0] || '', lvl = SVC_RANK[picked] || 0;
    var fuel = String((S.vehicle || {}).fuelType || '').toLowerCase(), due = svcDue(), dx = dueExtras(), ans = S.dueAns || {};
    var inc = { oil: true, air: lvl >= 2, cabin: lvl >= 3, brakefluid: lvl >= 3 };
    var rows = SVC_ITEMS.filter(function (x) { return !x[3] || (x[3] === 'petrol' ? !/diesel|electric/.test(fuel) : /diesel/.test(fuel)); }).map(function (x) {
      var k = x[0], st, col;
      if (inc[k]) { st = '\u2713 Included in your service'; col = '#1f8a4c'; }
      else if ((k === 'plugs' && due['spark-plugs']) || (k === 'fuelfilter' && due['fuel-filter']) || (k === 'cabin' && due['cabin-filter'])) { st = 'Due \u2014 tick it under \u201cAnything else while it is in\u201d'; col = '#b7661a'; }
      else if (dx[k]) { st = ans[k] === 'yes' ? '\u2713 You\u2019ve had it done' : ans[k] === 'est' ? '\u2713 Added to your job' + (dueEst(k) ? ' (' + dueEst(k) + ')' : '') : ans[k] === 'skip' ? 'Left for now' : 'Likely due \u2014 see the question below'; col = ans[k] === 'yes' || ans[k] === 'est' ? '#1f8a4c' : '#b7661a'; }
      else { st = 'Looks fine for now'; col = '#666'; }
      return '<details style="border-bottom:1px solid #eee;padding:8px 2px"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:8px;list-style:none">' +
        '<b>' + esc(x[1]) + '</b><span style="color:' + col + ';font-weight:700;font-size:.85rem;text-align:right">' + esc(st) + '</span></summary>' +
        '<p style="margin:6px 0 0;font-size:.88rem;color:#444"><b>What it does and why:</b> ' + esc(x[2]) + '</p></details>';
    }).join('');
    return '<div class="kq-addons"><label class="kq-label">Everything on your car that needs looking after</label><p class="kq-help" style="margin:2px 0 4px">Tap any item to see what it does and why it matters.</p>' + rows + '</div>';
  }
  /* 29 Dec 2026 (Logan: "first sell them the service. After they're happy with the range, say by the way, at this
     mileage these other serviceable items should be done, and show them pictures — cambelt, water pump, brake
     fluid, coolant"). Simple drawings until real workshop photos replace them. */
  var DUE_PIC = {
    cambelt: '<svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true"><rect width="120" height="80" rx="10" fill="#f3f4f6"/><circle cx="32" cy="28" r="14" fill="#9ca3af"/><circle cx="32" cy="28" r="5" fill="#4b5563"/><circle cx="88" cy="28" r="14" fill="#9ca3af"/><circle cx="88" cy="28" r="5" fill="#4b5563"/><circle cx="60" cy="62" r="10" fill="#9ca3af"/><circle cx="60" cy="62" r="4" fill="#4b5563"/><path d="M18 28 A14 14 0 0 1 46 22 L74 22 A14 14 0 0 1 102 28 L70 62 A10 10 0 0 1 50 62 Z" fill="none" stroke="#111827" stroke-width="4" stroke-linejoin="round"/></svg>',
    coolant: '<svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true"><rect width="120" height="80" rx="10" fill="#f3f4f6"/><rect x="42" y="18" width="36" height="52" rx="8" fill="#ec4899" opacity=".85"/><rect x="52" y="10" width="16" height="10" rx="3" fill="#374151"/><path d="M60 34 c-6 8 -6 14 0 16 c6 -2 6 -8 0 -16z" fill="#fff"/></svg>',
    brakefluid: '<svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true"><rect width="120" height="80" rx="10" fill="#f3f4f6"/><rect x="44" y="20" width="32" height="50" rx="6" fill="#fde68a"/><rect x="52" y="12" width="16" height="10" rx="3" fill="#111827"/><text x="60" y="50" font-size="10" font-family="Arial" font-weight="700" text-anchor="middle" fill="#92400e">DOT 4</text></svg>'
  };
  function dueStepView() {
    var d = dueExtras(), keys = Object.keys(d);
    var m = nowMilesN() || Number(String(S.miles || '').replace(/[^0-9]/g, '')) || 0;
    return '<h2 class="kq-h">By the way \u2014 at ' + (m ? kmiles(m) + ' miles' : 'this mileage') + ', these are usually due</h2>' +
      '<p class="kq-help">You\u2019re happy with the service. While your car is in, these are the other items that should be looked after now. Tell us if they\u2019ve been done \u2014 if not, we\u2019ll give you an estimate.</p>' +
      dueExtrasUI() +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="due-step-back">Back to my price</button>' +
      '<button type="button" class="kq-btn kq-btn-main" data-act="due-step-done">' + ((S.dueAdds || []).length ? 'See my updated price' : 'Carry on') + '</button></div>';
  }
  function dueExtrasUI() {
    var d = dueExtras(), keys = Object.keys(d); if (!keys.length) return '';
    var ans = S.dueAns || {};
    return '<div class="kq-addons"><label class="kq-label">A couple of quick checks for your mileage</label>' + keys.map(function (k) {
      var a = ans[k];
      var q = '<div style="border:1px solid #f0d9b5;background:#fffaf2;border-radius:12px;padding:10px 12px;margin:8px 0">' + (DUE_PIC[k] ? '<div style="float:right;margin:0 0 6px 10px">' + DUE_PIC[k] + '</div>' : '') +
        '<b>Did you know your car is very likely due for ' + esc(DUE_Q[k]) + '?</b><small style="display:block;color:#8a5a12;margin:3px 0 8px">' + esc(d[k]) + '</small>';
      if (a === 'yes') return q + '<div style="color:#1f8a4c;font-weight:700">\u2713 Great \u2014 you\u2019re keeping on top of your maintenance.</div><a href="#" data-act="due-ans" data-v="' + k + ':">change</a></div>';
      if (a === 'no') return q + '<div style="font-weight:700;margin-bottom:8px">No problem \u2014 would you like an estimate for ' + esc(DUE_Q[k]) + '?</div>' +
        '<div style="display:flex;gap:8px"><button type="button" class="kq-btn kq-btn-ghost" style="flex:1" data-act="due-ans" data-v="' + k + ':skip">No thanks</button>' +
        '<button type="button" class="kq-btn kq-btn-main" style="flex:1" data-act="due-ans" data-v="' + k + ':est">Yes, give me an estimate</button></div></div>';
      if (a === 'est') { var est = dueEst(k);
        return q + '<div style="font-weight:700">' + esc(DUE_EXTRAS[k]) + (est ? ': <span style="color:#1f8a4c">' + esc(est) + '</span>' : '') + '</div>' +
          '<small style="display:block">' + (est ? 'Estimate for your car, inc VAT. ' : '') + '\u2713 Added to your job \u2014 we confirm the exact price with you before we do any work.</small><a href="#" data-act="due-ans" data-v="' + k + ':">change</a></div>'; }
      if (a === 'skip') return q + '<div>No problem \u2014 we\u2019ll leave it for now. We\u2019ll still check it while your car is in.</div><a href="#" data-act="due-ans" data-v="' + k + ':">change</a></div>';
      return q + '<div style="display:flex;gap:8px"><button type="button" class="kq-btn kq-btn-ghost" style="flex:1" data-act="due-ans" data-v="' + k + ':yes">Yes, it\u2019s been done</button>' +
        '<button type="button" class="kq-btn kq-btn-main" style="flex:1" data-act="due-ans" data-v="' + k + ':no">No</button></div></div>';
    }).join('') + '</div>';
  }

  // What we think is due, from what they told us (shown as "We think this is due" on the extras)
  function svcDue() {
    var done = S.lastDone || [], miles = nowMilesN() || Number(String(S.miles || '').replace(/[^0-9]/g, '')) || 0, rec = lastSvcRec(), fuel = String((S.vehicle || {}).fuelType || '').toLowerCase(), out = {};
    var older = S.lastService === '12m' || done.indexOf('unsure') !== -1;
    if (!/diesel|electric/.test(fuel) && done.indexOf('plugs') === -1 && (miles >= 40000 || older)) out['spark-plugs'] = miles >= 40000 ? 'Over 40,000 miles and not done last time' : 'Not done last time';
    if (done.indexOf('cabin') === -1 && rec !== 'service-major') out['cabin-filter'] = 'Not changed last time';
    if (/diesel/.test(fuel) && miles >= 40000) out['fuel-filter'] = 'Diesel over 40,000 miles';
    return out;
  }
  function lastSvcRec() {
    var r = LAST_SVC.filter(function (x) { return x[0] === S.lastService; })[0], t = r ? r[2] : '', b = MILE_BANDS[S.nowBand], m = b && lastMilesN() ? b[2] : '';
    if (!t) return m; if (!m) return t; return SVC_RANK[m] > SVC_RANK[t] ? m : t;
  }
  function viewService() {
    if (!S.svcQDone) {
      /* 26 Dec 2026 (Logan): "when was it last done, the mileage, what was done — tick some things off — then we can
         upsell: we think it's time for spark plugs as well". One screen, three quick answers. */
      var done = S.lastDone || [];
      return '<h2 class="kq-h">Tell us about the last service</h2><p class="kq-help">Two quick answers and we\u2019ll recommend the right service for ' + esc(vehicleName()) + '.</p>' +
        /* 29 Dec 2026 (Logan): the "when was it last serviced?" question is gone — the mileage decides. */
        '<label class="kq-label" for="kq-lastmiles" style="margin-top:4px;display:block">Mileage at the last service <small style="font-weight:400">(on the stamp or invoice \u2014 roughly is fine)</small></label>' +
        '<input id="kq-lastmiles" class="kq-input" inputmode="numeric" placeholder="e.g. 90,000" value="' + esc(S.lastMiles || '') + '" style="width:100%;padding:12px;border:1px solid #ccc;border-radius:10px;font:inherit">' +
        (lastMilesN() ? '<label class="kq-label" for="kq-nowband" style="margin-top:14px;display:block">Mileage now</label><select id="kq-nowband" style="width:100%;padding:12px;border:1px solid #ccc;border-radius:10px;font:inherit;background:#fff">' +
          '<option value="">Pick the closest\u2026</option>' + MILE_BANDS.map(function (b, i) { var lo = lastMilesN() + b[0], hi = b[1] ? lastMilesN() + b[1] : 0;
            return '<option value="' + i + '"' + (String(S.nowBand) === String(i) ? ' selected' : '') + '>' + kmiles(lo) + (hi ? ' \u2013 ' + kmiles(hi) : '+') + '  (' + (b[1] ? kmiles(b[0]) + '\u2013' + kmiles(b[1]) : 'over ' + kmiles(b[0])) + ' since)</option>'; }).join('') + '</select>'
          : '<p class="kq-help" style="margin-top:6px">Put the last-service mileage in and we\u2019ll ask roughly where it is now. Don\u2019t know it? Leave it blank.</p>') +
        '<label class="kq-label" style="margin-top:14px;display:block">What was done last time? <small style="font-weight:400">(tick any you know)</small></label><div class="kq-svcs">' +
        LAST_DONE.map(function (x) { var on = done.indexOf(x[0]) !== -1;
          return '<label class="kq-addon' + (on ? ' on' : '') + '" style="margin:0"><input type="checkbox" class="kq-lastdone" value="' + x[0] + '"' + (on ? ' checked' : '') + '/><span>' + esc(x[1]) + '</span></label>'; }).join('') + '</div>' +
        '<style>.kq-svcs{display:grid;gap:8px}</style><p id="kq-svcq-need" style="color:#d0362b;font-weight:600;min-height:1em"></p>' +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="car">Back</button>' +
        '<button type="button" class="kq-btn kq-btn-main" data-act="svc-q-next">See my recommended service</button></div>';
    }
    var REC = lastSvcRec();
    var M = C.service_matrix || {}, cols = {}; (M.columns || []).forEach(function (c) { cols[c.id] = c; });
    var band = svcBandId();
    var h = '<h2 class="kq-h">Which service does your car need?</h2><p class="kq-help">Prices for ' + esc(vehicleName()) +
      '. ' + (lastMilesN() && MILE_BANDS[S.nowBand] ? 'Based on <b>' + (MILE_BANDS[S.nowBand][1] ? kmiles(MILE_BANDS[S.nowBand][0]) + '\u2013' + kmiles(MILE_BANDS[S.nowBand][1]) : 'over ' + kmiles(MILE_BANDS[S.nowBand][0])) + ' miles</b> since the last service' : 'Last service mileage not known') + ' <a href="#" data-act="last-svc-reset">change</a>. Open <b>What\u2019s included</b> to compare.</p><div class="kq-svcs">';
    h += ['oil-filter-change', 'service-interim', 'service-full', 'service-major'].map(function (id) {
      var j = E.findJob(C, id); if (!j) return '';
      var on = S.mech.indexOf(id) !== -1, col = cols[SVC_COL[id]] || {};
      var price = 'tell us your engine size';
      if (band) { var p = E.priceJob(C, id, band, { oil: S.oil || 'standard', parts: S.parts }); if (typeof p.low === 'number') price = upRange(p.low); }
      return '<div class="kq-svc' + (on ? ' on' : '') + '">' +
        '<label class="kq-job' + (on ? ' on' : '') + '" style="margin:0"><input type="checkbox" value="' + id + '"' + (on ? ' checked' : '') + '/>' +
        '<span><b>' + esc(j.name) + '</b>' + (id === REC ? ' <i class="kq-pop" style="background:#1f8a4c">We recommend</i>' : id === 'service-full' && !REC ? ' <i class="kq-pop">Most popular</i>' : '') +
        '<small style="display:block;font-weight:400;opacity:.75">' + esc([col.interval, col.checks ? col.checks + ' check' : ''].filter(Boolean).join(' \u00b7 ')) + '</small></span>' +
        '<em style="font-size:1.1em;font-weight:800">' + esc(price) + '</em></label>' +
        '<details class="kq-inc"><summary>What\u2019s included</summary>' + (id === 'oil-filter-change' ? '<div class="kq-inc-g"><ul><li>Engine oil to your car\u2019s own specification</li><li>Oil filter</li><li>Sump plug washer</li><li>Fluid levels topped up</li></ul></div>' : svcIncluded(SVC_COL[id])) + '</details></div>';
    }).join('') + '</div>';
    if (hasService()) h += '<h3 class="kq-sub">Add to it</h3>' + motBundleUI() + addonUI() + svcChecklistUI();   // 29 Dec: the due checks come after they like the range
    var label = hasService() ? 'Next' : 'Pick a service';
    return h + '<style>.kq-svcs{display:grid;gap:10px}.kq-svc{border:1px solid #e5e7eb;border-radius:12px;padding:4px 6px 6px;background:#fff}.kq-svc.on{border-color:#d0362b;box-shadow:0 0 0 2px rgba(208,54,43,.12)}' +
      '.kq-inc summary{cursor:pointer;font-weight:700;font-size:.9rem;padding:4px 10px;color:#d0362b}.kq-inc-g{padding:2px 12px}.kq-inc-g ul{margin:4px 0 8px 18px;padding:0;font-size:.88rem}.kq-pop{font-style:normal;font-size:.7rem;background:#111;color:#fff;border-radius:999px;padding:1px 7px;vertical-align:middle}</style>' +
      nav('flow', 'to-estimate', label, !hasService());
  }

  /* 26 Dec 2026 (Logan): the repairs funnel. One question — "What needs doing?" — grouped big taps (no electrical work),
     each with a price range for this car. Then: "This is self-diagnosed — are you sure, or shall we diagnose it first
     for £140 + VAT?" Then parts, details, price. */
  function repairsPage() { return S.flow === 'mechanical' && root.dataset.repairs === '1'; }
  var REPAIR_GROUPS = ['Belts, chains & clutch', 'Brakes', 'Steering & suspension', 'Engine & cooling', 'Starting & charging', 'Exhaust'];
  /* 26 Dec 2026 (Logan): "coolant leak — ask where it's leaking from: water pump, thermostat, radiator, hoses — let them
     click, then: is this what you want booked in, or a coolant leak diagnostic?" Same for oil leaks. */
  var LEAKS = { coolant: { label: 'Coolant leak', diag: 'coolant leak diagnostic (pressure test)', from: [
      ['water-pump', 'Water pump', 'front of the engine, behind the belts'], ['thermostat', 'Thermostat / housing', 'where the top hose meets the engine'],
      ['radiator', 'Radiator', 'behind the front grille'], ['coolant-hose', 'Radiator hose (top or bottom)', 'the big rubber pipes to the radiator'],
      ['heater-hose', 'Heater hose', 'pipes going back towards the bulkhead'], ['expansion-tank', 'Expansion tank', 'the plastic coolant bottle \u2014 cracked or weeping'],
      ['heater-matrix', 'Heater matrix', 'wet carpet in the front footwell, misty windows, sweet smell inside'],
      ['head-gasket', 'Head gasket', 'white smoke, coolant going down with no drips, overheating']] },
    oil: { label: 'Oil leak', diag: 'oil leak diagnostic (UV dye trace)', from: [
      ['rocker-gasket', 'Rocker cover gasket', 'oil on top of the engine'], ['sump-gasket', 'Sump gasket', 'drips under the middle of the car'],
      ['sump-plug', 'Sump plug / washer', 'a drip from the very bottom of the sump'], ['oil-filter-housing', 'Oil filter housing / cooler', 'oil round the filter, side of the engine'],
      ['front-crank-seal', 'Front crankshaft seal', 'oil behind the bottom pulley'], ['cam-seal', 'Camshaft seal', 'oil behind the top of the timing belt'],
      ['timing-cover-gasket', 'Timing cover gasket', 'oil down the side of the engine where the timing cover is'],
      ['turbo-oil-lines', 'Turbo oil pipes', 'oil round the turbo, smoke from the exhaust'],
      ['rear-main-seal', 'Rear main seal', 'drips between the engine and gearbox']] } };
  function viewRepairs() {
    var picked = S.mech.filter(function (id) { return id !== 'diagnostic'; });
    if (S.leak && S.repairStep !== 'diag') {
      var L = LEAKS[S.leak];
      return '<h2 class="kq-h">' + esc(L.label) + ' \u2014 where\u2019s it leaking from?</h2><p class="kq-help">Pick the closest.</p><div class="kq-svcs">' +
        L.from.map(function (x) { var p = E.priceJob(C, x[0], S.band, { ai: S.ai[x[0]] });
          return '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;justify-content:space-between;width:100%;white-space:normal" data-act="leak-from" data-v="' + x[0] + '"><span>' + esc(x[1]) + (x[2] ? '<small style="display:block;font-weight:400;opacity:.7">' + esc(x[2]) + '</small>' : '') + '</span></button>'; }).join('') +
        '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;width:100%" data-act="leak-from" data-v="unsure">Not sure where it\u2019s coming from</button></div>' +
        '<style>.kq-svcs{display:grid;gap:10px}</style><div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="leak" data-v="">Back</button></div>';
    }
    if (S.leak && S.repairStep === 'leak-sure') {
      var LS = LEAKS[S.leak], nm = (LS.from.filter(function (x) { return S.mech.indexOf(x[0]) !== -1; })[0] || [])[1] || '';
      return '<h2 class="kq-h">Are you sure this is where it\u2019s leaking from?</h2><p class="kq-help">You\u2019ve picked <b>' + esc(nm) + '</b>. Leaks often run down the engine and drip somewhere else, so the place you see it isn\u2019t always where it starts.</p>' +
        '<div class="kq-svcs"><button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;width:100%" data-act="leak-sure" data-v="yes">Yes, I\u2019m sure it\u2019s there</button>' +
        '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;width:100%" data-act="leak-sure" data-v="no">Not sure \u2014 find it for me (' + esc(LS.diag) + ')</button></div>' +
        '<style>.kq-svcs{display:grid;gap:10px}</style><div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="repair-back">Back</button></div>';
    }
    if (S.repairStep === 'diag' && (picked.length || S.leak)) {
      var d = E.findJob(C, 'diagnostic'), sure = S.selfDiag === 'sure', dg = S.selfDiag === 'diagnose';
      var LK = S.leak ? LEAKS[S.leak] : null;
      return '<h2 class="kq-h">' + (LK ? (picked.length ? 'Are you sure you don\u2019t want a diagnostic done?' : 'Let\u2019s find the leak first') : 'Is that definitely the fault?') + '</h2><p class="kq-help">' + (picked.length ? 'You\u2019ve picked <b>' + esc(listNames(picked)) + '</b>. ' : 'You\u2019re not sure where the ' + (LK ? esc(LK.label.toLowerCase()) : 'fault') + ' is coming from. ') + 'That\u2019s self-diagnosed \u2014 if the fault is something else, the price changes.</p>' +
        '<div class="kq-svcs"><button type="button" class="kq-btn ' + (sure ? 'kq-btn-main' : 'kq-btn-ghost') + '" style="text-align:left;justify-content:flex-start;width:100%;white-space:normal" data-act="self-diag" data-v="sure">' + (sure ? '\u2713 ' : '') + 'Yes \u2014 I know it\u2019s this (a garage told me, or it\u2019s worn / failed an MOT)</button>' +
        '<button type="button" class="kq-btn ' + (dg ? 'kq-btn-main' : 'kq-btn-ghost') + '" style="text-align:left;justify-content:flex-start;width:100%;white-space:normal" data-act="self-diag" data-v="diagnose">' + (dg ? '\u2713 ' : '') + 'Not sure \u2014 ' + (LK ? esc(LK.diag) : 'diagnose it first') + ' for ' + esc(d ? d.label : '£140 + VAT') + '</button></div>' +
        '<p class="kq-help" style="margin-top:8px">With a diagnostic we find the real fault first, then give you the exact price before any repair.</p><style>.kq-svcs{display:grid;gap:10px}</style>' +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="repair-back">Back</button>' +
        '<button type="button" class="kq-btn kq-btn-main' + (S.selfDiag ? '' : ' kq-btn-off') + '" data-act="' + (S.selfDiag ? 'to-estimate' : 'repair-need') + '">Next</button></div>';
    }
    var h = '<h2 class="kq-h">What needs doing?</h2><p class="kq-help">Tick everything you need for ' + esc(vehicleName()) + '. Your price comes at the end.</p>' +
      '<h3 class="kq-sub">Got a leak?</h3><div style="display:flex;gap:8px;margin-bottom:6px"><button type="button" class="kq-btn kq-btn-ghost" style="flex:1" data-act="leak" data-v="coolant">\ud83d\udca7 Coolant leak</button><button type="button" class="kq-btn kq-btn-ghost" style="flex:1" data-act="leak" data-v="oil">\ud83d\udee2 Oil leak</button></div>';
    REPAIR_GROUPS.forEach(function (g) {
      var jobs = C.jobs.filter(function (j) { return j.cat === 'mechanical' && j.group === g; });
      if (!jobs.length) return;
      h += '<h3 class="kq-sub">' + esc(g) + '</h3><div class="kq-jobs">' + jobs.map(function (j) {
        var on = S.mech.indexOf(j.id) !== -1, p = E.priceJob(C, j.id, S.band, { ai: S.ai[j.id] });
        // 29 Dec 2026 (Logan): no prices on the pick list — they get the price at the end of the funnel.
        return '<label class="kq-job' + (on ? ' on' : '') + '"><input type="checkbox" value="' + j.id + '"' + (on ? ' checked' : '') + '/><span>' + esc(j.name) + '</span></label>';
      }).join('') + '</div>';
    });
    h += '<p class="kq-help" style="margin-top:10px">Don\u2019t know what\u2019s wrong? Tick the closest and we\u2019ll offer to diagnose it first.</p>';
    return h + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="car">Back</button>' +
      '<button type="button" class="kq-btn kq-btn-main' + (picked.length ? '' : ' kq-btn-off') + '" data-act="' + (picked.length ? 'repair-next' : 'repair-need') + '">' + (picked.length ? 'Next (' + picked.length + ')' : 'Pick at least one') + '</button></div>';
  }

  /* 26 Dec 2026 (Logan): exhaust funnel — what's wrong? → which part (ranges) or not sure → parts/details → price → slot.
     Deposit only if parts are over £100 (pipeline rule). Custom work waits for the bending machine. */
  function exhaustPage() { return S.flow === 'mechanical' && root.dataset.exhaust === '1'; }
  var EX_PROBS = [['loud', 'Loud or blowing', 'Sounds like a tractor, or a puffing noise', ['exhaust-backbox', 'exhaust-middle', 'flexi-joint']],
    ['rattle', 'Rattling or knocking underneath', 'Worse over bumps or at tick-over', ['exhaust-mounts', 'heat-shield']],
    ['smell', 'Smell of fumes', 'Especially inside the car \u2014 get it checked soon', ['exhaust-front-pipe', 'flexi-joint']],
    ['mot', 'Failed the MOT', 'Emissions or a leak', ['catalytic-converter', 'exhaust-backbox']],
    ['hanging', 'Hanging down or dragging', '', ['exhaust-mounts']], ['other', 'Something else', '', []]];
  var EX_PARTS = ['exhaust-backbox', 'exhaust-middle', 'exhaust-front-pipe', 'flexi-joint', 'catalytic-converter', 'exhaust-mounts', 'heat-shield', 'exhaust-system'];
  function viewExhaust() {
    var grid = '<style>.kq-svcs{display:grid;gap:10px}</style>';
    if (!S.exProb) {
      return '<h2 class="kq-h">What\u2019s wrong with the exhaust?</h2><div class="kq-svcs">' + EX_PROBS.map(function (x) { return tyBtn('ex-prob', x[0], x[1], x[2], false); }).join('') + '</div>' + grid +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="car">Back</button></div>';
    }
    var likely = (EX_PROBS.filter(function (x) { return x[0] === S.exProb; })[0] || [0, 0, 0, []])[3];
    var picked = S.mech.filter(function (id) { return EX_PARTS.indexOf(id) !== -1; });
    var h = '<h2 class="kq-h">Which part needs doing?</h2><p class="kq-help">Tick what you need. Your price comes at the end.</p><div class="kq-jobs">' +
      EX_PARTS.slice().sort(function (a, b) { return (likely.indexOf(a) === -1) - (likely.indexOf(b) === -1); }).map(function (id) {
        var j = E.findJob(C, id); if (!j) return '';
        var on = S.mech.indexOf(id) !== -1, p = E.priceJob(C, id, S.band, { ai: S.ai[id] });
        return '<label class="kq-job' + (on ? ' on' : '') + '"><input type="checkbox" value="' + id + '"' + (on ? ' checked' : '') + '/><span>' + esc(j.name) + (likely.indexOf(id) !== -1 ? ' <i class="kq-pop">Likely</i>' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<div class="kq-svcs" style="margin-top:12px">' + tyBtn('ex-unsure', '1', 'Not sure which part', 'We\u2019ll have a look on the ramp and price it before doing anything', S.mech.indexOf('exhaust-check') !== -1) + '</div>' +
      '<p class="kq-help" style="margin-top:10px">Need a custom or performance exhaust made up? Tell us in the notes and we\u2019ll put you on the list.</p>' + grid;
    var ok = picked.length || S.mech.indexOf('exhaust-check') !== -1;
    return h + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="ex-prob" data-v="">Back</button>' +
      '<button type="button" class="kq-btn kq-btn-main' + (ok ? '' : ' kq-btn-off') + '"' + (ok ? ' data-act="to-estimate"' : '') + '>' + (ok ? 'Next' : 'Pick a part or \u201cnot sure\u201d') + '</button></div>';
  }

  /* 27 Dec 2026 (Logan): MOT funnel — MOT only, or add an oil and filter change, or a service (MOT £21 with full/major).
     Then optional "anything you know needs doing?" ticks, then details → price → slot. */
  function motPage() { return S.flow === 'mechanical' && root.dataset.job === 'mot' && root.dataset.motFunnel === '1'; }
  var MOT_OPTS = [['', 'MOT only', 'Just the test'], ['oil-filter-change', 'MOT + oil and filter change', 'Fresh oil and a new filter while it\u2019s in'],
    ['service-interim', 'MOT + interim service', 'Oil, filter and a 25-point check'], ['service-full', 'MOT + full service', 'Our usual recommendation \u2014 MOT drops to \u00a321'],
    ['service-major', 'MOT + major service', 'Everything, plus plugs and brake fluid \u2014 MOT drops to \u00a321']];
  var MOT_KNOWN = [['tyres', 'Tyres look worn'], ['brakes', 'Brakes noisy or soft'], ['light', 'A warning light is on'], ['bulbs', 'A bulb is out'],
    ['wipers', 'Wipers smear or a chip in the screen'], ['exhaust', 'Exhaust is loud or smoky'], ['none', 'Nothing I know of']];
  // 29 Dec 2026 (Logan: "it must figure out if it's a class 4 or class 7 MOT first — the add-ons after").
  // Class 4 £50, class 7 £55, both outside VAT. The £21-with-a-service deal is class 4 only.
  function motFee() { return S.motClass === '7' ? 55 : 50; }
  function motOptPrice(id) {
    var mot = (S.motClass !== '7' && (id === 'service-full' || id === 'service-major')) ? 21 : motFee();
    if (!id) return '\u00a3' + motFee();
    try { var l = E.priceJob(C, id, svcBandId(), { oil: S.oil, parts: S.parts }); if (typeof l.low === 'number') return 'from \u00a3' + Math.round(l.low + mot); } catch (e) {}
    return '';
  }
  function viewMot() {
    var grid = '<style>.kq-svcs{display:grid;gap:10px}</style>', v = S.vehicle || {}, days = motDays(v);
    if (!S.motClass) {
      return '<h2 class="kq-h">What are we testing?</h2><p class="kq-help">This sets which MOT it needs.</p><div class="kq-svcs">' +
        [['4', 'Car, or a van up to 3,000kg', 'Class 4 MOT \u2014 \u00a350'], ['7', 'Van over 3,000kg, up to 3,500kg', 'Class 7 MOT \u2014 \u00a355 (most Transits, Sprinters and Crafters)']].map(function (x) {
          return '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;justify-content:flex-start;width:100%;white-space:normal" data-act="mot-class" data-v="' + x[0] + '"><span><b>' + esc(x[1]) + '</b><small style="display:block;font-weight:400;opacity:.75">' + esc(x[2]) + '</small></span></button>';
        }).join('') + '</div>' + grid + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="car">Back</button></div>';
    }
    if (!S.motStep) {
      var due = motWhen(v) ? '<p class="kq-help">' + (days < 0 ? 'Your MOT ran out on <b>' + esc(motWhen(v)) + '</b> \u2014 the car can\u2019t be driven except to a booked test.' : 'Your MOT runs out on <b>' + esc(motWhen(v)) + '</b>' + (days <= 30 ? ' \u2014 ' + esc(motHowLong(days)) : '') + '. You can test up to a month early and keep the same date.') + '</p>' : '';
      var cur = S.mech.filter(function (id) { return id !== 'mot'; })[0] || '';
      return '<h2 class="kq-h">Just the MOT, or add something?</h2>' + due + '<div class="kq-svcs">' +
        MOT_OPTS.map(function (x) { if (S.motClass === '7') x = [x[0], x[1], String(x[2]).replace(' \u2014 MOT drops to \u00a321', '')]; return '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;justify-content:space-between;width:100%;white-space:normal' + (S.motPicked && cur === x[0] ? ';outline:2px solid currentColor' : '') + '" data-act="mot-opt" data-v="' + x[0] + '"><span><b>' + esc(x[1]) + '</b><small style="display:block;font-weight:400;opacity:.75">' + esc(x[2]) + '</small></span><em style="font-style:normal;opacity:.85">' + esc(motOptPrice(x[0])) + '</em></button>'; }).join('') +
        '</div>' + grid + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="mot-class" data-v="">Back</button></div>';
    }
    var k = S.motKnown || [];
    return '<h2 class="kq-h">Anything you already know needs doing?</h2><p class="kq-help">Optional \u2014 it helps us have the parts ready so you\u2019re not waiting if it fails.</p><div class="kq-svcs">' +
      MOT_KNOWN.map(function (x) { var on = k.indexOf(x[0]) !== -1; return '<label class="kq-addon' + (on ? ' on' : '') + '"><input type="checkbox" class="kq-motknown" data-motknown="' + x[0] + '"' + (on ? ' checked' : '') + '/><span><b>' + esc(x[1]) + '</b></span></label>'; }).join('') +
      '</div>' + grid + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="mot-step" data-v="0">Back</button><button type="button" class="kq-btn kq-btn-main" data-act="to-estimate">Show my price</button></div>';
  }

  /* 27 Dec 2026 (Logan): cosmetic funnel — coilovers, lowering springs, body kits, starlights and alloy wheels.
     No wrapping, no tinting. Starlight hands over to its own package picker. */
  function cosmeticPage() { return S.flow === 'mechanical' && root.dataset.cosmetic === '1'; }
  var COS = [['coilovers', 'Coilovers fitted', 'Adjustable height and damping, set up for you'], ['lowering-springs', 'Lowering springs fitted', 'A lower stance with a sharper ride'],
    ['starlight', 'Starlight headliner', 'Fibre-optic stars in your roof'], ['alloy-fit', 'New alloy wheels', 'Supplied and fitted to your car'], ['body-kit', 'Body kit', 'Supplied, fitted and painted']];
  var KIT_PKGS = [['full', 'Full body kit', 'Front splitter, side skirts, rear diffuser and spoiler'], ['half', 'Half kit — front and back', 'Front splitter and rear diffuser'],
    ['front', 'Front only', 'Front splitter / lip'], ['rear', 'Back only', 'Rear diffuser and spoiler'], ['skirts', 'Side skirts only', '']];
  var COS_JOBS = ['coilovers', 'lowering-springs', 'body-kit'].concat(['full', 'half', 'front', 'rear', 'skirts'].reduce(function (a, k) { return a.concat(['gloss', 'colour', 'unsure'].map(function (f) { return 'kit-' + k + '-' + f; })); }, [])).concat([ 'alloy-fit', 'alloy-refurb-1', 'alloy-refurb-2', 'alloy-refurb-4']);
  function viewCosmetic() {
    var grid = '<style>.kq-svcs{display:grid;gap:10px}</style>';
    var price = function (id) { try { var l = E.priceJob(C, id, S.band, { parts: S.parts }); return typeof l.low === 'number' ? range(l.low, l.high) : 'we price it'; } catch (e) { return ''; } };
    if (S.cosWhat === 'alloys') {
      return '<h2 class="kq-h">Alloy wheels \u2014 what do you need?</h2><div class="kq-svcs">' +
        [['alloy-refurb-1', 'Refurbish 1 wheel'], ['alloy-refurb-2', 'Refurbish 2 wheels'], ['alloy-refurb-4', 'Refurbish all 4'], ['alloy-fit', 'Fit new alloy wheels']].map(function (x) {
          return '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;justify-content:space-between;width:100%" data-act="cos-job" data-v="' + x[0] + '"><b>' + esc(x[1]) + '</b><em style="font-style:normal;opacity:.85">' + esc(price(x[0])) + '</em></button>';
        }).join('') + '</div><p class="kq-help" style="margin-top:8px">Refurbs are for scuffed or kerbed rims. We don\u2019t repair bent, buckled or cracked wheels.</p>' + grid +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="cos-what" data-v="">Back</button></div>';
    }
    /* 27 Dec 2026 (Logan): body kit — ask which package: full kit, half (front + back), front only, back only. */
    if (S.cosWhat === 'body-kit' && !S.kitPkg) {
      /* 29 Dec 2026 (Logan): 3D preview of each package (kit3d.js). Hover or tap-and-hold a card to show it. */
      setTimeout(function () {
        var box = document.getElementById('kq-kit3d'); if (!box) return;
        var mdl = String(S.model || '').toLowerCase();
        var shp = /\b(q[2-8]|x[1-7]|gl[abcse]|ml|tiguan|touareg|t-?roc|t-?cross|taigo|qashqai|juke|x-?trail|kuga|puma|ecosport|sportage|tucson|kona|santa|rav4|c-?hr|evoque|velar|range|discovery|defender|xc[0-9]+|cr-?v|hr-?v|captur|kadjar|arkana|kodiaq|karoq|kamiq|ateca|arona|tarraco|macan|cayenne|mokka|crossland|grandland|3008|5008|2008|duster|sorento|niro|outlander|eclipse)\b/.test(mdl) ? 'suv'
          : /(touring|avant|estate|sportwagen|tourer|variant|\bsw\b|combi)/.test(mdl) ? 'estate'
          : /\b(m2|m4|m8|tt|911|supra|gr86|brz|mustang|camaro|rcz|scirocco|coupe|cls|amg gt|z4|mx-?5|boxster|cayman|r8|i8)\b/.test(mdl) ? 'coupe'
          : /\b(golf|polo|up|fiesta|focus|ka|corsa|astra|adam|a1|a3|1 series|118|120|116|clio|megane|zoe|i10|i20|i30|yaris|aygo|auris|micra|leaf|fabia|scala|leon|ibiza|mini|cooper|hatch|500|punto|panda|a-?class|a1[0-9]{2}|c3|c1|208|108|swift|jazz|civic|picanto|rio|ceed|mazda2|mazda3|ds3|mii|citigo)\b/.test(mdl) ? 'hatch' : 'saloon';
        var go3 = function () { window.KitPreview && window.KitPreview.mount(box, { colour: (S.vehicle || {}).colour, shape: shp }); };
        if (window.KitPreview) go3(); else { var sc = document.createElement('script'); sc.src = '/kit3d.js?v=3'; sc.onload = go3; document.head.appendChild(sc); }
        Array.prototype.forEach.call(document.querySelectorAll('[data-act="kit-pkg"]'), function (b) {
          var v = b.getAttribute('data-v'); if (!v) return;
          b.addEventListener('mouseenter', function () { window.KitPreview && window.KitPreview.show(v, true); });
          b.addEventListener('focus', function () { window.KitPreview && window.KitPreview.show(v, true); });
          b.addEventListener('mouseleave', function () { window.KitPreview && window.KitPreview.show(v, false); });
        });
      }, 0);
      return '<h2 class="kq-h">Which body kit package?</h2>' +
        '<div style="position:relative;margin:4px 0 12px;border-radius:14px;background:linear-gradient(#f6f7f9,#eceef2);overflow:hidden">' +
        '<div id="kq-kit3d" style="height:240px"></div>' +
        '<p class="kq-kit3d-label" style="position:absolute;left:12px;bottom:6px;margin:0;font-size:.85em;font-weight:700;color:#d0362b"></p></div>' +
        '<div class="kq-svcs">' + KIT_PKGS.map(function (x) { return tyBtn('kit-pkg', x[0], x[1], x[2], false); }).join('') + '</div>' + grid +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="cos-what" data-v="">Back</button></div>';
    }
    if (S.cosWhat === 'body-kit' && !S.kitFinish) {
      return '<h2 class="kq-h">What finish?</h2><div class="kq-svcs">' +
        tyBtn('kit-finish', 'gloss-black', 'Gloss black', 'The usual sporty look \u2014 no painting needed', false) +
        tyBtn('kit-finish', 'colour', 'Painted to match the car', 'Sprayed in your car\u2019s colour in our paint booth', false) +
        tyBtn('kit-finish', 'unsure', 'Not sure yet', 'We\u2019ll talk you through it', false) + '</div>' + grid +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="kit-pkg" data-v="">Back</button></div>';
    }
    var picked = S.mech.filter(function (id) { return COS_JOBS.indexOf(id) !== -1; })[0];
    if (picked) {
      var j = E.findJob(C, picked) || {};
      var kitLine = /^kit-|^body-kit$/.test(picked) ? '<p class="kq-help"><b>' + esc(((KIT_PKGS.filter(function (x) { return x[0] === S.kitPkg; })[0]) || [0, ''])[1]) + '</b> \u00b7 ' + esc({ 'gloss-black': 'Gloss black', colour: 'Painted to match', unsure: 'Finish to discuss' }[S.kitFinish] || '') + '</p>' : '';
      return '<h2 class="kq-h">' + esc(j.name || '') + '</h2>' + kitLine + '<p class="kq-help">' + esc(j.note || '') + '</p>' + /* 29 Dec 2026 (Logan): no price here either. */
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="cos-what" data-v="">Back</button><button type="button" class="kq-btn kq-btn-main" data-act="to-estimate">' + (j.type === 'enquiry' ? 'Send it to us' : 'Show my price') + '</button></div>';
    }
    return '<h2 class="kq-h">What are you after?</h2><div class="kq-svcs">' + COS.map(function (x) {
        var pr = ''; /* 29 Dec 2026 (Logan): no prices on this list — they see the price at the end. */
        return '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;justify-content:space-between;width:100%;white-space:normal" data-act="cos-what" data-v="' + x[0] + '"><span><b>' + esc(x[1]) + '</b><small style="display:block;font-weight:400;opacity:.75">' + esc(x[2]) + '</small></span><em style="font-style:normal;opacity:.85">' + esc(pr) + '</em></button>';
      }).join('') + '</div>' +
      /* 29 Dec 2026 (Logan): "it's new alloy wheels — refurbs fall into bodywork". */
      '<p class="kq-help" style="margin-top:8px">Scuffed or kerbed alloys? Refurbs are priced on our <a href="/price-bodywork">bodywork page</a>.</p>' +
      grid + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="car">Back</button></div>';
  }

  function viewMech() {
    if (cosmeticPage()) return viewCosmetic();
    if (motPage()) return viewMot();
    if (exhaustPage()) return viewExhaust();
    if (repairsPage()) return viewRepairs();
    if (svcPage()) return viewService();
    var groups = [{ id: 'servicing', label: 'Servicing & MOT' }, { id: 'mechanical', label: 'Repairs' }];
    var h = '<h2 class="kq-h">Build your job card</h2><p class="kq-help">Tick everything you need. Prices are for ' + esc(vehicleName()) + '.</p>';
    groups.forEach(function (g) {
      var jobs = C.jobs.filter(function (j) { return j.cat === g.id && (!j.group || ['Brakes', 'Exhaust'].indexOf(j.group) !== -1); });
      if (!jobs.length) return;
      h += '<h3 class="kq-sub">' + esc(g.label) + '</h3>';
      h += '<div class="kq-jobs">' + jobs.map(function (j) {
        var isSvc = SERVICE_IDS.indexOf(j.id) !== -1;
        var on = S.mech.indexOf(j.id) !== -1;
        var band = isSvc ? svcBandId() : S.band;
        var hint;
        if (isSvc && !band) {
          hint = 'tell us your engine size';
        } else {
          var p = E.priceJob(C, j.id, band, { ai: S.ai[j.id], oil: isSvc ? S.oil : undefined, parts: isSvc ? S.parts : undefined });
          hint = p.kind === 'fixed' ? (p.label || money(p.low))
               : typeof p.low === 'number'
                 ? (isSvc && !S.oil ? range(p.low, p.high) : 'from ' + money(p.low))
                 : p.kind === 'diagnose' ? 'check first' : 'we’ll quote';
        }
        return '<label class="kq-job' + (on ? ' on' : '') + '"><input type="checkbox" value="' + j.id + '"' + (on ? ' checked' : '') + '/><span>' + esc(j.name) + '</span><em>' + esc(hint) + '</em></label>';
      }).join('') + '</div>';
      if (g.id === 'servicing') h += addonUI() + motBundleUI();
    });
    // No gate on engine size any more: it is derived from the car size the customer has already
    // given, and confirmed on the next page. The guard that used to sit here existed because an
    // unknown engine size silently dropped the service and left a £21 MOT standing on its own -
    // which cannot happen now the size is always known.
    var label = !S.mech.length ? 'Pick at least one' : 'Next (' + S.mech.length + ')';
    return h + nav('flow', 'to-estimate', label, !S.mech.length);
  }

  /* How the work gets done, on a page of its own after the job card.
     This lived inline twice and was wrong both times: buried under the job list it was missed,
     and hoisted above it the customer met three questions before the thing they came to read.
     On its own page, after Next, each question gets asked once and the job list stays clean. */
  /* Only servicing prices move on oil, parts and engine size, so only a service earns this page.
     Someone here for brake pads goes straight from the job card to their price. */
  /* True when there is a service in the basket. The oil question only makes sense then. */
  function hasService() {
    return S.mech.some(function (id) { return SERVICE_IDS.indexOf(id) !== -1; });
  }

  /* What picking OEM actually adds across everything currently ticked - the service and the
     repairs together. Priced by running the basket twice rather than by quoting the servicing
     difference and hoping it covers the rest, which is what it used to do. */
  function partsUplift() {
    var lo = 0;
    ['aftermarket', 'oem'].forEach(function (grade, i) {
      var sum = 0;
      S.mech.concat(dueJobIds()).forEach(function (id) {
        try {
          var isSvc = SERVICE_IDS.indexOf(id) !== -1;
          var l = E.priceJob(C, id, isSvc ? (svcBandId() || S.band) : S.band,
            { parts: grade, oil: S.oil || 'standard', ai: (S.ai || {})[id] });
          sum += l.low || 0;
        } catch (e) { /* an unknown job must not take the whole page down */ }
      });
      if (i === 0) lo = sum; else lo = sum - lo;
    });
    return Math.max(0, Math.round(lo));
  }

  function optionsNeeded() {
    if (S.flow !== 'mechanical' || !S.mech.length) return false;
    // 29 Dec 2026 (Logan): coilovers etc. have no "OEM" and no Castrol — no parts/oil page on the cosmetic funnel.
    if (cosmeticPage()) { S.parts = 'aftermarket'; S.oil = S.oil || 'standard'; return false; }
    // Ask whenever either question has something to change: a service for the oil, or any job
    // carrying parts for the grade. A repair-only basket used to skip this page entirely, so
    // there was no way to ask for OEM brake pads.
    return hasService() || partsUplift() > 0;
  }

  function viewOptions() {
    // These two choices change the SERVICING price and nothing else: partsGrade is only read by
    // svcPrice in the engine, so a brake job's parts figure is unaffected by picking OEM here.
    // The page used to ask "Which parts?" with no scope at all, which on a basket holding a
    // service and a repair reads as though it covered both - someone choosing OEM would
    // reasonably expect OEM brake pads and not get them.
    // The parts choice now covers the whole job card rather than the service alone, so the page
    // no longer has to carve out an exception for repairs. The oil question still only appears
    // where there is a service, because nothing else on the card takes oil.
    var n = S.mech.length;
    var scope = hasService()
      ? '<p class="kq-help">' + (oilUI() ? 'Two quick choices' : 'One quick choice') +
        ', then your price.</p>'
      : '<p class="kq-help">One quick choice about the parts we fit' +
        (n > 1 ? ' on all ' + n + ' jobs' : '') + ', then your price.</p>';

    return '<h2 class="kq-h">How would you like it done?</h2>' + scope +
      '<div class="kq-basis">' + engineSizeUI() + partsUI() + oilUI() + '</div>' +
      nav('build', 'to-estimate', 'Show my price');
  }

  function jobName(id) {
    var j = E.findJob(C, id);
    return j ? j.name.toLowerCase() : 'your service';
  }
  function listNames(ids) {
    var n = ids.map(jobName);
    return n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  }

  /* 26 Dec 2026 (Logan): tyres one question at a time — 1 size, 2 how many + which axle, 3 budget / mid / premium
     with a fitted price each, 4 add-ons, then details → price → slot (deposit only over £100). */
  var TY_ADDS = [['alignment', 'Wheel alignment', 'Stops new tyres wearing on one edge. Advised with 2 or 4 new tyres.'],
    ['tpms', 'Tyre pressure sensor', 'If your tyre pressure light is on, a sensor may need replacing.'],
    ['puncture', 'Puncture check on the others', 'We check the rest for nails and slow leaks while it\u2019s in.']];
  // 29 Dec 2026 (Logan): wheel alignment £120, tyre pressure sensor £60–£90 fitted, puncture check on the others £10 (inc VAT).
  var TY_ADD_PRICE = { alignment: [120, 120], tpms: [60, 90], puncture: [10, 10] };
  function tyBtn(act, v, label, sub, on) {
    return '<button type="button" class="kq-btn kq-btn-ghost" style="text-align:left;width:100%;white-space:normal;flex-direction:column;align-items:flex-start;justify-content:center' + (on ? ';outline:2px solid currentColor' : '') + '" data-act="' + act + '" data-v="' + v + '"><b>' + esc(label) + '</b>' + (sub ? '<small style="display:block;font-weight:400;opacity:.75">' + esc(sub) + '</small>' : '') + '</button>';
  }
  function viewTyres() {
    var T = C.tyres, sz = S.tyre, st = S.tyStep || 0;
    var ownBack = '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="' + (pageOwnsFlow() ? 'car' : 'flow') + '">Back</button></div>';
    /* 26 Dec 2026 (Logan): "first ask if they need a tyre replacement or a tyre repair". */
    if (!S.tyMode) {
      return '<h2 class="kq-h">Do you need new tyres or a puncture repair?</h2><div class="kq-svcs">' +
        tyBtn('ty-mode', 'replace', 'New tyres', 'Worn, damaged or failed the MOT', false) +
        tyBtn('ty-mode', 'repair', 'Puncture repair', 'A nail, screw or slow leak', false) + '</div><style>.kq-svcs{display:grid;gap:10px}</style>' + ownBack;
    }
    if (S.tyMode === 'repair') {
      var rp = E.priceJob(C, 'puncture-repair', S.band, {});
      if (S.tyHole === 'edge') {
        return '<h2 class="kq-h">That one can\u2019t be repaired, sorry</h2><p class="kq-help">By law (British Standard BS AU 159) a puncture near the edge or in the sidewall can\u2019t be safely repaired \u2014 the tyre has to be replaced.</p><div class="kq-svcs">' +
          tyBtn('ty-mode', 'replace', 'Price me a new tyre', '', false) + tyBtn('ty-hole', '', 'Back', '', false) + '</div><style>.kq-svcs{display:grid;gap:10px}</style>';
      }
      if (S.tyHole === 'middle' || S.tyHole === 'unsure') {
        return '<h2 class="kq-h">Puncture repair</h2><p class="kq-help">' + (S.tyHole === 'middle' ? 'Good \u2014 that can usually be repaired.' : 'We\u2019ll check it first. If it can\u2019t be repaired, we\u2019ll price a new tyre and ask you before doing anything.') + ' We plug and patch it from the inside and rebalance the wheel.</p>' +
          '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="ty-hole" data-v="">Back</button><button type="button" class="kq-btn kq-btn-main" data-act="to-estimate">Get my price</button></div>';
      }
      return '<h2 class="kq-h">Where\u2019s the puncture?</h2><p class="kq-help">A repair is ' + esc(rp && rp.label ? rp.label : '') + ' if it\u2019s in the middle of the tread.</p><div class="kq-svcs">' +
        tyBtn('ty-hole', 'middle', 'In the middle of the tread', 'The part that touches the road', false) +
        tyBtn('ty-hole', 'edge', 'Near the edge or in the sidewall', '', false) +
        tyBtn('ty-hole', 'unsure', 'Not sure', 'We\u2019ll check it \u2014 if it can\u2019t be repaired we\u2019ll price a new tyre before doing anything', false) +
        '</div><style>.kq-svcs{display:grid;gap:10px}</style><div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="ty-mode" data-v="">Back</button></div>';
    }
    var num = function (arr) { return arr.map(function (n) { return { id: n, label: n }; }); };
    var grid = '<style>.kq-svcs{display:grid;gap:10px}</style>';
    var back = function (to) { return '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="ty-step" data-v="' + to + '">Back</button></div>'; };
    if (st === 0) {
      return '<h2 class="kq-h">What size are your tyres?</h2>' +
        '<p class="kq-help">It\u2019s moulded into the side of the tyre, like <b>205/55 R16</b>.</p>' +
        '<div class="kq-sidewall"><span>' + sz.w + '</span><i>/</i><span>' + sz.p + '</span><i>R</i><span>' + sz.r + (sz.c ? 'C' : '') + '</span></div>' +
        /* 29 Dec 2026 (Logan: "make the tyre number scrollable"): each size is one row you swipe along, the picked
           one centred, instead of a long list down the page. */
        '<label class="kq-label">Width</label><div class="kq-pills kq-tyscroll">' + chips(num(T.widths), sz.w, 'tw') + '</div>' +
        '<label class="kq-label">Profile</label><div class="kq-pills kq-tyscroll">' + chips(num(T.profiles), sz.p, 'tp') + '</div>' +
        '<label class="kq-label">Rim</label><div class="kq-pills kq-tyscroll">' + chips(num(T.rims), sz.r, 'tr') + '</div>' +
        '<style>#kq .kq-tyscroll{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:8px;padding:4px 2px 10px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch}' +
        '#kq .kq-tyscroll>*{flex:0 0 auto;min-width:72px;scroll-snap-align:center;text-align:center;justify-content:center}</style>' +
        (function () { setTimeout(function () { try { [].slice.call(root.querySelectorAll('.kq-tyscroll')).forEach(function (row) {
          var on = row.querySelector('.on, [aria-pressed="true"]'); if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }); } catch (e) {} }, 0); return ''; })() +
        '<label class="kq-label">Run-flat?</label><div class="kq-pills">' + chips([{ id: 'no', label: 'No' }, { id: 'yes', label: 'Yes' }], sz.rf ? 'yes' : 'no', 'trf') + '</div>' +
        // 29 Dec 2026 (Logan: "ask if it's commercial") — van tyres, a C after the rim size (e.g. 215/65 R16C).
        '<label class="kq-label">Commercial (van) tyre? <small style="font-weight:400">\u2014 a <b>C</b> after the size, like 215/65 R16C</small></label><div class="kq-pills">' + chips([{ id: 'no', label: 'No' }, { id: 'yes', label: 'Yes' }], sz.c ? 'yes' : 'no', 'tc') + '</div>' +
        '<div class="kq-svcs" style="margin-top:14px">' + tyBtn('ty-size', 'ok', 'That\u2019s my size', '', false) +
        tyBtn('ty-size', 'unsure', 'I don\u2019t know my size', 'No problem \u2014 we\u2019ll check it from your reg before you come in', S.tyUnsure) + '</div>' + grid +
        '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="ty-mode" data-v="">Back</button></div>';
    }
    if (st === 1) {
      var q = [[1, 'One tyre'], [2, 'Two tyres'], [4, 'All four']];
      var h = '<h2 class="kq-h">How many tyres?</h2><div class="kq-svcs">' + q.map(function (x) { return tyBtn('tq-go', x[0], x[1], '', sz.qty === x[0]); }).join('') + '</div>';
      if (sz.qty === 1 || sz.qty === 2) {
        h += '<label class="kq-label" style="margin-top:14px">Front or back?</label><div class="kq-svcs">' +
          [['front', 'Front'], ['rear', 'Back'], ['unsure', 'Not sure']].concat(sz.qty === 1 ? [] : [['one-each', 'One front, one back']]).map(function (x) { return tyBtn('ty-pos', x[0], x[1], '', sz.pos === x[0]); }).join('') + '</div>';
      }
      return h + grid + back(0);
    }
    if (st === 2) {
      return '<h2 class="kq-h">Which tyres?</h2><p class="kq-help">Fitted and balanced with a new valve. Your price comes at the end' + (S.tyUnsure ? ' \u2014 for a typical ' + sz.w + '/' + sz.p + ' R' + sz.r + ', we\u2019ll confirm your size' : '') + '.</p><div class="kq-tiers">' + T.tiers.map(function (t) {
        var p = E.tyrePrice(C, { width: sz.w, profile: sz.p, rim: sz.r, runflat: sz.rf, commercial: sz.c }, t.id);
        // 29 Dec 2026 (Logan): no price on the tier cards — the price comes at the end.
        return '<button type="button" class="kq-tier' + (sz.tier === t.id ? ' on' : '') + '" data-act="tt-go" data-v="' + t.id + '"><b>' + esc(t.label) + '</b><small>' + esc(t.sub) + '</small></button>';
      }).join('') + '</div>' + back(1);
    }
    var adds = S.tyAdds || [];
    return '<h2 class="kq-h">Anything else while it\u2019s in?</h2><p class="kq-help">Optional \u2014 prices include VAT.</p><div class="kq-svcs">' +
      TY_ADDS.filter(function (x) { return x[0] !== 'alignment' || sz.qty >= 2; }).concat(sz.qty < 2 ? [TY_ADDS[0]] : []).map(function (x) {
        var on = adds.indexOf(x[0]) !== -1;
        return '<label class="kq-addon' + (on ? ' on' : '') + '"><input type="checkbox" class="kq-tyadd" data-tyadd="' + x[0] + '"' + (on ? ' checked' : '') + '/><span><b>' + esc(x[1]) + '</b>' + (x[0] === 'alignment' && sz.qty >= 2 ? ' <i class="kq-pop">Recommended</i>' : '') + '<small>' + esc(x[2]) + '</small></span><em>' + (TY_ADD_PRICE[x[0]] ? range(TY_ADD_PRICE[x[0]][0], TY_ADD_PRICE[x[0]][1]) : 'we price it') + '</em></label>';
      }).join('') + '</div>' + grid +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="ty-step" data-v="2">Back</button><button type="button" class="kq-btn kq-btn-main" data-act="to-estimate">Show my price</button></div>';
  }


  /* Show us where it is, and roughly how big.

     Only asked for damage where the answer changes something -- a dent or a damaged panel. The
     customer taps the panel, drawn on its own and large enough to aim at on a phone, and picks a
     size they can picture. From that we work out whether the repair reaches an edge and has to be
     blended into the panel next door, which is a judgement they should not have to make. */
  function markUI(id, p) {
    var d = S.body[id];
    var dmg = C.bodywork_damage.filter(function (x) { return x.id === d; })[0];
    if (!dmg || !dmg.dent) return '';
    var box = panelBox(id);
    if (!box) return '';
    var pad = Math.max(box.w, box.h) * 0.12;
    var vb = (box.x - pad) + ' ' + (box.y - pad) + ' ' + (box.w + pad * 2) + ' ' + (box.h + pad * 2);
    var m = S.mark[id];
    var r = m ? markSize(m.size).r : 0;
    var blend = m && needsBlend(id, m);

    return '<div class="kq-mark" data-panel="' + id + '">' +
      '<p class="kq-mark-h"><b>Where is it, and how big?</b> Tap the panel to drop a marker.</p>' +
      '<svg class="kq-mark-svg" viewBox="' + vb + '" data-act="mark" data-v="' + id + '" role="button" tabindex="0" ' +
        'aria-label="Tap to show where the damage is on the ' + esc(p.label).toLowerCase() + '">' +
        '<path class="kq-mark-panel" d="' + p.d + '"/>' +
        (m ? '<circle class="kq-mark-ring" cx="' + m.x + '" cy="' + m.y + '" r="' + r + '"/>' +
             '<circle class="kq-mark-dot" cx="' + m.x + '" cy="' + m.y + '" r="2.5"/>' : '') +
      '</svg>' +
      '<div class="kq-mark-sizes">' + MARK_SIZES.map(function (sz) {
        return '<button type="button" class="kq-sizebtn' + (m && m.size === sz.id ? ' on' : '') +
          '" data-act="marksize" data-v="' + id + ':' + sz.id + '"' + (m ? '' : ' disabled') + '>' +
          '<b>' + esc(sz.label) + '</b><small>' + esc(sz.hint) + '</small></button>';
      }).join('') + '</div>' +
      (m
        ? '<p class="kq-mark-out' + (blend ? ' blend' : '') + '">' + (blend
            ? '<b>Close to the edge.</b> The new colour will be carried into the panel next door so the repair does not stop at a hard line. That blending is included.'
            : '<b>Well inside the panel.</b> The repair stays on this panel, so there is nothing to blend into the next one.') + '</p>'
        : '<p class="kq-mark-out kq-mark-wait">Tap the panel above and we will work out whether it needs blending into the next one.</p>') +
      '</div>';
  }


  function wheelsUI() {
    var n = Object.keys(S.wheels).length;
    if (!n) return '';
    var names = CAR_WHEELS.filter(function (w) { return S.wheels[w.id]; })
      .map(function (w) { return w.label.replace(' alloy', ''); });
    return '<div class="kq-dmg kq-dmg-wheel"><div class="kq-dmg-h"><b>' +
      (n === 1 ? '1 alloy wheel' : n + ' alloy wheels') + '</b>' +
      '<button type="button" class="kq-x" data-act="unwheels" data-v="all" aria-label="Clear the wheels">×</button></div>' +
      '<p class="kq-note">' + esc(names.join(', ')) + '. Refinished per wheel &mdash; the price depends on how far gone the rim is, which we confirm when we see them.</p></div>';
  }

  function viewBody() {
    var picked = Object.keys(S.body);

    /* One question before the diagram. It is not a gate - a customer with a kerbed alloy
       answers it in a tap and carries straight on - but it is the only chance to notice
       that this job is a claim rather than a repair, and it has to come before they are
       shown a figure they will then have to be talked out of paying themselves. */
    /* One question, not two.
       -------------------------------------------------------------------------------------
       Logan, 6 Dec: "Kerb post or car park / Something else - make these two questions one.
       Also make them compulsory."

       It was "How did it happen?" and then, only if another driver was involved, "Whose fault
       was it?" - two screens-worth of taps for the one thing we actually need to know, which
       is whether this is a claim or a repair. Folding the fault into the first question's own
       options answers it in a single tap and makes the non-fault route the first thing on the
       list rather than something hidden behind a follow-up.

       It is compulsory now. Unanswered, a non-fault claim gets priced as a cash repair and
       quoted to somebody who may not have to pay a penny of it - which loses them the claim
       and loses us the job. That is worth one tap before the diagram. */
    var CAUSE = [
      ['hit-theirs', 'Another driver hit me', 'and it was not my fault'],
      ['hit-mine',   'Another driver and me', 'my fault, or not settled yet'],
      ['kerb',       'Kerb, post or car park', 'nobody else involved'],
      ['other',      'Something else',        'wear, weather, or I am not sure']
    ];
    // The merged answer is stored as the two fields the rest of the funnel already reads, so
    // the lead, the claim nudge and the adviser's note all keep working unchanged.
    var causeKey = S.cause === 'hit'
      ? (S.bfault === 'theirs' ? 'hit-theirs' : S.bfault ? 'hit-mine' : '')
      : S.cause;
    var h = '<h2 class="kq-h">Tap where it hurts</h2>' +
      /* Once they have answered, the four options collapse to the one they chose. Measured on
         a phone, this step stood 1,094px against an 844px screen, so the question that comes
         next and the button that ends it could not be seen at the same time - which is why the
         price button reads as broken rather than waiting. Logan asked for the friction audit
         on 15 Dec 2026; this is the single biggest saving in it, and nothing is hidden: the
         answer is still on screen and still changes with one tap. */
      '<div id="kq-need-cause">' +
      (causeKey
        ? '<label class="kq-label">How did it happen?</label>' +
          '<div class="kq-pills kq-cause kq-cause-done">' +
          CAUSE.filter(function (c) { return c[0] === causeKey; }).map(function (c) {
            return '<button type="button" class="kq-pill on" data-act="cause-open" data-v="">' +
              '<b>' + c[1] + '</b><small>tap to change</small></button>';
          }).join('') + '</div>'
        : '<label class="kq-label">How did it happen?</label><div class="kq-pills kq-cause">' +
          CAUSE.map(function (c) {
            return '<button type="button" class="kq-pill' + (causeKey === c[0] ? ' on' : '') +
              '" data-act="cause" data-v="' + c[0] + '"><b>' + c[1] + '</b><small>' + c[2] + '</small></button>';
          }).join('') + '</div>') + '</div>';

    /* The whole reason the question is here. On a non-fault claim the costs go to the other
       driver's insurer, so pricing this as a cash repair quotes them for something they may
       not have to pay for at all - and loses us the claim. They can still carry on and get
       the repair price underneath; this is a push, not a trap. */
    if (S.cause === 'hit' && (S.bfault === 'theirs' || S.bfault === 'unsure') && !S.claimNo) {
      h += '<div class="kq-claim"><b>Then don&rsquo;t pay for this yourself.</b>' +
        '<p>If the other driver was at fault, the repair is normally recovered from their insurer ' +
        'rather than from you. Our regulated claims partner handles the claim and we do the car, ' +
        'here in Hackbridge. Two questions and we ring you back.</p>' +
        /* The three things every non-fault customer asks before they will let anybody start a
           claim: can I keep driving, will it cost me my no-claims, and who actually repairs it.
           Left unanswered on this screen they get asked on the phone, which is twenty minutes
           of an adviser's day per enquiry - and plenty of people never ring to ask.

           Each one is written to what is actually true and no further:

           - The replacement car is NOT promised. It is the partner's to arrange and confirm
             against the other side's insurer, and promising one here is a promise KITH is not
             the party to make. Our own courtesy car is £40 a day and is named as such, because
             "courtesy car" said without a price in a claims context reads as free.
           - The no-claims line is conditional, because it is conditional: it turns on liability
             being accepted and on their own policy. KITH does not advise on policies and must
             not be the one telling somebody their premium is safe.
           - "Repaired to insurance standard" is the phrase Logan asked for and the one phrase
             that cannot go on this page: it implies BS10125, which KITH does not hold. What IS
             true is the right to choose your repairer, which is the stronger argument anyway -
             and the 12-month warranty, which a panel shop ties to the insurer rather than to
             the customer. */
        '<ul class="kq-claim-pts">' +
          '<li><b>Something to drive.</b> A replacement vehicle is usually part of a non-fault ' +
            'claim. Our partner arranges that and confirms what you are entitled to &mdash; we ' +
            'will not promise you one from here. If you would rather not wait, our own courtesy ' +
            'car is &pound;40 a day.</li>' +
          '<li><b>Your no-claims.</b> Where the other side&rsquo;s insurer accepts liability and ' +
            'the costs are recovered from them, a non-fault claim should not cost you your ' +
            'no-claims discount. That depends on your own policy, so the partner confirms it ' +
            'with you before anything starts. We do not advise on policies.</li>' +
          '<li><b>Who repairs it.</b> You choose. An insurer cannot make you use their approved ' +
            'network. We are an independent bodyshop &mdash; not on an insurer panel and not ' +
            'BS10125 accredited &mdash; which is why there is no network taking a margin out of ' +
            'your repair. The work carries our own 12-month warranty, to you rather than to them.</li>' +
        '</ul>' +
        '<button type="button" class="kq-btn kq-btn-main" data-act="to-claim">Start the claim instead</button>' +
        /* Dismisses the offer without rewriting how the accident happened. Setting the cause
           back to "kerb" would have been simpler and would have put a false answer into the
           lead - the adviser would ring someone who had been hit by another driver and see
           a kerbing. */
        '<button type="button" class="kq-link" data-act="claim-no">No, just price the repair</button></div>';
    }

    h += '<p class="kq-help">Tap each damaged panel, then tell us what happened to it. Kerbed an alloy? Tap the wheels down the sides.</p>' +
      '<div id="kq-need-panel" class="kq-bodywrap"><svg class="kq-carsvg" viewBox="0 0 260 516" role="group" aria-label="Car diagram: choose the damaged panels">' +
      '<rect x="18" y="8" width="224" height="500" rx="70" fill="#f7f8fa" stroke="#dde1e8" stroke-width="2"/>' +
      '<path class="kq-glass" d="M66 154 L194 154 L188 192 L72 192 Z"/><path class="kq-glass" d="M72 322 L188 322 L194 358 L66 358 Z"/>' +
      CAR_PANELS.map(function (p) {
        return '<path class="kq-panel' + (S.body[p.id] ? ' on' : '') + '" d="' + p.d + '" data-act="panel" data-v="' + p.id + '" tabindex="0" role="button" aria-pressed="' + !!S.body[p.id] + '"><title>' + esc(p.label) + '</title></path>';
      }).join('') +
      CAR_WHEELS.map(function (w) {
        return '<rect class="kq-wheel' + (S.wheels[w.id] ? ' on' : '') + '" x="' + w.x + '" y="' + w.y + '" width="' + w.w +
          '" height="' + w.h + '" rx="8" data-act="wheel" data-v="' + w.id + '" tabindex="0" role="button" aria-pressed="' +
          !!S.wheels[w.id] + '"><title>' + esc(w.label) + '</title></rect>';
      }).join('') + '</svg><div class="kq-bodyside">' +
      wheelsUI() +
      (picked.length ? picked.map(function (id) {
        var p = CAR_PANELS.filter(function (x) { return x.id === id; })[0];
        return '<div class="kq-dmg"><div class="kq-dmg-h"><b>' + esc(p.label) + '</b><button type="button" class="kq-x" data-act="unpanel" data-v="' + id + '" aria-label="Remove ' + esc(p.label) + '">×</button></div>' +
          // What the damage looks like, not what we'll do about it — the repair method is our call.
          '<div class="kq-pills">' + C.bodywork_damage.map(function (d) {
            return '<button type="button" class="kq-pill' + (S.body[id] === d.id ? ' on' : '') + '" data-act="dmg" data-v="' + id + ':' + d.id + '"><b>' + esc(d.label) + '</b>' +
              (d.size ? '<small>' + esc(d.size) + '</small>' : '') + '</button>';
          }).join('') + '</div>' + markUI(id, p) + '</div>';
      }).join('') : '<p class="kq-note">Nothing selected yet. Tap a panel on the car.</p>') +
      adjacentUI() +
      /* A photo CTA used to sit here, while the customer was still tapping panels. It asked them
         to settle a figure they had not been shown yet and competed with the one thing this step
         is for, so the button moved to the estimate step, beside the range.

         What sits here now is the reason rather than the ask. Knowing that a photo narrows the
         price is what makes somebody bother taking one, and this is the only moment we know they
         are standing at the car - they are tapping the panel they can see. The button to send it
         is one step away, so nothing competes with finishing this step. */
      (picked.length ? '<p class="kq-note kq-photohint">Standing at the car? Take a photo of the damage now. ' +
        'You can send it on the next step, and it lets us price the panel at one figure instead of a range.</p>' : '') +
      '</div></div>';
    // The count has to include the wheels, or a customer who picked two alloys and a door is told
    // we are pricing one thing.
    var items = picked.length + Object.keys(S.wheels).length;
    /* Compulsory, as Logan asked: no panels and no "how did it happen" means no price. The
       button says which of the two is missing rather than sitting greyed out with no reason,
       because a dead button with no explanation is the one people tap twice and then leave. */
    var saidHow = !!S.cause;
    // 29 Dec 2026 (Logan): they must press "that's all the damage" to state what they've put is true — every time, in red.
    var waiting = adjWaiting() || (items && saidHow && !S.adjOk);
    var ready = items && saidHow && !waiting;
    var label = !items ? 'Tap a panel or a wheel'
      : !saidHow ? 'Tell us how it happened'
      : waiting ? 'Answer the question above'
      : 'Show my price (' + items + ')';
    var need = !items ? '#kq-need-panel' : !saidHow ? '#kq-need-cause' : waiting ? '#kq-need-adj' : '';
    /* The answer that ends the adjacent-panel question now sits IN the button row, directly
       beside the price button it releases - not above it and not up among the panel chips,
       where it read as a third panel. Logan, 9 Dec 2026. */
    var extra = '';
    if (items && saidHow) {
      extra = '<button type="button" class="kq-btn kq-adj-done' + (S.adjOk ? ' on' : '') + '" style="' + (S.adjOk ? 'background:#1f8a4c;border-color:#1f8a4c;color:#fff' : 'background:#fff;border:2px solid #d0362b;color:#d0362b;font-weight:800') + '"' +
        ' data-act="adj-ok">' + (S.adjOk ? '&#10003; Confirmed &mdash; that&rsquo;s all the damage' : 'I confirm that&rsquo;s all the damage on the car') +
        '</button>';
      /* With the answer sitting right there, "Answer the question above" points at nothing -
         the question is beside it, not above. The count says what is waiting instead. */
      if (waiting) label = S.adjOk ? 'Show my price (' + items + ')' : 'Confirm the damage first';
    }
    return h + nav('flow', 'to-estimate', label, !ready, need, extra);
  }

  /* The question that stops a two-panel job being priced as one. Tapping a neighbour records a
     carry, not a second damaged panel: the shop cuts into it and blends the colour out across
     where the damage reaches, so it is charged at double the ordinary blend rather than at the
     panel rate (Logan, 6 Dec 2026). Both figures are worked out from the catalogue so the
     sentence and the arithmetic cannot drift apart. */
  function adjacentUI() {
    if (!Object.keys(S.body).length) return '';
    var nb = neighbours(), chosen = carryLabels();
    if (!nb.length && !chosen.length) return '';
    var vat = Number((C && C.vat_rate) || 0.2) + 1;
    var blendInc = Math.round(Number(((C && C.body_blend_ex_vat) || {})['default'] || 50) * vat);
    var carryInc = Math.round(Number((C && C.body_carry_blend_ex_vat) || 100) * vat);
    return '<div id="kq-need-adj" class="kq-adj' + (S.adjOk ? ' done' : '') + '">' +
      '<p class="kq-adj-h"><b>Does the damage carry onto a panel next to it?</b> ' +
      'Look along the car. If a scratch or dent runs over the gap onto the next panel, we have ' +
      'to blend the colour out across that one too.</p>' +
      (chosen.length ? '<div class="kq-pills">' + CAR_PANELS.filter(function (p) { return S.carry[p.id]; })
        .map(function (p) {
          return '<button type="button" class="kq-pill on" data-act="adj-undo" data-v="' + p.id + '">' +
            '<b>' + esc(p.label) + '</b><small>blended onto &mdash; tap to undo</small></button>';
        }).join('') + '</div>' : '') +
      /* "No, that's all the damage" used to sit in this row as a third pill beside the panels.
         It is not a panel, it is the answer that ends the question and releases the price
         button - so it now lives directly above that button instead, where somebody who has
         finished is already looking. Logan, 8 Dec 2026. */
      '<div class="kq-pills">' + nb.map(function (n) {
        return '<button type="button" class="kq-pill" data-act="adj-add" data-v="' + n.id + ':' + n.from + '">' +
          '<b>+ ' + esc(panelById(n.id).label) + '</b><small>it runs onto this</small></button>';
      }).join('') + '</div>' +
      '<p class="kq-note">A panel the damage runs onto is cut in and blended, not painted whole, ' +
      'so it is ' + money(carryInc) + ' rather than a second panel. Even where nothing has spread, ' +
      'the new paint is usually blended into the panel beside it so the colour matches &mdash; that ' +
      'is ' + money(blendInc) + ' a panel and is already in your price.</p></div>';
  }

  /* 27 Dec 2026 (Logan): "tuning should be just stage one and stage two". Coilovers, springs, body kits and starlights
     belong with the cosmetic work, so no add-ons here. One question at a time: stage → engine (+ optional bhp) → price. */
  function viewTune() {
    var T = C.tuning, grid = '<style>.kq-svcs{display:grid;gap:10px}</style>';
    S.tune.addons = [];
    if (!S.tuneStep) {
      return '<h2 class="kq-h">Stage 1 or Stage 2?</h2><p class="kq-help">Not sure? If your car is standard, it\u2019s Stage 1.</p><div class="kq-tiers">' + T.stages.map(function (st) {
        return '<button type="button" class="kq-tier' + (S.tune.stage === st.id && S.tunePicked ? ' on' : '') + '" data-act="ts-go" data-v="' + st.id + '">' +
          '<b>' + esc(st.label) + (st.flag ? ' <i class="kq-flag">' + esc(st.flag) + '</i>' : '') + '</b><small>' + esc(st.text) + '</small>' +
          /* 29 Dec 2026 (Logan): no price on the stage cards — they see it at the end. */ '</button>';
      }).join('') + '</div>' + '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="' + (pageOwnsFlow() ? 'car' : 'flow') + '">Back</button></div>';
    }
    return '<h2 class="kq-h">What engine is it?</h2><p class="kq-help">Gains shown are typical for that engine type \u2014 an estimate, as we don\u2019t do dyno runs.</p>' +
      '<label class="kq-label">Engine</label><div class="kq-pills">' + chips(T.fuels.map(function (f) { return { id: f.id, label: f.label }; }), S.tune.fuel, 'tf') + '</div>' +
      '<label class="kq-label" for="kq-bhp">Standard power <span class="kq-opt">(bhp, optional \u2014 shows your gain)</span></label>' +
      '<input class="kq-input kq-narrow-in" id="kq-bhp" inputmode="numeric" maxlength="4" placeholder="e.g. 150" value="' + esc(S.tune.bhp) + '"/>' +
      (S.power ? gauge(S.power) : '') + grid +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="tune-step" data-v="0">Back</button><button type="button" class="kq-btn kq-btn-main" data-act="to-estimate">Show my price</button></div>';
  }
  function gauge(p) {
    var max = Math.max(200, Math.ceil(p.high * 1.15 / 50) * 50), cx = 120, cy = 118, r = 92;
    function pt(v) { var a = Math.PI * (1 - v / max); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; }
    function arc(v) { var q = pt(v); return 'M' + (cx - r) + ' ' + cy + ' A' + r + ' ' + r + ' 0 0 1 ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
    return '<div class="kq-gauge"><svg viewBox="0 0 240 140" aria-label="Power before and after">' +
      '<path d="' + arc(max) + '" fill="none" stroke="#e4e6ea" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + arc(p.stock) + '" fill="none" stroke="#9aa1ad" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + arc(p.high) + '" fill="none" stroke="#dc2626" stroke-width="6" stroke-linecap="round" opacity=".35"/>' +
      '<path d="' + arc(p.low) + '" fill="none" stroke="#dc2626" stroke-width="14" stroke-linecap="round"/>' +
      '</svg><div><b>' + p.low + '–' + p.high + ' bhp</b><span>from ' + p.stock + ' bhp standard</span></div></div>';
  }

  /* A page that declares its own service never shows the service chooser - not on the way in,
     and not on the way back either. Back from the panels on the bumper page used to land on
     "What does it need? Mechanical / Tyres / Bodywork / Tuning / Recovery / Accident
     management", which is six ways off a page somebody reached by clicking an advert about a
     scuffed bumper. The step is hidden from the progress bar on those pages already; this
     makes Back agree with it and send them to the registration instead. */
  function pageOwnsFlow() {
    var pf = root && root.dataset ? root.dataset.flow : '';
    return !!(pf && FLOWS[pf]);
  }
  /* A blocked Next used to carry the `disabled` attribute. That kills the click event, so
     tapping it did nothing at all - and on the one-screen funnel the question actually
     holding them up is often scrolled off the top, so the label naming it ("Tell us how it
     happened") is not even on screen. Logan hit exactly that: a button that looks live,
     does nothing, and gives no clue where to go (7 Dec 2026).
     It now stays clickable and carries aria-disabled plus the id of the block that is
     missing an answer, so the tap scrolls them to that question and flashes it. */
  function nav(back, act, label, disabled, need, extra) {
    if (back === 'flow' && pageOwnsFlow()) back = 'car';
    return '<div class="kq-nav' + (extra ? ' has-extra' : '') + '">' +
      '<button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="' + back + '">Back</button>' +
      (extra || '') +
      '<button type="button" class="kq-btn kq-btn-main' + (disabled ? ' kq-btn-off' : '') + '" data-act="' + act + '"' +
      (disabled ? ' aria-disabled="true"' + (need ? ' data-need="' + need + '"' : '') : '') +
      '>' + esc(label) + '</button></div>';
  }

  /* Takes them to the question that is blocking the button and makes it obvious which one it
     is. Returns true when it handled the tap, so the caller stops. */
  function nudgeNeed(btn) {
    var sel = btn && btn.dataset ? btn.dataset.need : '';
    var t = sel ? document.querySelector(sel) : null;
    /* Steps that did not name a target: take the first group of choices with nothing picked.
       That is the unanswered question on every step we gate, without each one having to
       carry its own id. */
    if (!t) {
      var groups = root.querySelectorAll('.kq-pills, .kq-jobs');
      for (var i = 0; i < groups.length; i++) {
        if (!groups[i].querySelector('.on, :checked')) { t = groups[i]; break; }
      }
    }
    if (!t) return true;
    try { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { t.scrollIntoView(); }
    t.classList.remove('kq-flash');
    void t.offsetWidth;            // restart the animation if they tap twice
    t.classList.add('kq-flash');
    setTimeout(function () { t.classList.remove('kq-flash'); }, 1600);
    return true;
  }

  /* ---------- build the lines ---------- */
  function compute() {
    var lines = [];
    if (S.flow === 'mechanical') {
      // Service levels price off engine size and the chosen oil; everything else off body size.
      // And an MOT costs £21 rather than £50 when it rides along with a full or major service,
      // so the figure in the total has to match the one the button offered.
      // Two passes, deliberately. A service line is dropped when we don't know the engine
      // size, and the first version of this worked the MOT discount out from what was TICKED
      // rather than from what actually priced. A customer whose lookup returned no engine
      // capacity therefore lost the service from their quote and kept the £21 MOT — and booked
      // a £21 MOT on its own. The discount is now derived from the lines that survived.
      var priced = S.mech.map(function (id) {
        if (id === 'mot') return null;                       // second pass
        var isSvc = SERVICE_IDS.indexOf(id) !== -1;
        if (isSvc && !svcBandKnown()) return null;
        // Oil stays service-only, because nothing else on the card takes any. Parts do not:
        // the grade applies to a brake job's pads as much as to a service's filters, and
        // withholding it here was why ticking OEM changed the service price and left every
        // repair exactly where it was.
        return E.priceJob(C, id, isSvc ? svcBandId() : S.band,
                          { ai: S.ai[id], oil: isSvc ? S.oil : undefined, parts: S.parts });
      }).filter(Boolean);

      var svcLevels = priced.map(function (l) {
        return { 'service-service-full': 'full', 'service-service-major': 'major',
                 'service-full': 'full', 'service-major': 'major' }[l.id];
      }).filter(Boolean);
      var bundle = E.motWithService(C, svcLevels);

      // Chosen add-ons become lines of their own, priced off the same band data.
      var svcLevelsAll = S.mech.map(function (id) {
        return { 'service-interim': 'interim', 'service-full': 'full',
                 'service-major': 'major', 'oil-filter-change': 'oil-change' }[id];
      }).filter(Boolean);
      var addonLines = (S.addons || []).map(function (id) {
        return E.addonLine(C, id, svcBandId(), { parts: S.parts, levels: svcLevelsAll });
      }).filter(function (l) { return l && l.kind !== 'included'; });

      lines = S.mech.map(function (id) {
        if (id !== 'mot') {
          // jobId first: it is what the line was priced FROM. The two id comparisons are kept for
          // the non-service lines, which carry no jobId.
          return priced.filter(function (l) {
            return l.jobId === id || l.id === id || l.id === 'service-' + id;
          })[0] || null;
        }
        if (bundle && S.motClass !== '7') {
          return { id: 'mot', name: bundle.name, kind: 'fixed', low: bundle.low, high: bundle.low,
                   label: money(bundle.low), note: bundle.note, conditional: true,
                   standalone: bundle.was };
        }
        var ml = E.priceJob(C, 'mot', S.band, { ai: S.ai.mot });
        if (S.motClass === '7' && ml) { ml = Object.assign({}, ml, { low: 55, high: 55, label: '\u00a355', name: 'MOT test (class 7)' }); }
        return ml;
      }).filter(Boolean).concat(addonLines).concat(dueJobIds().map(function (id) {
        var l = apSafeP(function () { return E.priceJob(C, id, S.band, { ai: (S.ai || {})[id], parts: S.parts }); });
        if (l) l.note = (l.note ? l.note + ' · ' : '') + 'Added — due at your mileage';
        return l;
      }).filter(Boolean));
    }
    else if (S.flow === 'tyres' && S.tyMode === 'repair') lines = [E.priceJob(C, 'puncture-repair', S.band, {})];
    else if (S.flow === 'tyres') lines = [E.tyreLine(C, { width: S.tyre.w, profile: S.tyre.p, rim: S.tyre.r, runflat: S.tyre.rf, commercial: S.tyre.c }, S.tyre.tier, S.tyre.qty)].concat((S.tyAdds || []).map(function (id) { var pr = TY_ADD_PRICE[id], nm = (TY_ADDS.filter(function (x) { return x[0] === id; })[0] || [0, id])[1]; return pr ? { id: 'ty-' + id, name: nm, kind: pr[0] === pr[1] ? 'fixed' : 'range', low: pr[0], high: pr[1], label: range(pr[0], pr[1]) } : null; }).filter(Boolean));   // 29 Dec: tyre extras priced
    else if (S.flow === 'bodywork') lines = Object.keys(S.body).map(function (id) {
      var p = CAR_PANELS.filter(function (x) { return x.id === id; })[0];
      var blend = panelBlend(id);
      var line = E.bodyLine(C, p.key, p.label, S.body[id], S.band, blend);
      // What the marker told us about this panel travels with the price, so the estimate can
      // explain the blending rather than leaving the customer to wonder what they paid for.
      if (line) line.blend = blend;
      if (line && S.mark[id]) {
        line.markSize = markSize(S.mark[id].size).label.toLowerCase();
      }
      return line;
    }).filter(Boolean).concat(
      // Damage that has run over a gap: one blend line for all of it, not a panel each.
      [E.carryLine(C, carryLabels())].filter(Boolean)
    ).concat(
      // Kerbed alloys are priced per wheel, alongside whatever the panels come to.
      Object.keys(S.wheels).length ? [E.alloyLine(C, Object.keys(S.wheels).length)].filter(Boolean) : []
    );
    else if (S.flow === 'recovery') {
      var rl = recJob().line;
      lines = rl ? [rl] : [];
    }
    else if (S.flow === 'tuning') {
      var t = E.tuneLines(C, S.tune.fuel, Number(S.tune.bhp) || 0, S.tune.stage, S.tune.addons);
      lines = t.lines; S.power = t.power;
    }
    /* The four package prices used to return early here, so the Christmas discount could not
       come off them: the campaign was bodywork and accident work only, and these figures were
       set as the price of the thing rather than as a rate-card total to discount from.

       Logan put the starlights into the campaign at 15% on 6 Dec 2026, so they now go through
       applyPromo like everything else. Returning early was quietly costing him the offer he had
       just asked for: the headline read the undiscounted £1,000 while the struck-through figure
       above it was grossed up to £1,176, which is a sale with no discount in it and a "was"
       price the customer never could have paid. The rate itself lives in percent_by_flow. */
    else if (S.flow === 'starlight') {
      S.lines = applyPromo(starLines());
      S.totals = E.totals(S.lines);
      return;
    }
    lines = applyPromo(lines);
    /* 29 Dec 2026 (Logan): body kits priced from CT Carbon + 10% when they stock one for this car
       (not for colour-matched kits — CT sells carbon / gloss black). Fitting from catalogue ctcarbon.fit. */
    lines = lines.map(function (l) {
      var m = l && /^kit-(full|half|front|rear|skirts)-(gloss|unsure)$/.exec(l.id || '');
      if (!m || !S.ct || !S.ct.found || S.ct.pkg !== m[1]) return l;
      var cc = C.ctcarbon || {}, mk = Number(cc.markup || 0.10), fit = (cc.fit || {})[m[1]] || 0;
      var lo = Math.round(S.ct.low * (1 + mk) + fit), hi = Math.round(S.ct.high * (1 + mk) + fit);
      var o = {}; for (var k in l) o[k] = l[k];
      o.low = lo; o.high = Math.max(hi, lo); o.kind = 'range';
      o.note = 'CT Carbon kit for your car, supplied and fitted.';
      return o;
    });
    S.lines = lines;
    // Bodywork carries a confirmed band around the total: the same scrape is a different job once it's
    // been looked at, so we show the span we stand behind rather than a figure that will move.
    S.totals = S.flow === 'bodywork' ? E.bodyBand(C, E.totals(lines), lines) : E.totals(lines);
  }

  /* The campaign discount, taken off the price rather than announced next to it.
     ------------------------------------------------------------------------------------------
     The funnel has been showing a "30% off all bodywork" banner over undiscounted figures: the
     customer read the banner, saw £288 for a front bumper, and nothing anywhere took the 30%
     off. A price that contradicts the offer beside it is worse than no offer.

     The campaign lives in quote-catalogue.json under "promo", so it ends by editing one date and
     comes off by deleting one block. Each discounted line keeps its original in .was, which is
     what the summary strikes through, so the saving is checkable rather than asserted. */
  /* The live campaign, as it applies to the funnel the customer is actually in.

     One campaign can run at different rates on different work: Logan put the Christmas offer on
     the starlight headliners at 15% while bodywork stays at 20% (6 Dec 2026). The rate lives in
     percent_by_flow, falling back to percent, so there is still one block to edit and one block
     to delete when the campaign ends. */
  function promoOn() {
    var p = C && C.promo;
    if (!p || !p.percent) return null;
    if (p.ends && new Date(p.ends).getTime() < Date.now()) return null;
    if (p.flows && p.flows.indexOf(S.flow) === -1) return null;
    // The insurer pays the rate card on a claim, so a retail discount does not belong on it.
    if (p.insurance_work === false && S.flow === 'accident') return null;
    var rate = p.percent_by_flow && p.percent_by_flow[S.flow];
    if (!isFinite(Number(rate)) || Number(rate) === Number(p.percent)) return p;
    // A copy, not a mutation: promoOn() is called from render and the catalogue is shared.
    var out = {};
    for (var k in p) out[k] = p[k];
    out.percent = Number(rate);
    return out;
  }

  /* When the campaign closes, in words, worked out from the same timestamp the discount itself
     expires on. The strip used to say "before the end of the month", which was typed in and was
     wrong for every campaign that did not happen to end on the 30th. */
  function promoEndsSaid(p) {
    if (!p || !p.ends) return 'while it is on';
    var end = new Date(p.ends).getTime(), left = Math.ceil((end - Date.now()) / 86400000);
    if (!isFinite(left)) return 'while it is on';
    if (left <= 0) return 'last day';
    if (left === 1) return 'last day is tomorrow';
    return 'book it in before ' + new Date(end).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function applyPromo(lines) {
    var p = promoOn();
    if (!p || !lines || !lines.length) return lines || [];
    var k = (100 - p.percent) / 100;
    return lines.map(function (l) {
      if (!l || typeof l.low !== 'number' || !isFinite(l.low) || !isFinite(l.high)) return l;
      var out = {};
      for (var key in l) out[key] = l[key];
      out.was = { low: l.low, high: l.high };
      out.low = Math.round(l.low * k);
      out.high = Math.round(l.high * k);
      out.promo = p.name;
      return out;
    });
  }
  function fetchAi() {
    if (S.flow !== 'mechanical') return Promise.resolve();
    var want = S.mech.filter(function (id) { var j = E.findJob(C, id); return j && j.ai && !S.ai[id]; });
    if (!want.length || !S.vehicle || !S.vehicle.make) return Promise.resolve();
    /* Eight seconds, not twelve. This call only sharpens the wording on a few jobs, and the
       customer is watching a spinner for every second of it. Long enough for a healthy answer,
       short enough that a sick endpoint is a pause rather than an abandonment. */
    return post('/api/estimate', { vehicle: S.vehicle, model: S.model, band: S.band, jobs: want }, 8000).then(function (r) {
      if (r && r.jobs) Object.keys(r.jobs).forEach(function (id) {
        var a = r.jobs[id];
        if (a && typeof a === 'object') { a.note = E.safeNote(a.note); S.ai[id] = a; }   // filtered again here, not just server-side
      });
    });
  }
  // The KITH pricing Brain — HaynesPro SRTs + SOP v8.0 + AI fallback. Mechanical
  // flow only (bodywork / recovery / tuning use their own catalogue bands).
  // We still compute the local estimate first so the customer sees a number
  // instantly; the Brain's result overwrites S.brainRange + swaps into the
  // headline figure when it lands (usually 3–10s). If Brain fails or the flow
  // isn't mechanical, local estimate stays as the authoritative on-page figure.
  var BRAIN_URL = 'https://mxyrxyhvjndgjqupgstu.supabase.co/functions/v1/brain';
  var BRAIN_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14eXJ4eWh2am5kZ2pxdXBnc3R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTMyNjgsImV4cCI6MjA5Nzc4OTI2OH0.z7F_sUqx56bIcBLxjWFJSP3rT1jhNPAL9_1SWZ7cUog';
  function brainComplaint() {
    // Build a natural-language complaint from the picked jobs + model, so the
    // Brain's identify step has what it needs.
    var bits = S.lines && S.lines.length
      ? S.lines.map(function (l) { return l.name; }).filter(Boolean)
      : [];
    return bits.join(', ') || (FLOWS[S.flow] ? FLOWS[S.flow].label : 'mechanical work');
  }
  /* Bodywork goes to the Brain too (26 Nov 2026). The panels are already known from the car
     diagram, so the Brain prices them straight off the SOP table the director edits - no AI
     call - and the website stops carrying its own copy of the bodywork prices. The local
     catalogue figure stays as the fallback if the Brain cannot be reached. */
  function brainBodywork() {
    var panels = Object.keys(S.body || {}).map(function (id) {
      var p = CAR_PANELS.filter(function (x) { return x.id === id; })[0];
      if (!p) return null;
      var blend = S.mark && S.mark[id] ? needsBlend(id, S.mark[id]) : null;
      return { panel: p.key, label: p.label, damage: S.body[id], blend: panelBlend(id), blend: blend };
    }).filter(Boolean);
    if (!panels.length) return null;
    return { panels: panels, size: S.band || 'medium',
             year: (S.vehicle && Number(S.vehicle.yearOfManufacture)) || null };
  }
  function fetchBrain() {
    var bw = S.flow === 'bodywork' ? brainBodywork() : null;
    if (S.flow !== 'mechanical' && !bw) { S.brainRange = null; S.brainTried = true; return Promise.resolve(); }
    if (bw) return fetchBrainBodywork(bw);
    if (!S.vehicle || !S.vehicle.make) { S.brainRange = null; S.brainTried = true; return Promise.resolve(); }
    var complaint = brainComplaint();
    if (!complaint) { S.brainRange = null; S.brainTried = true; return Promise.resolve(); }
    S.brainLoading = true;
    S.brainTried = true;
    S.brainStartedAt = Date.now();
    S.brainTargetSeconds = 8;
    /* A hard deadline on the Brain. Without one, a call that never answers left the countdown
       sitting on "Almost there…" and the customer playing Snake indefinitely - no price, no
       booking, and nothing on screen admitting anything had gone wrong. Tested by holding the
       request open: it stalls at one second and stays there.

       The local rate-card figure is already computed by the time this runs, so when the deadline
       passes there is a real price to fall back to. Twelve seconds: comfortably past the eight
       the countdown promises, short enough that nobody is still waiting. */
    var brainCtl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var brainTimer = setTimeout(function () {
      if (brainCtl) brainCtl.abort();
      if (S.brainLoading) {
        S.brainLoading = false; S.brainRange = null;
        save(); render();                 // falls through to the local estimate
      }
    }, 12000);
    var vehicle = [S.vehicle.yearOfManufacture, S.vehicle.make, S.model || '', S.vehicle.fuelType || ''].filter(Boolean).join(' ');
    return fetch(BRAIN_URL, {
      method: 'POST',
      signal: brainCtl ? brainCtl.signal : undefined,
      headers: {
        'Content-Type': 'application/json',
        'apikey': BRAIN_KEY, 'Authorization': 'Bearer ' + BRAIN_KEY,
        'x-caller': 'website'
      },
      body: JSON.stringify({
        customer_type: 'retail',
        vehicle: vehicle,
        reg: (S.vehicle && S.vehicle.registrationNumber) || '',
        complaint: complaint
      })
    }).then(function (r) {
      if (!r.ok) { console.warn('[KITH Brain] HTTP ' + r.status); return null; }
      return r.json();
    }).then(function (d) {
      clearTimeout(brainTimer);
      S.brainLoading = false;
      if (d && d.error) console.warn('[KITH Brain] error:', d.error);
      if (d && d.total_range && d.total_range.hi > 0) {
        S.brainRange = { lo: Math.round(d.total_range.lo), hi: Math.round(d.total_range.hi), confidence: d.confidence || 'low', allFirm: !!d.all_firm, usedFallback: !!d.used_ai_fallback };
      } else { S.brainRange = null; }
    }).catch(function (e) {
      clearTimeout(brainTimer);
      console.warn('[KITH Brain] network:', e && e.message);
      S.brainLoading = false; S.brainRange = null;
    });
  }

  function fetchBrainBodywork(bw) {
    S.brainTried = true;
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    var vehicle = S.vehicle ? [S.vehicle.yearOfManufacture, S.vehicle.make, S.model || ''].filter(Boolean).join(' ') : (S.model || '');
    return fetch(BRAIN_URL, {
      method: 'POST', signal: ctl ? ctl.signal : undefined,
      headers: { 'Content-Type': 'application/json', 'apikey': BRAIN_KEY, 'Authorization': 'Bearer ' + BRAIN_KEY, 'x-caller': 'website' },
      body: JSON.stringify({ customer_type: 'retail', vehicle: vehicle,
        reg: (S.vehicle && S.vehicle.registrationNumber) || '', bodywork: bw })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      clearTimeout(timer);
      /* Only a Brain that actually priced the panels is used. One that has not been redeployed
         with the bodywork pricing answers "complaint required" or prices bodywork at nothing;
         either way the rate-card fallback already on screen stands. */
      if (d && d.kind === 'bodywork' && d.total_range && d.total_range.lo > 0) {
        S.brainRange = { lo: Math.round(d.total_range.lo), hi: Math.round(d.total_range.hi),
                         confidence: d.confidence || 'high', allFirm: !!d.all_firm, usedFallback: false, bodywork: true };
      } else S.brainRange = null;
    }).catch(function () { clearTimeout(timer); S.brainRange = null; });
  }

  // Countdown view shown while the Brain works out the price (mechanical only).
  // Starts at 8 seconds. If the Brain takes longer, the number holds at 1 and
  // the copy switches to "almost there". If Brain finally returns, viewEstimate
  // re-renders normally; if it fails, we fall back to the local estimate.
  var BRAIN_TICK = null;
  function startBrainTicker() {
    if (BRAIN_TICK) return;
    BRAIN_TICK = setInterval(function () {
      if (!S.brainLoading) { stopBrainTicker(); render(); return; }
      var elapsed = Math.floor((Date.now() - (S.brainStartedAt || Date.now())) / 1000);
      var left = Math.max(0, (S.brainTargetSeconds || 8) - elapsed);
      var n = document.getElementById('kq-countdown-n');
      var l = document.getElementById('kq-countdown-label');
      if (n) n.textContent = left > 0 ? left : 1;
      if (l && left <= 0) l.textContent = 'Almost there…';
    }, 250);
  }
  function stopBrainTicker() { if (BRAIN_TICK) { clearInterval(BRAIN_TICK); BRAIN_TICK = null; } stopSnake(); }
  function brainCountdownView() {
    var elapsed = S.brainStartedAt ? Math.floor((Date.now() - S.brainStartedAt) / 1000) : 0;
    var left = Math.max(0, (S.brainTargetSeconds || 8) - elapsed);
    // Kick off the ticker AND the mini-game after the DOM is painted.
    setTimeout(function () { startBrainTicker(); startSnake(); }, 50);
    return '<div class="kq-brain-count" role="status">' +
             '<p class="kq-brain-count-lead">Working out your estimate for <strong>' + esc(vehicleName()) + '</strong>' +
               (S.vehicle && S.vehicle.registrationNumber ? ' <span class="kq-mini-plate">' + esc(S.vehicle.registrationNumber) + '</span>' : '') +
             '</p>' +
             '<div class="kq-game-wrap">' +
               '<div class="kq-game-head">' +
                 '<div class="kq-game-timer"><span id="kq-countdown-n">' + (left > 0 ? left : 1) + '</span><small>sec</small></div>' +
                 '<div class="kq-game-title"><strong>Pit-stop Snake</strong><span id="kq-game-score">Score 0</span></div>' +
                 '<div class="kq-game-best"><span>Best</span><strong id="kq-game-best">' + (S.snakeBest || 0) + '</strong></div>' +
               '</div>' +
               '<canvas id="kq-snake" width="320" height="320" tabindex="0" aria-label="Snake mini-game — swipe or use arrow keys"></canvas>' +
               '<div class="kq-game-help" id="kq-countdown-label">Swipe or use ← ↑ ↓ → to collect the bolts while we price your car</div>' +
             '</div>' +
           '</div>';
  }

  // ── PIT-STOP SNAKE (plays during the Brain wait) ────────────────────────
  // Tiny, no-framework canvas snake. Auto-plays if the customer doesn't
  // touch anything — a demo snake wandering so the screen doesn't feel dead.
  // Takes over on first input. Cleans up on view change.
  var SNAKE = null;
  function stopSnake() {
    if (!SNAKE) return;
    cancelAnimationFrame(SNAKE.raf);
    if (SNAKE.onkey) document.removeEventListener('keydown', SNAKE.onkey);
    SNAKE = null;
  }
  function startSnake() {
    stopSnake();
    var c = document.getElementById('kq-snake'); if (!c) return;
    var ctx = c.getContext('2d');
    var GRID = 16, CELLS = 20, W = GRID * CELLS;  // canvas 320x320
    // Resize for retina
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = W * dpr; c.height = W * dpr; c.style.width = W + 'px'; c.style.height = W + 'px';
    ctx.scale(dpr, dpr);

    var s = SNAKE = {
      snake: [{x:10,y:10},{x:9,y:10},{x:8,y:10}],
      dir: {x:1,y:0}, nextDir: {x:1,y:0},
      food: spawnFood([{x:10,y:10},{x:9,y:10},{x:8,y:10}]),
      score: 0, best: S.snakeBest || 0, auto: true, lastStep: 0,
      stepMs: 140, dead: false, raf: 0
    };
    function spawnFood(snake){ var p, tries=0; do { p = {x:(Math.random()*CELLS)|0, y:(Math.random()*CELLS)|0}; tries++; } while (snake.some(seg=>seg.x===p.x&&seg.y===p.y) && tries<200); return p; }

    function turn(dx,dy){ if (dx === -s.dir.x && dy === -s.dir.y) return; s.nextDir = {x:dx,y:dy}; s.auto = false; }
    s.onkey = function(e){
      var k = e.key;
      if (k==='ArrowUp'||k==='w'||k==='W') { turn(0,-1); e.preventDefault(); }
      else if (k==='ArrowDown'||k==='s'||k==='S') { turn(0,1); e.preventDefault(); }
      else if (k==='ArrowLeft'||k==='a'||k==='A') { turn(-1,0); e.preventDefault(); }
      else if (k==='ArrowRight'||k==='d'||k==='D') { turn(1,0); e.preventDefault(); }
    };
    document.addEventListener('keydown', s.onkey);
    c.addEventListener('click', function(){ c.focus(); });
    // Touch: swipe
    var tStart = null;
    c.addEventListener('touchstart', function(e){ var t = e.touches[0]; tStart = {x:t.clientX,y:t.clientY}; }, {passive:true});
    c.addEventListener('touchend', function(e){
      if (!tStart) return;
      var t = e.changedTouches[0], dx = t.clientX - tStart.x, dy = t.clientY - tStart.y;
      if (Math.abs(dx) > Math.abs(dy)) { if (Math.abs(dx) > 15) turn(dx>0?1:-1, 0); }
      else { if (Math.abs(dy) > 15) turn(0, dy>0?1:-1); }
      tStart = null;
    }, {passive:true});

    function step() {
      // Auto-pilot: wander toward food so the snake isn't dead on screen
      if (s.auto) {
        var head = s.snake[0], best = s.dir, bestD = Infinity;
        [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
          if (d[0]===-s.dir.x&&d[1]===-s.dir.y) return;
          var nx = head.x+d[0], ny = head.y+d[1];
          if (nx<0||nx>=CELLS||ny<0||ny>=CELLS) return;
          if (s.snake.some(seg=>seg.x===nx&&seg.y===ny)) return;
          var dd = Math.abs(nx - s.food.x) + Math.abs(ny - s.food.y);
          if (dd < bestD) { bestD = dd; best = {x:d[0],y:d[1]}; }
        });
        s.nextDir = best;
      }
      s.dir = s.nextDir;
      var head = s.snake[0], nx = head.x + s.dir.x, ny = head.y + s.dir.y;
      // Wrap on walls (friendlier than game over)
      if (nx<0) nx = CELLS-1; if (nx>=CELLS) nx = 0;
      if (ny<0) ny = CELLS-1; if (ny>=CELLS) ny = 0;
      // Self-hit → reset with current score as best
      if (s.snake.some(function(seg){ return seg.x===nx && seg.y===ny; })) {
        if (s.score > s.best) { s.best = s.score; S.snakeBest = s.best; try { localStorage.setItem('kq_snake_best', String(s.best)); } catch(e){} }
        s.snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}]; s.dir = {x:1,y:0}; s.nextDir = {x:1,y:0};
        s.food = spawnFood(s.snake); s.score = 0; s.auto = true; return;
      }
      s.snake.unshift({x:nx,y:ny});
      if (nx === s.food.x && ny === s.food.y) {
        s.score++;
        s.food = spawnFood(s.snake);
        s.stepMs = Math.max(70, s.stepMs - 2);
      } else {
        s.snake.pop();
      }
      // HUD
      var sc = document.getElementById('kq-game-score'); if (sc) sc.textContent = 'Score ' + s.score;
      var bs = document.getElementById('kq-game-best'); if (bs) bs.textContent = s.best;
    }

    function draw() {
      ctx.fillStyle = '#1B1E24'; ctx.fillRect(0,0,W,W);
      // Grid dots
      ctx.fillStyle = 'rgba(216,163,43,0.08)';
      for (var i=0;i<CELLS;i++) for (var j=0;j<CELLS;j++) ctx.fillRect(i*GRID+GRID/2-1, j*GRID+GRID/2-1, 2, 2);
      // Food — gold bolt
      ctx.fillStyle = '#D8A32B';
      ctx.beginPath();
      ctx.arc(s.food.x*GRID + GRID/2, s.food.y*GRID + GRID/2, GRID/2 - 3, 0, Math.PI*2);
      ctx.fill();
      // Snake — darker gold body, brighter head
      s.snake.forEach(function(seg, i) {
        ctx.fillStyle = i === 0 ? '#F0C04A' : 'rgba(216,163,43,' + (0.95 - Math.min(0.55, i*0.015)) + ')';
        var pad = i === 0 ? 1 : 2;
        var r = 3;
        var x = seg.x*GRID + pad, y = seg.y*GRID + pad, w = GRID - pad*2, h = GRID - pad*2;
        ctx.beginPath();
        ctx.moveTo(x+r, y); ctx.lineTo(x+w-r, y); ctx.quadraticCurveTo(x+w, y, x+w, y+r);
        ctx.lineTo(x+w, y+h-r); ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
        ctx.lineTo(x+r, y+h); ctx.quadraticCurveTo(x, y+h, x, y+h-r);
        ctx.lineTo(x, y+r); ctx.quadraticCurveTo(x, y, x+r, y); ctx.closePath(); ctx.fill();
      });
    }

    function loop(t) {
      if (!SNAKE) return;
      if (!s.lastStep) s.lastStep = t;
      if (t - s.lastStep >= s.stepMs) { step(); s.lastStep = t; }
      draw();
      s.raf = requestAnimationFrame(loop);
    }
    // Restore best from localStorage
    try { var b = parseInt(localStorage.getItem('kq_snake_best') || '0', 10); if (b > s.best) s.best = b; } catch(e){}
    S.snakeBest = s.best;
    s.raf = requestAnimationFrame(loop);
  }

  /* ---------- step: estimate ---------- */
  function viewEstimate() {
    if (S.dueStep) return dueStepView();
    if (S.bookStep) return bookStepView();
    if (!S.lines.length) return '<div class="kq-loading" role="status"><span class="kq-spin"></span>Working out your price…</div>';
    // For mechanical, the Brain is the only source of the headline figure.
    // While it's thinking, show a countdown rather than the local estimate —
    // one number the customer sees, no flash.
    if (S.flow === 'mechanical' && !S.brainRange && (S.brainLoading || !S.brainTried)) {
      return brainCountdownView();
    }
    var t = S.totals, offer = coupon(), eligible = couponAvailable();
    /* Whether the figure on screen is one number or a span. The bodywork copy below says
       "this is a fixed-method repair, so it is one figure rather than a span", and that
       sentence has to describe the headline the customer is looking at. Since 26 Nov the
       headline can come from the Brain rather than the local lines, so testing the local
       total would let the copy claim one figure while a range sits above it. Set from the
       local total here, and corrected below once the shown figure is settled. */
    var oneFigure = t.low === t.high;
    var h = '<div class="kq-result">';
    /* Shown only when every route out failed. They are not being stopped - they have their
       price and the retry is still running behind this screen - but they should not be left
       assuming we have their number when we might not. Hidden again the moment a retry lands. */
    if (S.sendFailed) {
      h += '<p class="kq-note" id="kq-send-note">We have your price, but your details may not ' +
        'have reached us &mdash; we are still trying. If you have not heard from us within the ' +
        'hour, <a href="tel:' + PHONE_TEL + '">call ' + PHONE + '</a> ' +
        'and quote your registration.</p>';
    }
    if (S.power) h += gauge(S.power);
    /* A package is a price, and the paragraph at the foot of this very screen says so in bold.
       Heading the same screen "Your estimate" contradicted it. */
    h += '<p class="kq-for">Your ' + (S.flow === 'starlight' ? 'price' : 'estimate') + ' for <strong>' + esc(vehicleName()) + '</strong>' + (S.vehicle && S.vehicle.registrationNumber ? ' <span class="kq-mini-plate">' + esc(S.vehicle.registrationNumber) + '</span>' : '') + '</p>' +
      '<ul class="kq-lines">' + S.lines.map(function (l) {
        var price = typeof l.low === 'number' ? '<b>' + range(l.low, l.high) + '</b>' : '<b class="kq-tbc">' + (l.kind === 'photo' ? 'Send photos' : l.kind === 'diagnose' ? 'Check first' : 'We’ll quote') + '</b>';
        var tags = [];
        if (l.source === 'ai') tags.push('Priced for your car');
        if (l.confidence === 'low') tags.push('Wide range, confirmed before any work');
        if (l.part) tags.push('Panel cost confirmed after we see it');
        // What the customer told us with the marker, said back to them so the price is explained.
        if (l.markSize) tags.push('About the size of a ' + l.markSize);
        if (l.blend === true) tags.push('Near the edge, so blended into the next panel');
        else if (l.blend === false) tags.push('Well inside the panel, no blending needed');
        /* No per-line figure any more. Two panels at £210 and £126 sitting above a total of
           £335 - £440 invited arithmetic that does not work: the line prices are a point each,
           the total is a span, and nobody can see how one became the other. The lines now say
           what the job covers and the range underneath says what it costs. A line we cannot
           price yet still says so, because that is a gap in the range, not a price. */
        var tbc = typeof l.low === 'number' ? '' : price;
        return '<li class="kq-line"><div><strong>' + esc(l.name) + '</strong>' + (l.note ? '<p>' + esc(l.note) + '</p>' : '') +
          (tags.length ? '<small>' + tags.join(' · ') + '</small>' : '') + includesFor(l) + breakdown(l) + '</div>' + tbc + '</li>';
      }).join('') + '</ul>';
    if (t.count) {
      /* Two pricing systems meet here, and which one speaks depends on whether the rate card
         already knows the answer.

         Where the catalogue prices a job exactly - the four services, built from Logan's own
         engine-size rate card - that figure stands. It is not an estimate to be improved on. The
         Brain was overriding it, and a full service the rate card puts at £247 was being quoted
         at £387-£537: a 45-100% overquote against the garage's own price list, on the line item
         the customer can see for themselves. Any total that disagrees with the lines above it is
         wrong however clever the thing that produced it.

         Where the catalogue cannot price firmly - repairs quoted "from", anything leaning on the
         AI tags - the Brain is the better answer, because it is reading KITH's actual job history
         rather than a generic book time. So it keeps the total there, and keeps its badge. */
      var firmLocally = t.count > 0 && !t.unpriced;
      var bRange = S.brainRange && S.brainRange.hi > 0 && (S.brainRange.bodywork ? S.flow === 'bodywork' : !firmLocally) ? S.brainRange : null;
      var shown = bRange ? { low: bRange.lo, high: bRange.hi } : spread(t, S.lines);
      /* The Brain prices bodywork at the full rate card. The campaign discount and any alloys
         (which the Brain does not price) are applied here, the same way as on the local lines. */
      if (bRange && bRange.bodywork) {
        var pb = promoOn(), kb = pb && pb.percent ? (100 - pb.percent) / 100 : 1;
        shown = { low: Math.round(shown.low * kb), high: Math.round(shown.high * kb) };
        S.lines.forEach(function (l) {
          if (l && l.id && String(l.id).indexOf('alloy') === 0 && typeof l.low === 'number') { shown.low += l.low; shown.high += l.high; }
        });
      }
      /* 29 Dec 2026 (Logan): "bodywork estimate is always plus VAT". The engine prices inc VAT; on the
         bodywork screen we show the ex-VAT figure with "+ VAT" beside it. The lead still records inc VAT. */
      var bwEx = S.flow === 'bodywork';
      if (bwEx && shown.low > 0) shown = { low: Math.floor(shown.low / 1.2 / 5) * 5, high: Math.ceil(shown.high / 1.2 / 5) * 5 };
      oneFigure = shown.low === shown.high;
      /* A package is a price, not an estimate. Calling the four Starlight figures "your
         estimate" invites the customer to expect it to move, and it is the one thing on this
         site that genuinely will not. */
      var hLabel = S.flow === 'starlight' ? 'Your price'
        : 'Your estimate' + (!bRange && t.unpriced ? ' so far' : '');
      var hTag = bRange ? '<small class="kq-brain-tag">Priced using KITH’s live pricing system' + (bRange.allFirm ? ' (all lines firm from our history)' : '') + '</small>' : '';
      /* The full price above the discounted one, struck through, so the 30% is visible as a
         drop rather than asserted in a banner.

         Both figures come from the one on screen: the struck range is the shown range grossed
         back up by the campaign percentage. That matters. The old strike added up each line's
         stored .was, while the headline came from somewhere else entirely - the Brain, or a
         spread - so the two drifted apart and produced "was £230, now £160 - £245", a sale
         whose top end was dearer than the price it crossed out. Deriving one from the other
         makes that impossible: the struck figure is always exactly the shown figure plus the
         discount, and 30% off is arithmetic the customer can check rather than a claim. */
      var pp = promoOn();
      var strike = '';
      if (pp && pp.percent && shown.low > 0) {
        var pk = (100 - pp.percent) / 100;
        strike = '<s class="kq-total-was">' + range(Math.round(shown.low / pk), Math.round(shown.high / pk)) + '</s>';
      }
      h += '<div class="kq-total"><span>' + hLabel + '</span>' +
        '<div class="kq-total-fig">' + strike +
          '<b>' + range(shown.low, shown.high) + (bwEx ? ' <span style="font-size:.55em">+ VAT</span>' : '') + '</b>' +
          (strike ? '<small class="kq-total-off">' + pp.percent + '% off &mdash; ' + esc(pp.name) + '</small>' : '') +
        '</div>' + hTag + '</div>';
      /* Compared against the figure actually on screen, and only when the dealer beats the TOP of
         it. This was measuring the dealer against t.low/t.high - the raw local total - while the
         headline showed something else entirely, so a £781-£1,085 estimate sat above "an Audi
         main dealer, typically £830" and "around £285 less with us". Three numbers, no two of
         them agreeing, and the one a customer checks says we are the dearer option.

         The saving is quoted from our high end, so it holds however the job lands rather than
         only at its cheapest. And if the dealer does not clear our top end by the catalogue's
         margin, nothing is shown: there are jobs where a franchised dealer is genuinely
         competitive, and the honest move there is to say nothing rather than to find a number
         that flatters us. A comparison a customer can disprove costs more than it wins. */
      var saving = t.showDealer ? Math.round((t.dealer - shown.high) / 5) * 5 : 0;
      var dealerWorthShowing = t.showDealer && t.dealer > shown.high && saving >= (C.dealer.min_saving_shown || 0);
      if (dealerWorthShowing) {
        var dl2 = dealerLabel();
        h += '<div class="kq-dealer"><span>' + esc(dl2.a + ' ' + dl2.text) + ', typically</span><s>~' + money(t.dealer) + '</s><em>At least ' +
          money(saving) + ' less with us</em></div>' +
          '<p class="kq-dealer-note">A typical franchised dealer figure for the same work, not a quote from any particular garage. ' +
          'Main dealer labour in London runs around half as much again as ours, and their parts carry a bigger margin.</p>';
      }
    }
    /* The offer box used to be built here and printed under the decision. It lives on the
       booking step now (calendarOffer), because every word of it is about taking a slot and
       there is no slot to take on this screen. */
    var covers = (S.flow === 'starlight'
        /* Its own paragraph rather than the mechanical fallback, which was printing a 6-month
           warranty under a package the landing page sells with 12 - the customer reading both
           pages gets two different answers from us about the same job. */
        /* "Nothing is paid until you collect it" came out on 6 Dec 2026, when Logan started
           taking a deposit to hold a booked slot. It was the kind of promise that is only ever
           read back to you at the counter. */
        ? '<p class="kq-small"><b>This is the price, not an estimate.</b> It is the same figure ' +
          'whatever you drive, it includes VAT, and it covers the fitting. Your car is with us ' +
          'for the day, and the fit carries our 12-month workmanship warranty. If we take a ' +
          'deposit to hold your slot it comes off this figure &mdash; the rest is paid on ' +
          'collection, once you have seen the roof lit.</p>'
        : S.flow === 'recovery'
        ? '<p class="kq-small">A fixed price, inc VAT, to bring the car to our workshop. Nothing is added for traffic or waiting time. Anything we then do to the car is quoted separately, in writing, before it starts.</p>'
        : S.flow === 'bodywork'
        /* Was a single block of ten lines sitting between the figure and the buttons. Nobody
           reads ten lines at the moment they are deciding, and all of it is reassurance rather
           than something they must act on - so the two sentences that answer "is this the
           price?" stay out, and the rest folds behind a summary they can open. The words are
           unchanged and nothing is hidden that was not already said; <details> keeps it in the
           page for anyone who wants it, and findable by search. */
        ? '<p class="kq-small"><b>This is an estimate, not the final price.</b> ' +
          (oneFigure
            ? 'This is a fixed-method repair, so it is one figure rather than a span.'
            : 'We confirm the exact figure in writing once we have seen the car, and you decide then whether to go ahead.') +
          '</p>' +
          '<details class="kq-more"><summary>What the price covers</summary>' +
          '<div class="kq-more-in">' +
          '<p>Parts, labour and paint are all included' + (S.flow === 'bodywork' ? ' &mdash; prices are plus VAT' : ', and VAT') + ', worked out from the same rate card our estimators use. If what we find is more than the photos showed, we tell you before we touch anything &mdash; you owe us nothing for looking.</p>' +
          (oneFigure ? ''
            : '<p>Bodywork moves with how deep the damage goes and what sits behind the panel, which is why we give you the span we stand behind rather than a figure that changes later. We also decide the repair method, so you don&rsquo;t have to.</p>') +
          '<p>Balance paid on collection. 12-month workmanship warranty. Courtesy car available at &pound;40 a day while your car is with us.</p>' +
          '</div></details>' +
          /* Moved here from the panel picker. A span invites exactly one question - what will it
             actually be? - so the way to settle it belongs next to the span, not two steps earlier
             while they are still choosing where the damage is.

             One WhatsApp box, not two. There used to be a photo invitation here and another
             WhatsApp button further down, and a customer who took both arrived at the desk as
             two separate enquiries. It also leads with the callback that is already coming,
             because the person reaching for WhatsApp at this point is not asking a question -
             they are impatient, and telling them the call is minutes away is the honest way to
             settle that. The link carries their panels and their quote reference, so the message
             lands against the lead they have just created rather than beside it. */
          /* The photo invitation came off this screen too, for the same reason: it is a third
             route out of a two-choice decision. The reason to send a photo is already made on
             the panel step, while they are standing at the car, and the way to send one is on
             the booking step. */
          ''
        : '<p class="kq-small">Includes VAT, parts and labour, and it&rsquo;s worked out with the same pricing rules our estimators use, so <b>your job will land inside this range</b>. Book in and we&rsquo;ll send the exact figure for your reg in writing before any work starts. If anything we find changes it, you decide whether to go ahead, and you owe us nothing for looking. 6-month workmanship warranty.</p>');
    /* This closed the result block with a semicolon, and the whole decision - the question,
       the two buttons, "change the job", the offer box and what the price covers - sat under
       it as an expression statement joined to nothing. It was built, evaluated and thrown
       away on every render. The price screen went out with the figure and then stopped: no
       way to book, no way to say it was more than expected, no offer, no warranty line. It
       happened when this screen was reordered to put the decision above the reassurance, and
       it does not throw, so nothing reported it. The chain continues now. */
    h += '</div>' +
    /* Order on this screen, after Logan looked at it: the figure, then the decision, then
       the reasons. The question and its two buttons used to sit below the offer box and a
       fold-out of what the price covers, which put roughly a screen of reassurance between
       somebody reading their number and the only two things they can do about it. The
       reassurance still earns its place - it just belongs to the people who scroll for it,
       not in front of the people who have already decided. */
      /* Ask the question the figure actually raises. Two buttons that both mean "go on" leave
         the person who thinks the range is too high with nowhere to go but the back button and
         the tab close, and that is the majority of the people who see a price and do not book.
         So: does this work for you? Yes goes to the calendar. No goes to a page that answers
         the objection rather than losing them, carrying the figure and the job with it so the
         page can speak to their number rather than a generic one. "Change the job" stays, in
         the quietest weight, for the person who simply picked the wrong panel. */
      /* "Range" is wrong on anything showing a single figure, and Starlight always does. */
      /* Logan's wording, 6 Dec: one button that says I like this range and I want the final
         price, one that says I do not like it and goes to the film. It reads better than
         "yes / it's more than I expected" because it names what each button gets you rather
         than asking the customer to confess something. Same pair on every flow, with "price"
         for the one that shows a single figure. */
      upsellStar() +
      '<p class="kq-ask">' + (S.flow === 'starlight' ? 'What do you think?' : 'What do you think of that range?') + '</p>' +
      '<div class="kq-fork">' +
        '<button type="button" class="kq-btn kq-btn-main" data-act="to-slot">' +
          /* "I want the final price" is the right promise under a span and a nonsense under a
             package price, which already is the final price. */
          (S.flow === 'starlight'
            ? 'I like this price &mdash; book me in'
            : 'I like this range &mdash; I want the final price') +
          /* The second line says what the button does, and that is different now depending on
             whether this funnel still books. Promising to save £50 on a screen with no slot
             behind it would be the kind of small lie that costs an argument at the counter. */
          /* 29 Dec 2026 (Logan): two steps — first they say they like the range, THEN they are offered
             £50 off to book a slot now (bookStepView). No booking talk on this button. */
          '<small>We ring you back with one firm figure</small>' +
        '</button>' +
        '<button type="button" class="kq-btn kq-btn-ghost" data-act="too-much">I don&rsquo;t like this ' +
          (S.flow === 'starlight' ? 'price' : 'range') + '</button>' +
      '</div>' +
      (S.objected && S.flow !== 'bodywork'
        ? '<p class="kq-small" style="margin-top:8px"><b>No problem.</b> We&rsquo;ll give you a call to talk it through &mdash; there may be a way to bring it down.</p>' : '') +
      '<p class="kq-small kq-change"><button type="button" class="kq-link-btn" data-act="back" data-v="build">Change the job</button></p>' +
      /* No photo box here any more. Logan, 6 Dec: "remove the add another button bit." It was
         right when this was the first time photographs came up; they now get a screen of their
         own straight after the panels, so repeating the ask under the price is a third thing
         competing with a two-button decision. */
      /* The offer box moved to the booking step. Logan, 6 Dec: "show the highlighted bit on
         the next page when they press the button saying book me in."
         It is right: every word in it is about taking a slot - book in the next fifteen
         minutes, £50 off, here is your code - and on this screen there is no slot to take yet.
         Read before the decision it is a third argument competing with two buttons; read on
         the screen where the days are, it is the reason to pick one. */
      covers;
      /* Two choices and nothing else. This screen used to carry a WhatsApp box as well, and
         under that a second one, and a phone number under that - four ways out of a screen whose
         only question is whether the number is acceptable. Every extra route took somebody who
         was one tap from booking and sent them to an inbox instead, where they arrived as a
         fresh enquiry nobody could match to the quote they had just been given.

         The WhatsApp option now sits on the booking step, which is where somebody who wants to
         talk to a person actually wants it.

         The box also claimed "instant response, 24/7". We are open Mon-Fri 8am-8pm and Sat
         8am-5pm. At eleven on a Sunday night that line was simply untrue, and it was being shown
         to somebody deciding whether to trust our price. */
    return h;
  }
  function fmtLeft() {
    var left = Math.max(0, S.expires - Date.now());
    return String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left % 60000 / 1000)).padStart(2, '0');
  }
  function startTimer() {
    clearInterval(TICK);
    if (!S.expires) S.expires = Date.now() + (coupon().hold_minutes || 15) * 60000;
    TICK = setInterval(function () {
      var el = $('#kq-timer');
      if (!el) return;
      el.textContent = fmtLeft();
      if (S.expires - Date.now() <= 0) { clearInterval(TICK); S.offerGone = true; save(); render(); }
    }, 1000);
  }

  /* ---------- step: details ---------- */

  /* Collection and return, charged by distance.

     Asked for only once the box is ticked, so a customer who is driving in is never shown it.
     The bands are the customer's own judgement of how far away they are, which is the only thing
     available without sending their postcode to a mapping service: naming the nearest towns
     against each band makes that judgement easy to get right. */
  function collectBands() {
    return ((C.collection_inc_vat && C.collection_inc_vat.bands) || []);
  }
  function collectBand(id) {
    var b = collectBands().filter(function (x) { return x.id === id; });
    return b.length ? b[0] : null;
  }
  /* S.lead stays null until the customer submits the details form, so everything that reads it
     before then has to tolerate that. Missing this threw on the first render of the details
     step, which took the whole booking form down with it. */
  function lead() { return S.lead || {}; }
  function collectUI() {
    if (!lead().collect || !collectBands().length) return '';
    var chosen = collectBand(S.collectBand);
    return '<div class="kq-collect">' +
      '<p class="kq-collect-h"><b>How far are you from the workshop?</b> We collect and bring it back; ' +
      'the charge covers both journeys.</p>' +
      '<div class="kq-collect-opts">' + collectBands().map(function (b) {
        return '<button type="button" class="kq-collect-opt' + (S.collectBand === b.id ? ' on' : '') +
          '" data-act="collectband" data-v="' + b.id + '"><b>' + esc(b.label) + '</b>' +
          '<small>' + esc(b.hint) + '</small>' +
          '<em>' + (b.price ? money(b.price) : 'We\u2019ll price it') + '</em></button>';
      }).join('') + '</div>' +
      (chosen
        ? '<p class="kq-collect-out">' + (chosen.price
            ? '<b>' + money(chosen.price) + '</b> added for collection and return, there and back.'
            : '<b>We\u2019ll price this for you.</b> Further than 10 miles is quoted rather than guessed, and we tell you before we set off.') + '</p>'
        : '<p class="kq-collect-out kq-collect-wait">Pick the one that fits and we will add it to the job.</p>') +
      '</div>';
  }

  function viewDetails() {
    /* This step now comes BEFORE the price, so it must not show one. summaryStrip() carries the
       figure and the struck-through was-price, which gave the estimate away on the step that
       exists to earn it. The car and the job stay - the customer should see we have understood
       what they asked for - but no numbers until the details are in.

       The copy says plainly what the exchange is. Asking for a phone number while implying the
       price is already on its way, or burying why we want it, is the kind of thing that gets a
       funnel a reputation. We ask, we say what for, and the price appears on the next screen. */
    var v = S.vehicle || {};
    // The job in words, taken from the priced lines themselves so it always matches what was
    // actually costed. No figures - that is the whole point of this step.
    var jobs = (S.lines || []).map(function (l) { return l && l.name; }).filter(Boolean);
    var jobText = jobs.length ? jobs.join(' · ') : 'Your job';
    var FAULT_SAID = { theirs: 'Not your fault', mine: 'Your fault', unsure: 'Liability not settled yet' };
    var carLine = (!S.manual && v.make)
      ? '<div class="kq-car kq-car-sm"><div class="kq-car-plate">' + esc(v.registrationNumber || S.reg) + '</div><div><strong>' +
        esc([v.yearOfManufacture, title(v.make), S.model].filter(Boolean).join(' ')) + '</strong><span>' +
        esc(jobText) + '</span></div></div>'
      /* On a claim there are no priced lines, so the old fallback read "Your job" - a placeholder
         where the summary should be. Say back the one thing they did tell us. */
      : (S.flow === 'accident' && S.acc && FAULT_SAID[S.acc.fault])
      ? '<p class="kq-note">' + esc(FAULT_SAID[S.acc.fault]) + '. We&rsquo;ll take the rest on the call.</p>'
      : '<p class="kq-note">' + esc(jobText) + '</p>';
    /* "Your price is ready" is true of every flow but one. On a claim there is no price and
       never was, so the same heading promised a figure that the next screen could not produce -
       on the funnel belonging to the customer least able to shrug that off. */
    var claim = S.flow === 'accident';
    return '<h2 class="kq-h">' + (claim ? 'Where can we reach you?' : 'Your price is ready') + '</h2>' +
      '<p class="kq-help">' + (claim
        ? 'A name and a number is all we need. Someone here rings you back, takes the rest of the ' +
          'details, and the claim goes to our partner from there. No cost to you for the call.'
        : 'Tell us where to send it and we&rsquo;ll show you the figure on the next screen, ' +
          'then follow it up with the full written estimate. Nothing starts until you say so.') +
      '</p>' +
      carLine +
      '<form class="kq-lead" novalidate><div class="kq-row">' +
      '<div><label class="kq-label" for="kq-name">Name</label><input class="kq-input" id="kq-name" value="' + esc(lead().name || '') + '" name="name" autocomplete="name" required maxlength="60"/></div>' +
      '<div><label class="kq-label" for="kq-phone">Mobile</label><input class="kq-input" id="kq-phone" value="' + esc(lead().phone || '') + '" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20"/></div></div>' +
      '<div class="kq-row"><div><label class="kq-label" for="kq-email">Email <span class="kq-opt">(optional)</span></label><input class="kq-input" id="kq-email" value="' + esc(lead().email || '') + '" name="email" type="email" autocomplete="email" maxlength="80"/></div>' +
      '<div><label class="kq-label" for="kq-reg2">Reg' + (claim ? ' <span class="kq-opt">(if you have it)</span>' : '') + '</label><input class="kq-input" id="kq-reg2" name="reg" maxlength="10" value="' + esc((S.vehicle && S.vehicle.registrationNumber) || S.reg) + '"/></div></div>' +
      /* 1 Jan 2027 (testing every page): "collect and return my car" made no sense on recovery (we are already fetching
         it) or an accident claim (the claim arranges it) — only shown where it is a real choice. */
      ((S.flow === 'recovery' || S.flow === 'accident') ? '' :
      '<label class="kq-check"><input type="checkbox" name="collect"' + (lead().collect ? ' checked' : '') + ' data-act="collect-toggle"/> Please collect and return my car</label>' +
      collectUI()) +
      '<button class="kq-btn kq-btn-main" type="submit">' + (callbackFlow() ? 'Send this and call me back' : 'Show me my price') + '</button>' +
      '<p class="kq-err" role="alert" hidden></p>' +
      '<p class="kq-small">We only use your details to arrange this job.</p></form>' +
      /* Was a single "Change the job", which skips past whatever step they were actually on -
         on the homepage that jumps over the service step entirely. Back now goes back one, by
         the same list the progress bar is drawn from, so the button matches the dots above it. */
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="' + prevStep() + '">&larr; Back</button></div>';
  }

  /* ---------- step: the two qualifying questions ----------
     Sits between the details and the price, and both answers are compulsory. Two reasons, in
     this order:

     1. The desk. Every lead used to arrive looking the same, so the callback order was the
        order they came in. "This week" and "quality" is somebody to ring now; "in the next six
        months" and "price" is somebody to send the written estimate to. Sixty bodywork leads a
        week with no way to tell those apart is how the first sort gets rung last.
     2. Commitment. Two more taps between the details and the figure. Somebody who will not
        answer where they want it done this month is not going to answer the phone either.

     It is not shown on a claim or an urgent recovery: those funnels have no price screen to
     earn, and asking a man standing on a hard shoulder whether he cares more about price or
     quality is the wrong question at the wrong moment. */
  var QUAL_WHEN = [
    { id: 'week', label: 'This week', note: 'As soon as you can fit me in' },
    { id: 'month', label: 'Within this month', note: 'No rush, but it is getting booked' },
    { id: 'later', label: 'In the next six months', note: 'Looking into it for now' }
  ];
  /* Budget, asked before they see a figure. Logan, 6 Dec: "there are three questions - one
     budget question, urgency, and the quality or quantity question." It sorts the board as
     much as the other two: somebody on "under £300" looking at a £590-£690 job is a different
     phone call from somebody on "whatever it takes", and knowing which before you dial is the
     difference between a conversation and an argument. The bands live in the catalogue, not
     here: they are asked before any price is shown, so they are a sorting question rather than
     a claim about what anything costs, and Logan can move them without a deploy. */
  function QUAL_BUDGET() {
    /* Not on Starlight. Logan, 6 Dec: "remove the budget line for the starlight."
       They have just chosen a package, so their budget is the package - asking it again is a
       question we already know the answer to, and the bands say "under £300" under a roof they
       picked at £800, which reads as the funnel not having been paying attention. */
    if (S.flow === 'starlight') return [];
    if (motPage()) return [];   // 29 Dec 2026 (Logan): no budget question for an MOT
    /* 29 Dec 2026 (Logan: "the price range must be similar to the job picked — it can't show £300 for
       jobs that are already £600+"). The bands are built round this job's own estimate: under it, about
       it, above it, whatever it takes. Same ids (b1–b4), so the lead score reads them the same way.
       No estimate yet (nothing priced) → the catalogue's fixed bands. */
    var dyn = budgetAroundJob();
    if (dyn) return dyn;
    return (C && C.qualify && C.qualify.budget) || [];
  }
  function budgetAroundJob() {
    var t = S.totals;
    if (!t || !(t.low > 0)) { try { compute(); } catch (e) { return null; } t = S.totals; }
    if (!t || !(t.low > 0)) return null;
    var r = function (n) { return n < 200 ? Math.max(10, Math.round(n / 10) * 10) : Math.round(n / 50) * 50; };
    var gbp = function (n) { return '\u00a3' + n.toLocaleString('en-GB'); };
    var lo = r(t.low), hi = r(Math.max(t.high, t.low * 1.15));
    if (hi <= lo) hi = r(lo * 1.2) || lo + 50;
    var top = r(hi * 1.5);
    return [
      { id: 'b1', label: 'Under ' + gbp(lo) },
      { id: 'b2', label: gbp(lo) + ' \u2013 ' + gbp(hi) },
      { id: 'b3', label: gbp(hi) + ' \u2013 ' + gbp(top) },
      { id: 'b4', label: 'Whatever it takes' }
    ];
  }
  var QUAL_CARE = [
    { id: 'quality', label: 'Quality', note: 'Done properly, once' },
    { id: 'price', label: 'Price', note: 'Cheapest that will do' }
  ];
  function qualSaid(items, id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i].label;
    return '';
  }
  /* One line for the desk, the board and the WhatsApp triage. "Wants it this week · cares more
     about quality" is a callback order; two raw keys are not. */
  function qualLine() {
    var q = S.qual || {};
    if (!q.when && !q.care && !q.budget) {
      return qualifyNeeded()
        ? 'NOT ANSWERED - they left before the two questions'
        : 'Not asked on this enquiry';
    }
    return (q.when ? 'Wants it: ' + qualSaid(QUAL_WHEN, q.when).toLowerCase() : 'Timing not answered') +
      (q.budget ? ' · budget ' + qualSaid(QUAL_BUDGET(), q.budget) : '') +
      ' · ' + (q.care ? 'cares more about ' + qualSaid(QUAL_CARE, q.care).toLowerCase() : 'priority not answered');
  }
  /* How good is this lead, from what they just told us.
     ---------------------------------------------------------------------------------------
     Logan, 6 Dec: "it should rate the quality of the leads through this."

     The three answers are already the three things that decide whether a lead is worth
     ringing first: when they want it, what they will spend, and whether they are shopping on
     price. Scoring them turns sixty identical-looking enquiries a week into an order to work
     through, which is the whole point of having asked.

     It is a sorting aid and it says so on the email. It is not a judgement about the person,
     it never reaches the customer's screen, and a COLD lead is a lead to send the written
     estimate to rather than a lead to bin. */
  function qualScore() {
    var q = S.qual || {};
    var when = { week: 3, month: 2, later: 0 }[q.when];
    var care = { quality: 2, price: 0 }[q.care];
    var buds = QUAL_BUDGET(), bi = -1;
    for (var i = 0; i < buds.length; i++) if (buds[i].id === q.budget) bi = i;
    // Budget scores by how high the band sits in whatever list the catalogue holds, so moving
    // the bands does not silently change what counts as a good lead.
    if (when == null || care == null) return null;
    /* Scored out of what was actually asked. A package flow has no budget question, so its
       leads would all have graded a third lower than a bodywork lead that answered the same
       way - the grade is a ranking, and a ranking that penalises a funnel for a question it
       does not ask is worse than no grade at all. */
    var n = when + care, max = 5;
    if (buds.length) {
      var budget = bi < 0 ? null : buds.length < 2 ? 1 : Math.round((bi / (buds.length - 1)) * 3);
      if (budget == null) return null;
      n += budget; max = 8;
    }
    var r = n / max;
    return { score: n, outOf: max, grade: r >= 0.72 ? 'HOT' : r >= 0.38 ? 'WARM' : 'COLD' };
  }

  function qualGroup(items, chosen, act) {
    return '<div class="kq-qual-set">' + items.map(function (i) {
      return '<button type="button" class="kq-qual' + (chosen === i.id ? ' on' : '') +
        '" data-act="' + act + '" data-v="' + i.id + '" aria-pressed="' + (chosen === i.id) + '">' +
        '<b>' + esc(i.label) + '</b><span>' + esc(i.note) + '</span></button>';
    }).join('') + '</div>';
  }
  /* ---------- step: the photographs ----------
     Logan, 6 Dec: "ask add photo after the panel damage is chosen, next page. Must add those
     pictures."

     It earns a screen of its own rather than sitting in the corner of another one. A
     photograph is the single thing that turns a span into a figure, and asking for it the
     moment they have finished pointing at the damage is the moment they are most likely to
     be standing at the car with the phone already in their hand.

     It is as close to compulsory as it can honestly be made. There is no way past it except
     by saying, in as many words, that you are not at the car - and that goes on the lead, so
     the adviser rings knowing to ask for photographs rather than wondering why there are
     none. Hard-blocking it would be worse than it sounds: plenty of these come in from a desk
     at work, hours after the kerb, and a funnel that refuses to price for them does not get
     a photograph, it gets a closed tab. */
  /* 29 Dec 2026 (Logan): step two after "I like this range" — book a slot now and get £50 off. */
  function bookStepView() {
    var offer = coupon(), ok = couponAvailable() && offer && offer.amount;
    var amt = ok ? money(offer.amount) : '';
    return '<h2 class="kq-h">' + (ok ? 'Book your slot now and save ' + amt : 'Book your slot now?') + '</h2>' +
      '<p class="kq-help">' + (ok ? 'Pick a day now and we take ' + amt + ' off your final price. ' : '') +
      'We still confirm the exact figure in writing before any work, and you can move the day if you need to.</p>' +
      '<div class="kq-fork">' +
        '<button type="button" class="kq-btn kq-btn-main" data-act="to-slot">' + (ok ? 'Book my slot &mdash; save ' + amt : 'Pick my day') + '</button>' +
        '<button type="button" class="kq-btn kq-btn-ghost" data-act="book-later">Not now &mdash; just send me the final price</button>' +
      '</div>' +
      '<p class="kq-small kq-change"><button type="button" class="kq-link-btn" data-act="book-step-back">&larr; Back to my estimate</button></p>';
  }
  var _plg = false;
  function photoLeaveGuard() {
    if (_plg) return; _plg = true;
    window.addEventListener('beforeunload', function (ev) {
      if (S.step !== 'photos' || (S.photos || []).length || S.photoTried) return;
      track('quote_photo_leave', { flow: S.flow });
      ev.preventDefault(); ev.returnValue = ''; return '';
    });
  }
  function viewPhotos() {
    var n = (S.photos || []).length;
    return '<h2 class="kq-h">' + (n ? 'Good &mdash; that is what we need.' : 'Now show us the damage') + '</h2>' +
      '<p class="kq-help">' + (n
        ? 'Add another if there is damage we would miss from this one. Otherwise carry on.'
        : 'One clear photo of each damaged panel. It is the difference between a range and a ' +
          'firm price, and it costs you nothing either way.') + '</p>' +
      photoBox() +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="build">&larr; Back</button>' +
      /* Logan, 15 Dec 2026: "adding photos takes ages." The way on used to open only once an
         upload had come back, so a customer on a slow connection - or on a day when our upload
         is refusing them, which is today - stood watching a disabled button. Choosing the
         photograph is now enough to carry on; the upload runs behind them and the links follow
         against the same reference, exactly as they do when a photograph is added at the end. */
      '<button type="button" class="kq-btn kq-btn-main" data-act="photos-done"' + ((n || S.photoTried) ? '' : ' disabled') + '>' +
      ((n || S.photoTried) ? 'Done &mdash; show my price' : 'Add a photo to carry on') + '</button></div>' +
      /* 29 Dec 2026 (Logan): "remove the I'm not at the car bit — they must upload a picture". No way past
         without a photo. Leaving the page here asks them to stay (photoLeaveGuard). */
      '<p class="kq-small" style="margin-top:10px;color:#6b7280">Not at the car? Keep this page open &mdash; your answers are saved, so you can come back and add the photo when you are.</p>' +
      (function () { photoLeaveGuard(); return ''; })();
  }

  function viewQualify() {
    var q = S.qual || {}, buds = QUAL_BUDGET();
    // Budget is only required when there are bands to offer - which there are not on a
    // package flow, so that screen asks two questions and says so.
    // 29 Dec 2026 (Logan): an MOT asks neither the budget nor "quality or price" — just how soon.
    var askCare = !motPage();
    var all = !!(q.when && (!askCare || q.care) && (!buds.length || q.budget));
    var cnt = 1 + (askCare ? 1 : 0) + (buds.length ? 1 : 0);
    return '<h2 class="kq-h">' + (cnt === 1 ? 'One last thing' : (cnt === 3 ? 'Three' : 'Two') + ' last things') + '</h2>' +
      /* Says why it is being asked. A compulsory question with no stated reason, on the screen
         between somebody's phone number and the price they came for, reads as a form for our
         benefit - and that is the screen they close. */
      '<p class="kq-help">So the right person rings you about the right job. Your price is next either way.</p>' +
      '<fieldset class="kq-qual-q"><legend class="kq-label">How soon do you want it done?</legend>' +
      qualGroup(QUAL_WHEN, q.when, 'qual-when') + '</fieldset>' +
      (buds.length
        ? '<fieldset class="kq-qual-q kq-qual-flat"><legend class="kq-label">What is your budget for it?</legend>' +
          qualGroup(buds, q.budget, 'qual-budget') + '</fieldset>'
        : '') +
      (askCare ? '<fieldset class="kq-qual-q"><legend class="kq-label">What matters more to you?</legend>' +
      qualGroup(QUAL_CARE, q.care, 'qual-care') + '</fieldset>' : '') +
      '<button type="button" class="kq-btn kq-btn-main" data-act="qual-go"' + (all ? '' : ' disabled') + '>' +
      (all ? 'Show me my price'
           : cnt === 3 ? 'Answer all three to see your price'
           : cnt === 2 ? 'Answer both to see your price' : 'Pick one to see your price') + '</button>' +
      '<p class="kq-err" id="kq-qual-err" role="alert" hidden></p>' +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-ghost" data-act="back" data-v="details">&larr; Back</button></div>';
  }

  /* ---------- the safety net ----------
     Holding the lead until these two questions are answered is what makes them compulsory - a
     lead that has already gone is not a gate, it is a survey. But a gate with nothing behind it
     loses the customer entirely: details typed in, tab closed on the question, and nobody at the
     desk ever knows they were here.

     So the send is held, and then forced: after 40 seconds on this screen, or the moment the
     page is hidden, whichever comes first. Logan gets the lead marked as not having answered,
     and if they come back and answer, the answers follow as an addition to the same reference
     rather than as a second enquiry. */
  /* Which funnels get the two questions. Every one that ends in a price, except recovery:
     that flow opens by asking "now, or book it in", so "how soon do you want it done" is the
     same question a second time, and a customer who has just told us the car is on a verge
     reads it as not having been listened to. The claim and urgent-recovery funnels have no
     price screen to gate at all. */
  /* Only bodywork: it is the only funnel where a photograph changes the price. */
  function photoStep() { return S.flow === 'bodywork' && !!photoCfg(); }

  function qualifyNeeded() { return !callbackFlow() && S.flow !== 'recovery'; }

  /* ONE email per customer. Logan, 16 Dec 2026: "I only need one submission when they put their
     details in as half lead and then one when they finish the journey. If they finish the
     journey as a full lead I don't need the half submission."
     ------------------------------------------------------------------------------------------
     So the half lead is a safety net, not a first instalment: it goes only if they DON'T come
     back with the answers. Finish the questions and the one email Logan gets is the full one.

     Yesterday this fired the moment the details were in, because the armed version was not
     arriving. The reason it was not arriving is now fixed rather than worked around: the exit
     handler called sendLead(), which is a fetch, and a fetch started as the page closes is
     killed before it leaves the phone. It goes by sendBeacon instead, which the browser
     promises to deliver after the page is gone - the same mechanism that recovered a lead on
     15 Dec and reached Logan's inbox at 21:42. */
  var QUAL_NET = null, QUAL_HIDE = null;
  function qualNetClear() {
    if (QUAL_NET) { clearTimeout(QUAL_NET); QUAL_NET = null; }
    if (QUAL_HIDE) { clearTimeout(QUAL_HIDE); QUAL_HIDE = null; }
  }
  /* The same email the full lead would be, posted by a route that survives the tab closing.
     Not the stripped "RECOVERED LEAD" shape: on Logan's phone a half lead has to read as the
     customer it is, with the car, the price and the reference, or he cannot act on it. */
  function qualNetBeacon() {
    if (!navigator.sendBeacon) return false;
    try { var b = buildLeadForm(), ok = navigator.sendBeacon('https://api.web3forms.com/submit', b.fd); if (ok) inboxSend(b.d); return ok; }
    catch (e) { return false; }
  }
  function qualNetFire(leaving) {
    qualNetClear();
    if (S.sent || S.netSent || S.step !== 'qualify') return;
    if (!lead().phone) return;
    S.netSent = true; save();
    track('quote_lead_unqualified', { flow: S.flow });
    if (leaving && qualNetBeacon()) return;
    /* Counted here, through the same handler as every other route out. Without this the net
       send raised no generate_lead at all, and the one at the end of the questions would then
       see netSent already set and count itself as the follow-up - so a customer the net saved
       would reach the desk and never reach Meta. */
    sendLead().then(leadLanded);
  }
  /* THE SIXTY-SECOND HOLD. Logan, 16 Dec 2026, looking at three emails from one man - his
     details, his answers, and then "ACCEPTED THE RANGE" a minute later: "Fold it in. Hold the
     lead email for 60 seconds after they answer, so if they accept it all arrives as one."
     ------------------------------------------------------------------------------------------
     Accepting the range is the most valuable thing a customer does and it happens on the screen
     straight after the questions - Frank Kwadwo answered at 09:09:42 and accepted at 09:10:43.
     So the email waits a minute to find out, and goes once, saying whether he accepted.

     What does NOT wait: the price, which comes off the catalogue and is on screen instantly,
     and the Meta conversion, which fires on the estimate opening. Only the email to the desk
     is held, and only for a minute.

     Every way out of that minute ends in exactly one send: they accept, they go quiet, or they
     leave - and leaving goes by beacon, which survives the page closing. HOLD_SENT is the
     guarantee; it is checked by all three. */
  var HOLD = null, HOLD_SENT = false;
  function holdFlush(leaving) {
    if (HOLD) { clearTimeout(HOLD); HOLD = null; }
    if (HOLD_SENT || !S.qualSent || S.sent) return;
    HOLD_SENT = true;
    if (leaving && navigator.sendBeacon) {
      try {
        var out = buildLeadForm();
        if (navigator.sendBeacon('https://api.web3forms.com/submit', out.fd)) {
          inboxSend(out.d);
          S.sent = true; save(); return;
        }
      } catch (e) {}
    }
    sendLead().then(function (res) {
      leadLanded(res);
      if (!leadDelivered(res)) { S.sendFailed = true; save(); retryLead(); }
    }, function () { S.sendFailed = true; save(); retryLead(); });
  }
  /* Stood down rather than sent, for the one case where something better is already going:
     the booking confirm sends the same lead with the slot on it, so letting the hold fire as
     well would put two emails about one customer in Logan's inbox - the exact thing the hold
     exists to stop. */
  function holdCancel() {
    if (HOLD) { clearTimeout(HOLD); HOLD = null; }
    HOLD_SENT = true;
  }
  function holdStart() {
    if (HOLD || HOLD_SENT) return;
    HOLD = setTimeout(function () { HOLD = null; holdFlush(false); }, 60000);
  }

  /* Three minutes, not forty seconds. The two questions take most people under a minute, so a
     short timer was firing on customers who were still answering - which is the double email
     Logan is objecting to. Three minutes is longer than anybody takes to tap two rows of pills
     and shorter than a phone left face down on a bench. */
  function qualNetArm() {
    qualNetClear();
    if (S.step !== 'qualify' || S.netSent || S.sent) return;
    QUAL_NET = setTimeout(function () { qualNetFire(false); }, 180000);
  }
  /* pagehide rather than beforeunload: beforeunload does not fire on iOS Safari, which is where
     most of this traffic is. This is the real exit, so it goes by beacon. */
  window.addEventListener('pagehide', function () { qualNetFire(true); holdFlush(true); });
  /* An app switch is not leaving. Someone checking their reg on the DVLA app, or reading the
     text that just arrived, hides the page for a few seconds and comes straight back to finish
     - and firing on that is exactly how one customer turns into two emails. So hiding only
     starts a twenty-second clock, and coming back cancels it. */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      /* No step test here: this clock covers both the half lead on the questions and the
         sixty-second hold on the estimate, and each of those guards itself. Testing the step
         here meant a customer who walked away from the price screen took their hold with
         them. */
      if (QUAL_HIDE) return;
      QUAL_HIDE = setTimeout(function () { QUAL_HIDE = null; qualNetFire(true); holdFlush(true); }, 20000);
    } else if (QUAL_HIDE) { clearTimeout(QUAL_HIDE); QUAL_HIDE = null; }
  });

  /* On the booking step the service name and the car are the two things the customer is least
     unsure about - they have just chosen both - so that half of the strip was spending the best
     position on the page telling them what they already knew. The price stays; the left half
     carries the current offer instead. */
  /* What the job cost before the campaign came off, struck through beside the new figure. Built
     from the lines' own .was values rather than by dividing the total back up, so it always adds
     up to what the customer was actually quoted. */
  function wasStrike() {
    var p = promoOn(), t = S.totals;
    if (!p || !p.percent || !t || !t.count || !S.lines || !S.lines.length) return '';
    /* Derived from the figure beside it, not added up from the lines' own stored .was.
       Those are two different sums: the shown figure is spread() of the total, the line
       values are points, so on the booking screen the strip was printing "was £270" to the
       left of "£215 - £320" - a sale whose top end is dearer than the price it crosses out,
       on the last screen before somebody commits. viewEstimate had already been fixed this
       way; the strip had not. The struck figure is now always exactly the shown figure plus
       the discount, which is arithmetic the customer can check. */
    var sp = spread(t, S.lines), k = (100 - p.percent) / 100;
    if (!(sp.low > 0) || !(k > 0)) return '';
    return '<s class="kq-was">' + range(Math.round(sp.low / k), Math.round(sp.high / k)) + '</s> ';
  }

  function summaryStrip(promo) {
    var t = S.totals;
    /* The campaign was written into this strip by hand - "30% off all bodywork / Black Friday".
       It outlived Black Friday by a week, on the booking screen, under a figure the catalogue
       was discounting by a different amount. The campaign is read from the catalogue now, the
       same place the price comes from, and the strip falls back to the job and the car when
       there is no campaign on. */
    var sp = promo ? promoOn() : null;
    return '<div class="kq-strip' + (sp ? ' kq-strip-promo' : '') + '">' +
      (sp ? '<div class="kq-bf"><b>' + esc(sp.percent + '% off all bodywork') + '</b><span>' +
             esc(sp.name) + ' &mdash; ' + esc(promoEndsSaid(sp)) + '</span></div>'
          : '<div><b>' + esc(FLOWS[S.flow].label) + '</b><span>' + esc(vehicleName()) + '</span></div>') +
      (t && t.count ? '<div class="kq-strip-p">' + (promo ? '<i>Your price</i>' : '') +
        wasStrike() + '<b>' + rangeOf(t, S.lines) + '</b>' +
        (couponOn() || (!S.offerGone && !promoOn() && E.couponEligible(C, t, t.unpriced > 0))
          /* No countdown here. The offer box sits directly above this strip on the booking
             step and carries the clock, and two elements cannot share an id - only the first
             was ever ticking, so this one sat frozen at 00:00 next to a live one. Two
             countdowns on one screen is a fairground anyway; the strip states the discount,
             the box counts it down. */
          ? '<span>less ' + money(coupon().amount) + ' if booked now</span>'
          : '') + '</div>' : '') + '</div>';
  }

  /* ---------- step: calendar ---------- */
  /* The online-booking discount, written once. It used to be built inside viewEstimate and
     printed there; it is built here and printed on the step that can earn it. */
  function calendarOffer() {
    if (!couponAvailable()) return '';
    if (!slotStep()) return '';
    var offer = coupon();
    return '<div class="kq-offer"><div><b>' + money(offer.amount) + ' off if you book a slot now</b>' +
      '<span>Pick a day below in the next <i id="kq-timer">' + fmtLeft() + '</i> and we take ' +
      money(offer.amount) + ' off your <b>final bill</b>, whatever the job turns out to be. Code ' +
      esc(offer.code) + '.</span></div></div>';
  }

  function viewCalendar() {
    var cal = FLOWS[S.flow].cal;
    if (S.mech.indexOf('mot') !== -1 && C.booking && C.booking.slots && C.booking.slots.mot) cal = 'mot';   // 29 Dec 2026 (Logan): MOTs 09:00–15:00
    var days = E.bookableDays(C, cal);
    var day = S.day ? days.filter(function (d) { return d.key === S.day; })[0] : null;
    // The soonest slot the workshop actually has. This is the honest version of urgency: it is
    // true, it is checkable, and when the next free slot is two days out it does the same job
    // that marking slots "full" would — without telling anyone something that isn't so.
    var first = days[0];
    var next = '';
    if (first && (first.free || first.slots).length) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var when = new Date(first.key + 'T00:00:00');
      var gap = Math.round((when - today) / 86400000);
      var label = gap === 1 ? 'tomorrow' : first.long.replace(/,.*$/, '');
      next = '<p class="kq-next"><b>Next free ' + (cal === 'bodywork' ? 'drop-off' : 'slot') +
        ':</b> ' + esc(label) + ' at ' + esc((first.free || first.slots)[0]) +
        (gap > 2 ? ' &mdash; we are booked up until then' : '') + '</p>';
    }
    return '<h2 class="kq-h">Pick your ' + (cal === 'bodywork' ? 'drop-off' : 'slot') + '</h2>' +
      '<p class="kq-help">' + (cal === 'bodywork' ? 'Bodywork stays with us, so this is when you drop it off.' : 'Most mechanical jobs are done the same day.') + '</p>' +
      next +
      summaryStrip(true) +
      /* Here, where it can be acted on: the days are directly underneath it. */
      calendarOffer() +
      '<div class="kq-days">' + days.map(function (d) {
        return '<button type="button" class="kq-day' + (S.day === d.key ? ' on' : '') + '" data-act="day" data-v="' + d.key + '"><i>' + d.dow + '</i><b>' + d.dom + '</b><span>' + d.mon + '</span></button>';
      }).join('') + '</div>' +
      (day ? '<label class="kq-label">' + esc(day.long) + '</label><div class="kq-pills">' +
        day.slots.map(function (s) { var gone = (day.taken || []).indexOf(s) !== -1; return '<button type="button" class="kq-pill' + (gone ? ' kq-pill-gone' : (S.time === s ? ' on' : '')) + '" data-act="time" data-v="' + s + '"' + (gone ? ' disabled aria-label="' + s + ' - already booked"' : '') + '>' + s + (gone ? '<i>Booked</i>' : '') + '</button>'; }).join('') + '</div>' : '') +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-main" data-act="confirm"' +
      (S.day && S.time ? '' : ' disabled') + '>Confirm my booking</button></div>' +
      /* The one WhatsApp route in the funnel, and it sits here rather than beside the price.
         Somebody picking a slot has decided; what stops them now is a practical problem - none
         of these days work, or they want to send a photo before committing - and that is a
         conversation. It carries the quote reference, so they arrive as the lead they already
         are instead of a second one. */
      '<p class="kq-small kq-wa-slot">None of these work? Ring us on ' +
      '<a href="tel:' + PHONE_TEL + '">' + PHONE + '</a> and we&rsquo;ll sort a slot with you.</p>' +
      /* There were two of these, a line apart, both green, both WhatsApp, one asking about days
         and one about times. Two boxes that do the same thing read as two different things, and
         a customer who taps both arrives at the desk twice. One box, covering both reasons
         somebody stalls here: no day suits, or they cannot commit to a time from their phone. */
      // Last step before booking, and the one where people remember the panel they forgot.
      // Without this the only way back is the browser button, which drops the whole widget.
      '<div class="kq-nav kq-nav-amend"><button type="button" class="kq-btn kq-btn-link" data-act="back" data-v="' +
      (S.flow === 'recovery' ? 'flow' : 'build') + '">&larr; Add or change something on the job</button></div>';
  }

  /* ---------- step: starlight packages ----------
     Logan's brief: reg, then four options with a picture under each, slidable, so they can
     swap between them and see the stars get thicker; then book in, with £50 off for booking
     there and then.

     Two decisions worth writing down:

     The roof is drawn rather than photographed. Four photographs of four real headliners would
     be better, and we do not have them - and a stock ceiling of somebody else's work on a page
     selling ours is the kind of thing that gets found out. The drawing is honest about being a
     drawing, and the star field is generated from the tier's density so swapping tiers moves
     the picture rather than swapping one stock image for another.

     The star COUNT is not printed unless the catalogue holds a real one. The number of fibres
     is the whole product and Logan has not given it yet, so the tiers sell on price and on how
     the roof looks. The moment a count goes into the catalogue it appears on the card. Nothing
     here invents one. */
  function starTiers() { return (C && C.starlight && C.starlight.tiers) || []; }
  function starTier(id) {
    var t = starTiers().filter(function (x) { return x.id === (id || S.star); });
    return t.length ? t[0] : null;
  }
  /* A fixed, repeatable star field for a density. Seeded off the tier id so the same package
     draws the same roof every render - a field that reshuffles underneath somebody comparing
     two tiers reads as a loading glitch rather than a choice. */
  function starField(tier) {
    var n = [26, 54, 96, 150][(tier.density || 1) - 1] || 26;
    var seed = 0, id = String(tier.id);
    for (var c = 0; c < id.length; c++) seed = (seed * 31 + id.charCodeAt(c)) % 65536;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var out = '';
    for (var i = 0; i < n; i++) {
      /* Pulled towards the middle of the roof at the lower densities and allowed out to the
         edges as it climbs, which is what the packages actually differ by. */
      var spread = 0.42 + 0.14 * (tier.density || 1);
      var x = 50 + (rnd() - 0.5) * 100 * spread;
      var y = 50 + (rnd() - 0.5) * 100 * spread;
      var r = 0.5 + rnd() * 1.1;
      /* Each star gets its own rhythm so the roof shimmers rather than blinking in unison -
         a field that pulses together reads as a flashing light, not a night sky. The delay and
         the period come from the same seeded generator as the positions, so a package draws
         the same roof, twinkling the same way, every time it is rendered.
         The animation itself is CSS, and it is switched off under prefers-reduced-motion. */
      var base = 0.45 + rnd() * 0.55;
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) +
             '" opacity="' + base.toFixed(2) + '" style="--o:' + base.toFixed(2) +
             ';--d:' + (rnd() * 4).toFixed(2) + 's;--t:' + (2.4 + rnd() * 3.2).toFixed(2) + 's"/>';
    }
    return out;
  }
  function starRoof(tier) {
    /* slice, not the default meet: the card is 16:9 and the field is square, so letting it
       letterbox leaves white bars down both sides of a night sky. */
    return '<svg class="kq-roof" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" ' +
      'aria-label="Illustration of the ' + esc(tier.label) + ' roof">' +
      '<defs><radialGradient id="rg-' + esc(tier.id) + '" cx="50%" cy="46%" r="62%">' +
      '<stop offset="0%" stop-color="#1b2030"/><stop offset="100%" stop-color="#07080d"/>' +
      '</radialGradient></defs>' +
      '<rect width="100" height="100" fill="url(#rg-' + esc(tier.id) + ')"/>' +
      '<g fill="#fff">' + starField(tier) + '</g></svg>';
  }
  function viewStarlight() {
    var tiers = starTiers();
    if (!tiers.length) return '<p class="kq-note">Starlight packages are not loaded. Please ' +
      '<a href="tel:' + PHONE_TEL + '">call ' + PHONE + '</a> and we will price it for you.</p>';
    /* No prices on this screen.
       -------------------------------------------------------------------------------------
       Logan, 6 Dec: "remove the price and just ask how many they want first."

       It was the one step in the whole funnel that led with a figure, which cuts against
       everything the rest of it does: every other service asks what the job is, takes the
       details, and only then shows a number. A customer who reads £1,000 before anybody has
       asked what they want is deciding on the price of the top package rather than on how
       they want their roof to look - and the four packages differ by density, which is a
       picture, not a number.

       So the question is the question, the pictures answer it, and the price arrives on the
       next screen like it does everywhere else. The star count prints when the catalogue
       holds a real one; until Logan supplies them the density carries it, and nothing here
       invents a figure of any kind. */
    return '<h2 class="kq-h">How many stars do you want?</h2>' +
      '<p class="kq-help">Swipe through them. The pictures show how thick the stars sit &mdash; ' +
      'pick the roof you want and your price is on the next screen.</p>' +
      '<div class="kq-stars" role="radiogroup" aria-label="Starlight packages">' +
      tiers.map(function (t) {
        var on = S.star === t.id;
        return '<button type="button" class="kq-star-card' + (on ? ' on' : '') + '" ' +
          'role="radio" aria-checked="' + on + '" data-act="star" data-v="' + esc(t.id) + '">' +
          starRoof(t) +
          '<span class="kq-star-meta">' +
            '<b>' + esc(t.label) + '</b>' +
            (typeof t.stars === 'number'
              ? '<u>' + t.stars.toLocaleString('en-GB') + ' stars</u>' : '') +
            '<em>' + esc(t.blurb || '') + '</em>' +
          '</span></button>';
      }).join('') + '</div>' +
      '<p class="kq-small">Every package is the same price whatever you drive, and it is a ' +
      'fixed price rather than a range. Fitted at our workshop in Hackbridge, and your car ' +
      'stays with us for the day.</p>' +
      '<div class="kq-nav"><button type="button" class="kq-btn kq-btn-main" data-act="to-details"' +
      (S.star ? '' : ' disabled') + '>' +
      (S.star ? 'Next: your details' : 'Pick a roof to carry on') + '</button></div>';
  }

  /* Picking a card re-renders the step, and a fresh row starts at scrollLeft 0 - so tapping
     Premium threw the row back to Starter with the customer's choice off the right-hand edge,
     unselected as far as they could see. The chosen card is put back under the thumb after
     every render. Only the row is scrolled, never the page: scrollIntoView would take the
     document with it and throw somebody halfway down the page for tapping a picture. */
  function bindStars() {
    var row = $('.kq-stars'); if (!row) return;
    var card = row.querySelector('.kq-star-card.on'); if (!card) return;
    var want = card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2;
    row.scrollLeft = Math.max(0, want);
  }

  /* The chosen package as a priced line, so the rest of the funnel - the estimate screen, the
     lead email, the booking - handles it exactly like any other job. low and high are the same
     number, which is what makes the estimate screen print one figure. */
  /* The next package up, offered at the moment the price lands.

     Logan, 6 Dec 2026: "on the price bit may try and upsell to the next package. show both, the
     price of the next one up showing the price with offer too, and just say it's cheaper per star
     and would look much better. wanna upgrade?"

     It sits above the yes/no buttons rather than below them, because below them it is an offer
     made after the decision. The jump is shown as the difference, not as the full price of the
     next package: £200 more reads as an upgrade, £500 reads as starting again.

     The price-per-star line prints only where the catalogue holds a real count for both
     packages and the bigger one genuinely does work out cheaper per star. Until Logan supplies
     the counts, the card makes its case on the picture and the step-up and says nothing about
     stars per pound, because an invented count on this screen is an invented price. */
  function upsellStar() {
    if (S.flow !== 'starlight' || !S.star) return '';
    var tiers = starTiers(), i = -1;
    for (var n = 0; n < tiers.length; n++) if (tiers[n].id === S.star) i = n;
    if (i < 0 || i + 1 >= tiers.length) return '';
    var here = tiers[i], next = tiers[i + 1];
    var full = Number(next.price_inc_vat);
    if (!isFinite(full) || !isFinite(Number(here.price_inc_vat))) return '';
    var p = promoOn(), k = p && p.percent ? (100 - p.percent) / 100 : 1;
    var nowNext = Math.round(full * k), nowHere = Math.round(Number(here.price_inc_vat) * k);
    var step = nowNext - nowHere;
    if (step <= 0) return '';
    var per = '';
    if (typeof here.stars === 'number' && typeof next.stars === 'number' &&
        here.stars > 0 && next.stars > here.stars) {
      var aEach = nowHere / here.stars, bEach = nowNext / next.stars;
      if (bEach < aEach) per = '<span class="kq-up-per"><b>' + (next.stars - here.stars) +
        ' more stars for ' + money(step) + '.</b> That works out at ' + money(bEach) +
        ' a star against ' + money(aEach) + ' on the ' + esc(here.label) + ' &mdash; you are paying ' +
        'less per star for a fuller roof.</span>';
    }
    return '<div class="kq-up">' +
      '<p class="kq-up-h"><b>Want the ' + esc(next.label) + ' instead?</b> ' +
      'It is ' + money(step) + ' more than the ' + esc(here.label) + ', and it is the difference ' +
      'between a roof you notice and a roof people ask you about.</p>' +
      '<div class="kq-up-row">' + starRoof(next) +
        '<div class="kq-up-meta">' +
          '<span class="kq-up-price"><b>' + money(nowNext) + '</b>' +
          (nowNext < full ? '<s>' + money(full) + '</s>' : '') + '</span>' +
          '<em>' + esc(next.blurb || '') + '</em>' + per +
        '</div></div>' +
      '<button type="button" class="kq-btn kq-btn-up" data-act="star-up" data-v="' + esc(next.id) + '">' +
      'Upgrade to the ' + esc(next.label) + ' &mdash; ' + money(step) + ' more</button></div>';
  }

  function starLines() {
    var t = starTier();
    if (!t) return [];
    return [{
      id: 'starlight-' + t.id, name: 'Starlight headliner — ' + t.label,
      low: t.price_inc_vat, high: t.price_inc_vat, kind: 'fixed', source: 'starlight',
      note: t.blurb || ''
    }];
  }

  /* ---------- photographs, attached on the page ----------
     Logan: "get them to attach pictures on there, so it's easier." Until now the only way to
     send a photo was to leave for WhatsApp, which costs the customer an app switch and costs
     the desk a second record to match up by hand. The photographs are the single thing that
     turns a range into a firm price, so the easier route is worth having.

     Three things this has to survive, because it runs on a phone in a car park:

     1. Phone photographs are 4-12MB each. Four of those over a mobile connection is a minute
        of staring at a spinner, so each one is drawn through a canvas at 1600px and re-encoded
        as JPEG first - a couple of hundred kilobytes, and still far more detail than anybody
        needs to see a scuff.
     2. The upload can fail, and it must not fail silently or take the photograph with it. If
        the bucket is not there, or the connection drops, the box says so and hands them the
        WhatsApp route that has always been there, with the quote reference attached.
     3. They are almost always attached AFTER the lead has gone out. So the links follow as an
        addition against the same reference, exactly as the two qualifying answers do, rather
        than raising a second enquiry.

     The bucket is named in the catalogue rather than here, so it can be pointed somewhere else
     without a deploy. If it is missing from the catalogue the whole box stays off the page and
     the WhatsApp route is all there is - which is where this started, so nothing is worse. */
  var SUPA = 'https://mxyrxyhvjndgjqupgstu.supabase.co';
  function photoCfg() {
    var c = C && C.photo_upload;
    return (c && (c.endpoint || c.bucket)) ? c : null;
  }
  function photoRef() {
    return (S.lead && S.lead.id) || 'anon-' + (S.reg || 'noreg').replace(/[^a-z0-9]/gi, '');
  }
  /* Down to something a phone can send on 4G. Longest edge 1600px: a kerbed alloy or a creased
     wing is entirely legible at that size, and it turns a 9MB original into roughly 250KB. */
  function shrink(file) {
    return new Promise(function (done) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var max = 1600, w = img.width, h = img.height;
          if (w > max || h > max) { var k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          cv.toBlob(function (bl) { URL.revokeObjectURL(url); done(bl || file); }, 'image/jpeg', 0.8);
        } catch (e) { URL.revokeObjectURL(url); done(file); }
      };
      // A HEIC straight off an iPhone may not decode here. Send the original rather than nothing.
      img.onerror = function () { URL.revokeObjectURL(url); done(file); };
      img.src = url;
    });
  }
  /* Where the stored photograph can be read back from, when the worker does not say. Empty
     unless a public base is configured, because a guessed address is worse than none. */
  function base(cfg, path) {
    return cfg.public_base ? cfg.public_base.replace(/\/+$/, '') + '/' + path : null;
  }
  function uploadPhoto(blob, n) {
    var cfg = photoCfg();
    if (!cfg) return Promise.resolve(null);
    var path = photoRef() + '/' + Date.now().toString(36) + '-' + n + '.jpg';
    /* Cloudflare, on Logan's instruction (14 Dec 2026). When an endpoint of our own is set in
       the catalogue the photograph goes there as one plain POST and the worker answers with
       the address it stored it at. No key is sent from the browser - the worker holds the
       bucket, so nothing on this page can be used to read or overwrite anybody's photographs.
       With no endpoint set it falls through to the old storage route below, so the switch is
       a line of catalogue rather than a release. */
    if (cfg.endpoint) {
      /* A stalled upload used to hang until the browser gave up, which on a phone is most of a
         minute of nothing. Twenty seconds is far longer than a 200KB photograph needs and far
         shorter than a customer will wait. */
      var ctrl = window.AbortController ? new AbortController() : null;
      var killer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
      return fetch(cfg.endpoint.replace(/\/+$/, '') + '/' + path, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'image/jpeg' },
        body: blob,
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(killer);
        if (!r.ok) {
          return r.text().then(function (body) {
            throw new Error('upload ' + r.status + ' ' + (body || '').slice(0, 160));
          }, function () { throw new Error('upload ' + r.status); });
        }
        return r.json().then(function (j) {
          return (j && j.url) || base(cfg, path);
        }, function () { return base(cfg, path); });
      });
    }
    return fetch(SUPA + '/storage/v1/object/' + encodeURIComponent(cfg.bucket) + '/' + path, {
      method: 'POST',
      headers: { apikey: BRAIN_KEY, Authorization: 'Bearer ' + BRAIN_KEY, 'Content-Type': blob.type || 'image/jpeg', 'x-upsert': 'true' },
      body: blob
    }).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (body) {
          throw new Error('upload ' + r.status + ' ' + (body || '').slice(0, 160));
        }, function () { throw new Error('upload ' + r.status); });
      }
      return SUPA + '/storage/v1/object/public/' + cfg.bucket + '/' + path;
    });
  }
  /* One follow-up for however many photographs they attach, a few seconds after the last one
     lands. Sent per photograph it would be four emails about one car. */
  var PHOTO_SEND = null, PHOTO_FLAG = false;
  /* Object URLs for the thumbnails, by the same index as S.photos. Deliberately not saved:
     they are only valid for this document, and a stale one restored from sessionStorage
     would be a broken image rather than a missing one. */
  var THUMBS = [];
  function photoFollowUp() {
    clearTimeout(PHOTO_SEND);
    PHOTO_SEND = setTimeout(function () {
      if (!S.photos || !S.photos.length || !(S.lead && S.lead.phone)) return;
      track('quote_photos', { flow: S.flow, count: S.photos.length });
      /* True only for the duration of this one send. Held in state it would survive into the
         booking confirmation, and that email would arrive titled "3 PHOTOS for web-xxxx"
         instead of saying somebody had booked. */
      PHOTO_FLAG = true;
      S.photoSent = true; save();
      sendLead().then(function () { PHOTO_FLAG = false; }, function () { PHOTO_FLAG = false; });
    }, 4000);
  }
  function photoBox() {
    if (!photoCfg()) return '';
    var n = (S.photos || []).length;
    return '<div class="kq-photos" id="kq-photos">' +
      '<label class="kq-photo-add" for="kq-photo-in">' +
        '<span class="kq-photo-ico" aria-hidden="true">' + CAM_ICON + '</span>' +
        '<span><b>' + (n ? 'Add another photo' : 'Add photos of the damage') + '</b>' +
        '<em>' + (n
          ? 'Sent straight to the estimator with your quote.'
          : 'It is what turns this range into a firm price &mdash; and it costs you nothing either way.') +
        '</em></span>' +
      '</label>' +
      '<input class="kq-photo-in" id="kq-photo-in" type="file" accept="image/*" multiple hidden/>' +
      /* Shown from the file on the phone, not from the bucket. The uploaded copy may be a
         moment behind, or the bucket may not be readable without a signature, and either way
         the customer would be looking at a broken-image icon over a photograph they had just
         taken - which reads as "it didn't work" on the one screen where it did. The stored
         link is the fallback, for a reload that has outlived the local copy. */
      '<div class="kq-photo-strip">' + (S.photos || []).map(function (u, i) {
        return '<span class="kq-photo-thumb"><img src="' + esc(THUMBS[i] || u) + '" alt="" ' +
          'onerror="this.parentNode.classList.add(&quot;kq-photo-plain&quot;);this.remove()"/></span>';
      }).join('') + '</div>' +
      '<p class="kq-photo-msg" role="status" hidden></p></div>';
  }
  function bindPhotos() {
    var wrap = $('#kq-photos'); if (!wrap) return;
    var input = wrap.querySelector('.kq-photo-in'), msg = wrap.querySelector('.kq-photo-msg');
    if (!input) return;
    function say(t, bad) {
      msg.innerHTML = t; msg.hidden = !t;
      msg.className = 'kq-photo-msg' + (bad ? ' kq-photo-bad' : '');
    }
    input.addEventListener('change', function () {
      var files = [].slice.call(input.files || []).slice(0, 6);
      if (!files.length) return;
      input.value = '';
      /* Set before a byte moves, so the way on opens immediately. */
      S.photoTried = true; save();
      var goOn = document.querySelector('[data-act="photos-done"]');
      if (goOn) { goOn.disabled = false; goOn.innerHTML = 'Done &mdash; show my price'; }
      say('Sending ' + files.length + ' photo' + (files.length > 1 ? 's' : '') + '… you can carry on.', false);
      var done = 0, failed = 0;
      Promise.all(files.map(function (f, i) {
        var kept = null;
        return shrink(f).then(function (bl) { kept = bl; return uploadPhoto(bl, i); })
          .then(function (url) {
            if (!url) { failed++; return; }
            done++;
            THUMBS[(S.photos || []).length] = URL.createObjectURL(kept);
            S.photos = (S.photos || []).concat([url]);
            save();
          })
          /* Say why in the console. The customer never needs to know, but when uploads stop
             working the status is the whole diagnosis - 400 means the bucket is not there,
             403 means it exists but the anon role has no insert policy - and swallowing it
             left us guessing. Logan hit this live on 14 Dec 2026. */
          .catch(function (e) {
            failed++;
            try { console.warn('[kith] photo upload failed:', (e && e.message) || e); } catch (x) {}
          });
      })).then(function () {
        if (done) { render(); photoFollowUp(); }
        var box = $('#kq-photos');
        if (!box) return;
        var m = box.querySelector('.kq-photo-msg');
        if (!m) return;
        if (failed && !done) {
          /* This used to say "that didn't upload" and hand them a WhatsApp link. Two things
             wrong with it. The link takes them OUT of the funnel at the step before their
             details, so a failed upload cost the whole lead; and the main button stays
             disabled behind it, so the only ways on were that link or the small "I'm not at
             the car" line. Logan, 8 Dec 2026: "if it doesn't upload just let them go through
             the funnel and ask them to send pictures when they're contacted - we don't want
             them to leave this funnel."

             So the photos are simply dropped and they carry on. It is our upload that failed,
             not their photograph, and the estimator asks for it on the call - which is flagged
             on the lead below so somebody actually does. */
          S.photoFailed = true; save();
          m.innerHTML = 'We could not attach those here &mdash; that is our end, not your photo. ' +
            '<b>Carry on</b> and we will ask for them when we call.';
          m.className = 'kq-photo-msg'; m.hidden = false;
          var go = root.querySelector('[data-act="photos-done"]');
          if (go) { go.disabled = false; go.textContent = 'Carry on without photos'; }
        } else {
          m.innerHTML = done + ' photo' + (done > 1 ? 's' : '') + ' sent to the estimator.' +
            (failed ? ' ' + failed + ' didn’t go through — try that one again.' : '');
          m.className = 'kq-photo-msg'; m.hidden = false;
        }
      });
    });
  }
  var CAM_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.2a1.5 1.5 0 0 0 1.25-.67l.6-.9A1.5 1.5 0 0 1 9.8 4.8h4.4a1.5 1.5 0 0 1 1.25.67l.6.9A1.5 1.5 0 0 0 17.3 7h2.2A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z"/>' +
    '<circle cx="12" cy="13" r="3.4"/></svg>';

  /* ---------- step: the last few details ----------
     The rest of what our own intake form asks, put to the customer once they have said yes to the price - never before
     it, so it costs no leads: the job is already on the pipeline by now and every answer here is optional. */
  var MORE_SIGNS = ['Warning light on the dash', 'Grinding, knocking or clunking', 'Smoke', 'Won\u2019t start or cuts out', 'Steering pulls or wobbles', 'Burning, fuel or coolant smell', 'Overheating', 'Brakes feel soft', 'Tyres worn to the cords'];
  function knownMiles() { var n = (typeof nowMilesN === 'function' && nowMilesN()) || Number(String(S.miles || '').replace(/[^0-9]/g, '')) || 0; return n ? String(n) : ''; }
  function viewMore() {
    var m = S.more || {}, mech = S.flow === 'mechanical' || S.flow === 'tyres' || S.flow === 'tuning';
    var pick = function (k, items) { return '<div class="kq-qual-set">' + items.map(function (i) {
      return '<button type="button" class="kq-qual' + (m[k] === i[0] ? ' on' : '') + '" data-act="more-pick" data-v="' + k + ':' + esc(i[0]) + '" aria-pressed="' + (m[k] === i[0]) + '"><b>' + esc(i[1]) + '</b></button>'; }).join('') + '</div>'; };
    var q = function (label, body) { return '<fieldset class="kq-qual-q kq-qual-flat"><legend class="kq-label">' + label + '</legend>' + body + '</fieldset>'; };
    var box = function (id, label, val, extra) { return '<div><label class="kq-label" for="kq-m-' + id + '">' + label + '</label><input class="kq-input" id="kq-m-' + id + '" value="' + esc(val || '') + '" ' + (extra || '') + '/></div>'; };
    return '<h2 class="kq-h">We&rsquo;ve got it. A few quick extras?</h2>' +
      '<p class="kq-help">Your enquiry is already with us. Fill in what you can and we can have your final price ready when we ring.</p>' +
      q('Who is paying?', pick('pay', [['own', 'Me'], ['business', 'My company'], ['warranty', 'Warranty company']])) +
      (m.pay === 'business' || m.pay === 'warranty' ? '<div class="kq-row">' + box('company', 'Company name', m.company, 'maxlength="80" autocomplete="organization"') + '</div>' : '') +
      (S.flow === 'bodywork' ? q('Going through insurance?', pick('ins', [['Yes', 'Yes'], ['No', 'No'], ['Not sure', 'Not sure']])) : '') +
      ((S.mech.indexOf('mot') !== -1 || S.wantMot) && !S.motClass ? q('What is it?', pick('kind', [['Car', 'Car'], ['Small van', 'Small van'], ['Large van (MOT class 7)', 'Large van, over 3,000kg'], ['Minibus or camper', 'Minibus or camper']])) : '') +
      (mech ? '<fieldset class="kq-qual-q"><legend class="kq-label">Noticed any of these?</legend>' + MORE_SIGNS.map(function (s, i) {
        return '<label class="kq-check"><input type="checkbox" name="kq-sign" value="' + esc(s) + '"' + ((m.signs || []).indexOf(s) >= 0 ? ' checked' : '') + '/> ' + esc(s) + '</label>'; }).join('') + '</fieldset>' : '') +
      // 29 Dec 2026 (Logan: "we already have their mileage — why again?"): asked only if we don't have it yet.
      '<div class="kq-row">' + /* 29 Dec 2026 (Logan): no mileage question in the extras, on any page. */
      (S.day ? '' : box('day', 'Day that suits you', m.day, 'type="date" min="' + new Date().toISOString().slice(0, 10) + '"')) + '</div>' +
      '<div>' + box('notes', 'Anything else we should know?', m.notes, 'maxlength="300"') + '</div><div class="kq-row" style="margin-top:12px">' + box('code', 'Discount or referral code', m.code, 'maxlength="30" autocapitalize="characters"') + '</div>' +
      '<button type="button" class="kq-btn kq-btn-main" data-act="more-go">Send</button>' +
      '<p class="kq-small kq-change"><button type="button" class="kq-link-btn" data-act="more-skip">Skip &mdash; just ring me</button></p>';
  }
  function readMore() {
    var m = S.more; ['company', 'miles', 'day', 'notes', 'code'].forEach(function (k) { var el = $('#kq-m-' + k); if (el) m[k] = el.value.trim(); });
    m.miles = String(m.miles || knownMiles() || '').replace(/[^0-9]/g, '');
    var c = $$('input[name="kq-sign"]'); if (c.length) m.signs = c.filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
  }

  /* ---------- step: done ---------- */
  /* Hand what the funnel already knows to accident-claim.html, so a customer who has just
     given us their name, number and registration is not asked for all three again on the very
     next screen. That form keeps its draft in localStorage under 'kith-claim-c' and reads it on
     load, and it is served from the same origin, so writing the key here is all it takes -- no
     change to the form and nothing in the URL, which matters because a registration and a phone
     number in a query string end up in logs and shared links.

     Blanks only. If they have already started the form, their own answers win: this is a
     convenience, not an overwrite, and silently replacing something a customer typed about
     their own accident would be worse than asking twice. */
  var CLAIM_SEEDED = false;
  function seedClaimForm() {
    if (CLAIM_SEEDED) return;
    CLAIM_SEEDED = true;
    try {
      var L = lead() || {}, v = S.vehicle || {}, d = {};
      try { d = JSON.parse(localStorage.getItem('kith-claim-c') || '{}') || {}; } catch (e) { d = {}; }
      var put = function (k, val) {
        if (val === undefined || val === null) return;
        val = String(val).trim();
        if (!val) return;
        if (d[k] === undefined || d[k] === '') d[k] = val;
      };
      put('ownName', L.name);
      put('ownTel', L.phone);
      put('ownEmail', L.email);
      put('reg', v.registrationNumber || S.reg || (L.reg || ''));
      put('make', v.make);
      put('model', v.model || S.model);
      put('colour', v.colour);
      localStorage.setItem('kith-claim-c', JSON.stringify(d));
    } catch (e) { /* a blocked or full localStorage just means they fill it in themselves */ }
  }

  /* The one route to the film, used from the price screen and from the filter question.

     Logan, 7 Dec 2026: "if they press price over quality send them to the VSL straight away.
     Say: you picked price over quality, that's why you're here, that's not how we work. We
     prioritise quality and that comes at a cost, and that's why this funnel is here, for you
     to understand it."

     why=price arrives before any figure has been shown, so the page is answering the answer
     they gave rather than a number they have seen. The lead is already sent either way: they
     are filtered into the argument, not out of the business. */
  function toFilm(why) {
    var t = S.totals || {};
    track(why === 'price' ? 'quote_filtered_price_first' : 'quote_price_objection',
          { value: t.low || 0, currency: 'GBP', flow: S.flow });
    save();
    /* The plate travels with them. Everything downstream is personal to their car - the
       estimate, the £50 code, now the warranty code - and a code with their own registration
       in it is a code they believe belongs to them rather than a coupon off the internet.
       Logan, 7 Dec 2026. */
    var reg = ((S.vehicle || {}).registrationNumber || S.reg || (S.lead && S.lead.reg) || '')
      .toUpperCase().replace(/[^A-Z0-9]/g, '');
    var sp = (function () { try { return spread(t, S.lines); } catch (e) { return t; } })() || t;   // 29 Dec: the range, not the exact figure
    var q = ['lo=' + (Math.ceil(sp.low) || ''), 'hi=' + (Math.ceil(sp.high) || ''),
             'job=' + encodeURIComponent(jobSummary()), 'why=' + (why || 'objection'),
             'reg=' + encodeURIComponent(reg)];
    /* Two different conversations, so two different pages.

       objection: they have been shown a figure and think it is too much. why-our-price argues
       about that number, which is what it was built to do.

       price: they told the filter that price matters more to them than how long the repair
       lasts, and they get here BEFORE any figure. why-our-price only swapped its headline for
       them and then carried on arguing about a number they had not seen - so they got an
       answer to a question they had not asked. price-vs-quality is written for them start to
       finish: materials, workmanship, what a repair does to the car afterwards, and who
       guarantees it. Logan, 8 Dec 2026. */
    location.href = (why === 'price' ? '/price-vs-quality.html?' : '/why-our-price.html?')
      + q.join('&');
  }

  function viewDone() {
    var booked = S.day && S.time, cal = FLOWS[S.flow].cal;
    var when = booked ? new Date(S.day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + S.time : null;
    var urgent = callbackFlow();
    /* A non-fault claim needs far more than this funnel asks for - the other driver, their
       insurer, the circumstances, the witnesses - and that is what accident-claim.html is for.
       Logan, 6 Dec 2026: "with the accident management route, I want them to fill out the
       accident management form."

       The funnel still takes the short intake first and sends it, so the lead is captured
       whatever happens next. Then the form, carrying what we already know, so nobody is asked
       their name and registration twice in the same five minutes. Dropping someone straight
       from an advert into a five-step form loses most of them; capturing the lead and then
       asking loses none of them. */
    if (S.flow === 'accident') {
      seedClaimForm();
      /* This screen used to hand them an excuse. "Not urgent? Do it when you have five
         minutes - we will ring you either way" told a customer, in writing, that the form was
         optional, and most of them took the offer. Logan, 7 Dec 2026: "we want them to fill out
         the claim form."

         The reason to do it now is a real one, so it is the one given: the details that decide
         whether liability is accepted - the other driver's registration, what they said, who
         saw it - are the details people cannot recover by tomorrow. That is true, it is in the
         customer's own interest, and it does not promise anything on the partner's behalf. The
         safety line stays, because somebody standing on a live carriageway needs it more than
         we need a form. */
      /* 29 Dec 2026 (Logan): "we want them to fill out the form on this landing page — if they don't do it
         here it's useless having the landing page". The claim form now opens right here, inside the page,
         already filled with what they told us — no button sending them off to another page. */
      return '<div class="kq-done"><h2 class="kq-h">We&rsquo;ve got it. Now fill in the claim &mdash; this is what opens it.</h2>' +
        '<p><b>Do it now, while you still remember</b> &mdash; their registration, what they said, who saw it. ' +
        'Your name and reg are already filled in. It saves as you go.</p>' +
        '<iframe src="/accident-claim.html?embed=1" title="Claim details" style="width:100%;height:80vh;min-height:560px;border:1px solid #e5e7eb;border-radius:14px;margin:10px 0;background:#fff" loading="eager"></iframe>' +
        '<p class="kq-small">If the car is undriveable or you are stood somewhere unsafe, ' +
        'ring us on <a href="tel:' + PHONE_TEL + '">' + PHONE + '</a> now &mdash; and 999 first if ' +
        'you are on a live carriageway.</p></div>';
    }
    if (urgent) {
      return '<div class="kq-done"><h2 class="kq-h">We&rsquo;ve got it. Sit tight.</h2>' +
        '<p>Your details are with us now and you are at the top of the queue. We&rsquo;ll ring you straight back on the number you gave us.</p>' +
        '<p class="kq-small">If you are on a live carriageway, get out of the car and stand behind the barrier. If you feel unsafe, ring 999 first, then us.</p>' +
        '<div class="kq-nav-wrap"><a class="kq-btn kq-btn-main" href="tel:' + PHONE_TEL + '">Call us now on ' + PHONE + '</a></div></div>';
    }
    /* They accepted the range on a funnel that no longer books a slot. This is the screen
       that replaces the calendar, so it has to do the calendar's job: say plainly what happens
       next and when, rather than leaving somebody who has just said yes looking at a thank-you
       and wondering whether anything is actually going to happen. */
    if (S.accepted && !booked) {
      return '<div class="kq-done"><h2 class="kq-h">We&rsquo;ve got it.</h2>' +
        '<p class="kq-big-when">Your final price is next.</p>' +
        '<p>We&rsquo;re working out one final price for your car now. When it&rsquo;s ready, ' +
        'Logan rings you on the number you gave us to go through it.</p>' +
        '<p class="kq-small">We&rsquo;re open Mon&ndash;Fri 8am&ndash;8pm and Sat 8am&ndash;5pm. ' +
        'Nothing starts, and nothing is charged, until you have that figure in writing and say ' +
        'go ahead.</p>' +
        motReminder() + '</div>';
      /* Logan, 6 Dec: "no need to send photo and give the number button — tell them they will
         be contacted asap." Both came off. The photographs were already asked for on their own
         screen two steps back, and a WhatsApp button and a phone number on the screen that
         says we are ringing them invites a second conversation about an enquiry that is
         already in hand - which is how one customer becomes two records at the desk. The
         screen now does one thing: tells them it is dealt with and when. */
    }
    return '<div class="kq-done"><h2 class="kq-h">' + (booked ? 'You&rsquo;re booked in.' : 'Your estimate is on its way.') + '</h2>' +
      (booked ? '<p class="kq-big-when">' + esc(when) + '</p><p>' + (cal === 'bodywork' ? 'Drop the car to us at Unit 1, Soho Mills, Hackbridge SM6 7HN.' : 'Bring it to Unit 1, Soho Mills, Hackbridge SM6 7HN.') + ' We&rsquo;ll call to confirm and send the written price first.</p>'
        : '<p>We&rsquo;ve got your details and will be in touch ' + replyWhen() + '. We&rsquo;re open Mon–Fri 8am–8pm and Sat 8am–5pm.</p>') +
      (couponOn() ? '<p class="kq-saved"><b>' + money(coupon().amount) + ' off your final bill</b> · code ' + esc(coupon().code) + ' · applied when we invoice, whatever the job comes to</p>' : '') +
      // They came for a repair; the MOT date is something we happen to know and they often don't.
      // Worth one line on the way out, whichever flow they used.
      motReminder() +
      // Attach them here rather than only on WhatsApp. Somebody who has just booked is standing
      // at the car more often than not, and this is the last screen they will see.
      (S.flow === 'bodywork' ? photoBox() : '') +
      (S.flow === 'bodywork' && !photoCfg() ? '<p class="kq-small">Bring the car in and we&rsquo;ll look at it &mdash; or we&rsquo;ll ask for photographs when we ring you.</p>' : '') +
      (booked ? '<div class="kq-nav-wrap"><a class="kq-btn kq-btn-ghost" href="' + icsHref() + '" download="kith-cars-booking.ics">Add to my calendar</a></div>' : '') +
      '<div class="kq-nav-wrap"><a class="kq-btn kq-btn-ghost" href="tel:' + PHONE_TEL + '">Call ' + PHONE + '</a></div></div>';
  }
  // Opens WhatsApp with the panels the customer has tapped already written out, so all they have
  // to add is the photograph. Used before a price exists, which is why it does not touch S.lines.
  function waPhotoLink(picked) {
    var names = (picked || []).map(function (id) {
      var p = CAR_PANELS.filter(function (x) { return x.id === id; })[0];
      return p ? p.label : id;
    });
    var msg = waPrefix() + 'Hi KITH, I would like a price for bodywork on my ' + vehicleName() +
      (S.vehicle && S.vehicle.registrationNumber ? ' (' + S.vehicle.registrationNumber + ')' : '') + '.\n' +
      (names.length ? 'Damage to: ' + names.join(', ') + '.\n' : '') +
      'Photo attached.';
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  /* Inline so the box renders with no network round trip - it sits on the booking step and a
     late-loading icon there reads as a broken button. */
  var WA_ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" ' +
    'aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15' +
    '-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75' +
    '-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02' +
    '-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04' +
    '1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22' +
    '1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.28.17-1.41-.07-.13-.27-.2-.57-.35z"/>' +
    '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 ' +
    '9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm0 18.15h-.01' +
    'a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 0 1-1.26-4.38c0-4.54 ' +
    '3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.42a8.19 8.19 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.24 ' +
    '8.23z"/></svg>';

  /* Opening hours in one place, and the only place a reply time is written down.

     "We'll be in touch in the next five minutes" is a promise somebody has to keep, and at
     eleven on a Sunday night nobody is there to keep it. The old line said "within 30 minutes
     during opening hours (Mon-Sat 8am-8pm)", which was wrong twice over: it ran past closing
     on a Saturday, and it was a different promise from the one Logan now makes. */
  function openNow(d) {
    d = d || new Date();
    var day = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
    if (day === 0) return false;                // closed Sunday
    if (day === 6) return h >= 8 && h < 17;     // Saturday, 8am-5pm
    return h >= 8 && h < 20;                    // Monday to Friday, 8am-8pm
  }
  function replyWhen() {
    return openNow() ? 'in the next five minutes' : 'as soon as we open';
  }

  function waLink() {
    var msg = waPrefix() + 'Hi KITH, I got an online estimate for ' + vehicleName() + (S.vehicle && S.vehicle.registrationNumber ? ' (' + S.vehicle.registrationNumber + ')' : '') + ':\n' +
      S.lines.map(function (l) { return '• ' + l.name + (typeof l.low === 'number' ? ': ' + range(l.low, l.high) : ''); }).join('\n') +
      (S.day && S.time ? '\nSlot: ' + S.day + ' ' + S.time : '');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  /* ---------- lead out: email + unified inbox always, CRM board when configured ---------- */
  /* 26 Dec 2026 (Logan: "the lead should be able to fill out the exact form using the website so it comes into the
     sales funnel straight away"). The CRM reads `work`, `make`, `intakeAnswers`… - the names kith-intake.html saves - and
     this payload carried none of them, so every website lead sat in Mechanical repairs with no description. These are
     those fields, from what the customer answered here, so nobody types them in again. */
  var CRM_LINE = { bodywork: 'bodywork', starlight: 'bodywork', tyres: 'tyres', tuning: 'tuning' };
  function formFinished() { return !!(S.accepted || S.objected || S.qualSent || callbackFlow() || S.flow === 'recovery' || (S.day && S.time)); }
  function workLine() {
    var names = S.lines.map(function (l) { return l && l.name; }).filter(Boolean).join(' + ');
    if (S.flow === 'accident') return 'Accident claim - ' + ({ theirs: 'not their fault', mine: 'their fault', unsure: 'fault not settled' }[S.acc.fault] || 'fault not said');
    return (S.flow === 'mechanical' && names ? '' : FLOWS[S.flow].label + (names ? ': ' : '')) + names;
  }
  function crmFields(p) {
    var m = S.more || {}, v = p.vehicle, ans = [], now = new Date(), add = function (q, a) { a = String(a == null ? '' : a).trim(); if (a) ans.push({ q: q, a: a }); };
    var seen = p.webEstimate ? range(p.webEstimate.lo, p.webEstimate.hi) + ' inc VAT' : '';
    var happy = S.accepted || p.requestedSlot ? 'yes' : S.objected ? 'no' : '';
    add('What they want', workLine());
    add('Price they saw on the website', seen);
    add('Happy with the price?', happy);
    if (p.qual) { add('How soon', p.qual.whenSaid); add('Budget', p.qual.budgetSaid); add('Cares more about', p.qual.careSaid); }
    if (p.requestedSlot) add('Slot picked', p.requestedSlot.date + ' ' + p.requestedSlot.time);
    if (S.flow === 'bodywork') add('How it happened', { hit: S.bfault === 'theirs' ? 'Another driver hit them' : 'An accident, their fault' }[S.cause] || S.cause);
    add('Collect and return the car', p.collection ? 'Yes' : '');
    add('Wants the MOT done too', p.wantMot ? 'Yes' : '');
    add('MOT runs out', v.motExpiry);
    add('Photos', p.photos.length ? '' : S.photoFailed ? 'Upload failed - ask for them' : S.photosLater ? 'Will send them later' : '');
    add('Who is paying', { own: 'Customer', business: 'A business', warranty: 'A warranty company' }[m.pay]);
    add('Company', m.company); add('Going through insurance?', m.ins);
    add('Mileage', m.miles); add('Type of vehicle', m.kind);
    add('Warning signs they ticked', (m.signs || []).join(', '));
    add('Day that suits', m.day); add('Discount / referral code', m.code); add('Notes', m.notes);
    var said = S.accepted ? 'Happy with the price' + (seen ? ' (' + seen + ')' : '') + ' - final estimate next'
      : p.requestedSlot ? 'Booked a slot: ' + p.requestedSlot.date + ' ' + p.requestedSlot.time
      : S.objected ? 'Not happy with the price' + (seen ? ' (' + seen + ')' : '')
      : p.log[0].text && callbackFlow() ? p.log[0].text
      : formFinished() ? 'Form filled in' + (seen ? ', saw ' + seen : '') : 'Started the form - details in, still answering';
    var out = {
      work: workLine(), make: v.make, model: v.model, year: v.year, fuel: v.fuel, engineSize: v.engine_cc,
      serviceType: S.flow === 'mechanical' ? '' : S.flow, stageAt: now.getTime(), createdAt: now.toISOString(),
      wa: /^07/.test(p.phone), parts: [], payments: [], fromWebsite: true, intakeAnswers: ans, photoLinks: p.photos,
      log: [{ t: now.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }), at: now.toISOString(), by: 'Website', s: 'Website form: ' + said }]
    };
    if (CRM_LINE[S.flow]) out.line = CRM_LINE[S.flow];
    if (S.flow !== 'accident') {
      /* Same as the staff form: a business is left for a person to set Retail or Trade - ticking it here never earns trade rates by itself. */
      out.custType = m.pay === 'warranty' ? 'Warranty' : m.pay === 'business' ? '' : 'Retail'; out.custTypeBy = 'Website';
      if (m.pay === 'business') { out.isB2B = true; out.company = m.company; }
    }
    if (m.miles) out.mileage = m.miles;
    if (m.notes) out.notes = m.notes;
    if (m.code) out.discountCode = m.code.toUpperCase();
    if (/7/.test(m.kind)) out.judgement = { mot_class: '7' };
    if ((m.signs || []).length) out.judgement = Object.assign(out.judgement || {}, { safety_flags: m.signs });
    if (happy) out.happy = happy;
    if (S.objected && !S.accepted) out.happyReason = 'Didn\u2019t like the price \u2014 sent to the video';
    if (formFinished()) out.formDoneAt = now.toISOString();
    return Object.assign({}, p, out);
  }

  /* ---------- the CRM job ----------
     Written the moment the details are in and again at each answer, not once at the end: before this, somebody who closed
     the page on the price only ever reached us as an email. One job per form. If the link came from a job (`ref`), that
     job is filled in rather than a second one made. Staff always win: their stage, and anything they have typed, is kept,
     and once a job has moved past Intake / Range the work and price are left alone. */
  var CRM_ROW = null, CRM_Q = Promise.resolve();
  function crmMerge(old, neu) {
    var out = Object.assign({}, old), open = !old.stage || old.stage === 'intake' || old.stage === 'range', web = !!old.fromWebsite;
    var adding = !!S.addTo && old.work && String(old.work).indexOf(neu.work) < 0;
    var keep = { stage: 1, stageAt: 1, createdAt: 1, source: 1, log: 1, intakeAnswers: 1, photoLinks: 1, photos: 1, parts: 1, payments: 1, custType: 1, custTypeBy: 1, isB2B: 1 };
    var job = { work: 1, jobs: 1, webEstimate: 1, webWas: 1, line: 1, serviceType: 1, service: 1, vehicle: 1, judgement: 1 };
    Object.keys(neu).forEach(function (k) {
      var v = neu[k]; if (keep[k] || v === '' || v == null) return;
      if (job[k]) { if (open && !(S.addTo && old[k])) out[k] = v; return; }
      if (/^(happy|happyReason|formDoneAt|qual|priority|requestedSlot|collection|wantMot)$/.test(k) || !old[k] || (web && !old.updatedAt)) out[k] = v;
    });
    if (neu.happy === 'yes') delete out.happyReason;
    if (open && adding) { out.work = old.work + ' + ' + neu.work; out.jobs = (old.jobs || []).concat(neu.jobs || []); }
    if (!old.custType || old.custTypeBy === 'Website') { if ('custType' in neu) { out.custType = neu.custType; out.custTypeBy = neu.custTypeBy; if (neu.isB2B) out.isB2B = true; else if (old.custTypeBy === 'Website') delete out.isB2B; } }
    var qs = {}, first = old.work && !web && old.work !== neu.work ? [{ q: 'What they first asked for', a: old.work }] : [];
    (neu.intakeAnswers || []).forEach(function (x) { qs[x.q] = 1; });
    var was = Array.isArray(old.intakeAnswers) ? old.intakeAnswers : [];
    out.intakeAnswers = first.concat(was.filter(function (x) { return x && (S.addTo || !qs[x.q]); }), neu.intakeAnswers || []);
    out.photoLinks = (old.photoLinks || []).concat((neu.photoLinks || []).filter(function (u) { return (old.photoLinks || []).indexOf(u) < 0; }));
    if (Array.isArray(neu.photos)) out.photos = Array.isArray(old.photos) ? out.photoLinks : (old.photos || neu.photos);
    var has = {}; (old.log || []).forEach(function (l) { if (l) has[l.s || l.text] = 1; });
    out.log = (old.log || []).concat((neu.log || []).filter(function (l) { return !has[l.s]; }));
    return out;
  }
  function crmCall(method, q, body, ret) {
    var k = C.crm.anon_key, h = { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' };
    if (body) h.Prefer = (method === 'POST' ? 'resolution=ignore-duplicates,' : '') + 'return=representation';
    /* keepalive: the write still lands if the page is closing (the film, a shut tab) */
    return fetch(C.crm.supabase_url.replace(/\/$/, '') + '/rest/v1/' + (C.crm.table || 'jobs') + '?' + q + (ret === false ? '' : '&select=id,data,updated_at'),
      { method: method, headers: h, body: body ? JSON.stringify(body) : undefined, keepalive: !!body })
      .then(function (r) { if (!r.ok) throw new Error('crm ' + r.status); return r.json(); }).then(function (a) { return (a && a[0]) || null; });
  }
  function crmLast9(p) { return String(p || '').replace(/\D/g, '').slice(-9); }
  function crmFind(phone) {
    var id = S.crmId || (S.addTo && S.addTo !== 'earlier' ? S.addTo : '');
    if (id) return crmCall('GET', 'id=eq.' + encodeURIComponent(id));
    var ref = String(S.ref || '').replace(/[^A-Za-z0-9_-]/g, ''); if (!ref || ref.charAt(0) === '_') return Promise.resolve(null);
    return crmCall('GET', 'or=(id.eq.' + ref + ',data-%3E%3EleadId.eq.' + ref + ')&limit=1').then(function (row) {
      var d = row && row.data;
      /* Only the same customer's own open job: a forwarded link starts a job of its own. */
      return d && !d.mergedInto && !d.deleted && (d.stage === 'intake' || d.stage === 'range') && crmLast9(d.phone) === crmLast9(phone) && crmLast9(phone).length === 9 ? row : null;
    }).catch(function () { return null; });
  }
  function crmWrite(id, job, tries) {
    return (CRM_ROW ? Promise.resolve(CRM_ROW) : crmFind(job.phone)).then(function (row) {
      if (!row) return crmCall('POST', 'on_conflict=id', { id: id, data: job, updated_at: new Date().toISOString() }).then(function (r) {
        S.crmId = id; save(); if (r) { CRM_ROW = r; return 'sent'; }
        return tries > 0 ? crmWrite(id, job, tries - 1) : 'failed';   // already there (a retry): read it and add to it
      });
      S.crmId = row.id; save();
      if (row.data.mergedInto) return 'sent';
      return crmCall('PATCH', 'id=eq.' + encodeURIComponent(row.id) + '&updated_at=eq.' + encodeURIComponent(row.updated_at), { data: crmMerge(row.data, job), updated_at: new Date().toISOString() }).then(function (r) {
        if (r) { CRM_ROW = r; return 'sent'; }
        CRM_ROW = null;                                                  // somebody saved it in between: read again, keep theirs
        return tries > 0 ? crmWrite(id, job, tries - 1) : 'failed';
      });
    });
  }
  function crmPush() {
    if (!(C.crm && C.crm.supabase_url && C.crm.anon_key)) return Promise.resolve('not connected');
    if (!lead().phone) return Promise.resolve('no details yet');
    if (!S.lead.id) { S.lead.id = 'web-' + Date.now().toString(36); save(); }
    var id = S.lead.id, job = crmFields(leadPayload());
    CRM_Q = CRM_Q.then(function () { return crmWrite(id, job, 3); }).catch(function () { return 'failed'; });
    return CRM_Q;
  }

  function leadPayload() {
    var v = S.vehicle || {}, t = S.totals;
    return {
      priority: (S.flow === 'recovery' && S.rec.when === 'now') ? 'urgent' : (S.flow === 'accident' ? 'hot' : (S.day && S.time ? 'hot' : 'warm')),
      source: 'Website instant quote',
      lastService: (LAST_SVC.filter(function (x) { return x[0] === S.lastService; })[0] || [])[1] || '',
      mileage: S.miles || '', lastServiceMileage: S.lastMiles || '', lastDone: (S.lastDone || []).map(function (k) { return (LAST_DONE.filter(function (x) { return x[0] === k; })[0] || [k, k])[1]; }).join(', '),
      dueSuggested: S.flow === 'mechanical' && S.svcQDone ? Object.keys(svcDue()).concat(Object.keys(dueExtras())).join(', ') : '',
      leak: S.leak ? (LEAKS[S.leak] || {}).label || S.leak : '',
      bodyKit: S.kitPkg ? ((KIT_PKGS.filter(function (x) { return x[0] === S.kitPkg; })[0] || [0, S.kitPkg])[1] + ' \u2014 ' + ({ 'gloss-black': 'gloss black', colour: 'painted to match', unsure: 'finish not decided' }[S.kitFinish] || '')) : '',
      motKnown: (S.motKnown || []).length ? S.motKnown.map(function (id) { return (MOT_KNOWN.filter(function (x) { return x[0] === id; })[0] || [0, id])[1]; }).join(', ') : '',
      recoveryTrip: S.flow === 'recovery' ? ((S.rec.dest === 'else' && S.rec.destPc ? 'Drop-off: ' + S.rec.destPc.label : S.rec.dest === 'kith' ? 'Drop-off: KITH workshop' : '') + (S.rec.roll ? ' \u00b7 Wheels roll: ' + ({ yes: 'yes', no: 'no (skates)', unsure: 'not sure' })[S.rec.roll] : '')) : '',
      exhaustProblem: S.exProb ? (EX_PROBS.filter(function (x) { return x[0] === S.exProb; })[0] || [0, S.exProb])[1] : '',
      tyreJob: S.flow === 'tyres' ? (S.tyMode === 'repair' ? 'Puncture repair \u2014 ' + ({ middle: 'middle of tread', unsure: 'customer not sure where' })[S.tyHole] : 'New tyres') : '',
      tyreSizeUnsure: S.flow === 'tyres' && S.tyUnsure ? 'Customer doesn\u2019t know tyre size \u2014 check from reg' : '',
      tyrePosition: S.flow === 'tyres' ? ({ front: 'Front', rear: 'Back', 'one-each': 'One front, one back', unsure: 'Not sure' })[S.tyre.pos] || '' : '',
      tyreExtras: S.flow === 'tyres' ? (S.tyAdds || []).map(function (id) { return (TY_ADDS.filter(function (x) { return x[0] === id; })[0] || [0, id])[1]; }).join(', ') : '',
      selfDiagnosed: S.selfDiag === 'sure' ? 'Customer is sure of the fault' : S.selfDiag === 'diagnose' ? 'Wants a diagnostic first (£140 + VAT)' : '',
      wantsChecked: (S.dueAdds || []).map(function (k) { return DUE_EXTRAS[k] || k; }).join(', '),
      saidAlreadyDone: Object.keys(S.dueAns || {}).filter(function (k) { return S.dueAns[k] === 'yes'; }).map(function (k) { return DUE_EXTRAS[k] || k; }).join(', '),
      stage: 'intake',
      name: lead().name, phone: lead().phone, email: lead().email || '',
      reg: lead().reg || v.registrationNumber || '',
      vehicle: { make: v.make || '', model: S.model || '', year: v.yearOfManufacture || '', engine_cc: v.engineCapacity || '', fuel: v.fuelType || '', size: C.bands[S.band].label, motExpiry: v.motExpiryDate || '' },
      service: FLOWS[S.flow].label,
      jobs: S.lines.map(function (l) { return { name: l.name, low: l.low, high: l.high, source: l.source || l.kind, hours: l.hours || null, parts: l.parts || null }; }),
      /* The figure the customer was actually shown, not the raw total.
         These were t.low and t.high straight off the totals, while the screen runs them
         through spread() - which pads a single fixed figure upwards into a range. So on a
         job that priced to one number, the customer read a range and the email read one
         figure, and Logan rang them quoting a price they had never seen. Whatever is on
         their screen is what goes in the email, the subject line and the CRM.
         webWas is the same figure grossed back up by the campaign, so the email shows the
         discount the customer was given rather than leaving Logan to work it out. */
      webEstimate: t && t.count ? (function () {
        var sp = spread(t, S.lines);
        return { lo: sp.low, hi: sp.high };
      })() : null,
      webWas: (function () {
        var pr = promoOn();
        if (!pr || !pr.percent || !t || !t.count) return null;
        var sp = spread(t, S.lines), kk = (100 - pr.percent) / 100;
        return { lo: Math.round(sp.low / kk), hi: Math.round(sp.high / kk), percent: pr.percent, name: pr.name };
      })(),
      requestedSlot: S.day && S.time ? { calendar: FLOWS[S.flow].cal, date: S.day, time: S.time } : null,
      accident: S.flow === 'accident' ? { fault: S.acc.fault, drivable: S.acc.drivable, replacement: S.acc.replacement, reportedToInsurer: S.acc.reported } : null,
      collection: !!lead().collect,
      wantMot: !!S.wantMot,
      photos: (S.photos || []).slice(),
      /* The two compulsory answers, or nothing if the safety net sent this before they got to
         them. Kept as the raw keys as well as the words, so the desk board can sort on them
         without parsing English. */
      qual: (function () {
        var q = S.qual || {};
        if (!q.when && !q.care && !q.budget) return null;
        return { when: q.when || '', whenSaid: qualSaid(QUAL_WHEN, q.when),
                 budget: q.budget || '', budgetSaid: qualSaid(QUAL_BUDGET(), q.budget),
                 care: q.care || '', careSaid: qualSaid(QUAL_CARE, q.care) };
      })(),
      coupon: (S.day && S.time && !S.offerGone) ? { code: coupon().code, amount: coupon().amount, minSpend: coupon().min_spend } : null,
      priceBookVersion: C.version,
      /* The claim note says only what the customer was actually asked. It used to read
         "car drivable, no car needed" off two questions the funnel no longer puts to them,
         so every claim arrived at the desk stating two things nobody had said - and an adviser
         ringing back would have taken them as answered. Anything not asked is left out, and
         the adviser asks it on the call. */
      log: [{ at: new Date().toISOString(), by: 'Website', text: (S.flow === 'accident'
        ? ('ACCIDENT: ' + (S.acc.fault === 'theirs' ? 'non-fault' : S.acc.fault === 'mine' ? 'at fault' : 'liability unclear') +
           (S.acc.drivable ? ', car ' + (S.acc.drivable === 'no' ? 'NOT drivable' : 'drivable') : '') +
           (S.acc.replacement ? ', ' + (S.acc.replacement === 'yes' ? 'needs a car' : 'no car needed') : '') +
           (S.acc.reported ? ', insurer ' + (S.acc.reported === 'yes' ? 'told' : S.acc.reported === 'noclaim' ? 'not claiming' : 'not told') : '') +
           ' - call back.' +
           ((!S.acc.drivable || !S.acc.replacement || !S.acc.reported)
             ? ' Not asked online: ' + ['drivable', 'replacement car', 'insurer told']
                 .filter(function (_, n) { return !([S.acc.drivable, S.acc.replacement, S.acc.reported][n]); })
                 .join(', ') + ' - check on the call.'
             : ''))
        : (S.flow === 'recovery' && S.rec.when === 'now') ? 'URGENT: needs recovery now, call straight back'
        : S.day && S.time ? 'HOT: accepted the range and booked ' + S.day + ' ' + S.time + '. ' + qualLine()
        : 'Estimate sent, no slot picked. ' + qualLine()) }]
    };
  }
  /* The offer has a minimum spend. The estimate screen checked it; the done screen did not,
     and neither did the confirmation, so a £50 MOT was being promised £50 off - in writing, to
     the customer, on a job with a £150 minimum. That is either money given away or an argument
     at the counter, and the counter always loses it. */
  function couponOn() {
    return !!(S.day && S.time) && couponAvailable();
  }
  /* Whether the £50 online-booking discount is on the table at all -- which is a different
     question from whether it has been earned, and the one every bit of copy that mentions £50
     has to ask first.

     One discount per job. couponOn() asked it correctly and the two places that actually print
     the £50 did not: they went straight to couponEligible, so the estimate button carried "Book
     your slot and save £50" underneath a price that already had the campaign taken off it, and
     the booking step offered the box as well. Two discounts promised on one job, in writing, on
     the screen where the customer decides -- and then one of them not honoured at the counter.
     It only stayed hidden because the campaign had been on bodywork, which shows a range and so
     has no slot step; putting the starlights in at 15% on 6 Dec lit it up on a firm price. */
  function couponAvailable() {
    var p = promoOn();
    if (p && !p.stacks_with_coupon) return false;
    return !S.offerGone && !!S.totals &&
      E.couponEligible(C, S.totals, S.totals.unpriced > 0);
  }

  /* The booking confirmation, written once and used for the WhatsApp message, the calendar
     file and nothing else. Whatever the customer is told on screen, this is what they keep. */
  function confirmationText() {
    if (!(S.day && S.time)) return '';
    var when = new Date(S.day).toLocaleDateString('en-GB',
      { weekday: 'long', day: 'numeric', month: 'long' });
    var t = S.totals;
    return 'Your booking with KITH Cars is confirmed.\n\n'
      + when + ' at ' + S.time + '\n'
      + (FLOWS[S.flow].cal === 'bodywork' ? 'Drop off at: ' : 'Bring it to: ')
      + 'Unit 1, Soho Mills, London Road, Hackbridge SM6 7HN\n'
      + 'Vehicle: ' + vehicleName()
      + (S.vehicle && S.vehicle.registrationNumber ? ' (' + S.vehicle.registrationNumber + ')' : '')
      + '\nWork: ' + S.lines.map(function (l) { return l.name; }).join(', ')
      + (t && t.count ? '\nEstimate: ' + rangeOf(t, S.lines) : '')
      + (couponOn() ? '\nDiscount: ' + money(coupon().amount)
          + ' off your final bill, code ' + coupon().code : '')
      + '\n\nWe will call to confirm and send the written price before any work starts. '
      + 'Reply here if you need to change the time.\n'
      + 'KITH Cars ' + PHONE;
  }

  /* A calendar file so the booking survives the tab being closed. Built in the browser from
     state we already hold - no server, nothing to configure, works offline. */
  function icsHref() {
    if (!(S.day && S.time)) return '';
    var p = S.time.split(':');
    var start = S.day.replace(/-/g, '') + 'T' + p[0] + p[1] + '00';
    var endH = String(Math.min(23, Number(p[0]) + 1)).padStart(2, '0');
    var end = S.day.replace(/-/g, '') + 'T' + endH + p[1] + '00';
    var fold = function (t) { return String(t).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KITH Cars//Booking//EN',
      'BEGIN:VEVENT', 'UID:' + (S.lead.id || 'kith-' + Date.now()) + '@kithcars.com',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
      'DTSTART;TZID=Europe/London:' + start, 'DTEND;TZID=Europe/London:' + end,
      'SUMMARY:' + fold('KITH Cars - ' + FLOWS[S.flow].label),
      'LOCATION:' + fold('Unit 1, Soho Mills, London Road, Hackbridge, SM6 7HN'),
      'DESCRIPTION:' + fold(confirmationText()),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  }

  /* Did the lead actually reach anybody?

     This replaces "if (!res.emailed && res.crm !== 'sent')", which could never fire. res.emailed
     was the STRING 'disabled' while the email send was switched off, and a non-empty string is
     truthy, so !res.emailed was permanently false and the whole check was dead. res.inbox - at
     that point the only channel still live - was not looked at. Email is back as of 21 Nov, so
     there are two live routes again, but the check stays written this way on purpose: it asks
     whether anything actually succeeded, rather than whether a particular channel is switched on.

     The result: every booking walked through to "You're booked in" whether or not a single thing
     had been delivered, and nobody found out. The customer thinks they have a slot, the workshop
     never hears, and the first anyone knows is a car arriving that nobody expected, or more
     likely a customer who never arrives at all.

     Only 'sent' counts. 'disabled', 'not connected' and 'failed 500' are all failures to
     deliver, whatever they say about why. */
  /* The job in one short line, for the objection page's heading. Trimmed because it travels
     in a URL and the page only needs enough to prove it knows what they asked for. */
  function jobSummary() {
    var names = (S.lines || []).map(function (l) { return l.name; }).filter(Boolean);
    if (!names.length) return '';
    var s = names.slice(0, 2).join(' + ');
    if (names.length > 2) s += ' +' + (names.length - 2) + ' more';
    return s.slice(0, 90);
  }

  /* Which steps this flow actually shows, in order. The progress bar worked this out inline;
     the back button needs the same answer, and two copies of it would drift apart. */
  /* Which funnels still offer a slot.
     ---------------------------------------------------------------------------------------
     Logan, 6 Dec: "remove the book a slot - that can be done on the WhatsApp", and his reason
     from earlier the same evening: "the booking slot doesn't really work with the range price,
     people don't want to book in when they've only got given a range."

     He is right, and it is the whole argument for the change: a slot is a commitment to a
     firm figure, and a span is not a firm figure. So the rule is the price, not the service:
     a funnel that ends in ONE number keeps the calendar, and a funnel that ends in a span
     sends the enquiry through and tells them a person is coming back to them. Today that
     means Starlight books and everything else does not - and if a bodywork job is ever priced
     to a single figure, it will offer a slot without anybody editing this. */
  function slotStep() {
    if (callbackFlow()) return false;
    if (S.flow === 'starlight') return true;
    var t = S.totals;
    return !!(t && t.count && !t.unpriced && t.low === t.high);
  }

  function shownSteps() {
    var urgent = callbackFlow();
    /* The service chooser is dropped once the service is known, however it became known - a page
       that declares its own flow, or a customer who tapped "Bodywork & paint" in the hero. The
       funnel already skips that screen in both cases, so leaving it on the bar shows a step going
       by that was never put to them. It comes back the moment somebody uses Back to reach it. */
    var pageFlow = root && root.dataset ? root.dataset.flow : '';
    var hideFlow = (pageFlow && FLOWS[pageFlow]) || !!FLOWS[S.flow];
    /* The accident flow is two screens: what happened, then how to reach you. It has no price
       to show and no slot to pick, and it does not open on the registration either, so neither
       the car step nor the service chooser belongs in its progress bar. A bar promising six
       steps above a funnel that has two is its own small lie. */
    var claim = S.flow === 'accident';
    /* A step the customer is standing on is never filtered out, whatever the flow would
       normally skip - otherwise the bar has no current step to light and Back has no index
       to count from. */
    return STEPS.filter(function (s) {
      if (s === 'done') return false;
      if (s === S.step) return true;
      return !(urgent && s === 'calendar') && !(urgent && s === 'estimate')
        && !(s === 'calendar' && !slotStep())
        && !(claim && (s === 'car' || s === 'flow'))
        && !(hideFlow && s === 'flow');
    });
  }

  /* The step before this one, whatever this flow leaves out. 'options' is a second page of the
     build step rather than a step of its own, so back from there is build. */
  function prevStep() {
    if (S.step === 'options') return 'build';
    if (S.step === 'qualify') return 'details';
    if (S.step === 'photos') return 'build';
    var list = shownSteps(), i = list.indexOf(S.step);
    if (i > 0) return list[i - 1];
    /* First step of this flow. On a claim that is the incident screen, and the only sensible
       way back is the service chooser - the reg step is not part of this flow, so sending them
       there would be inventing a step to go back to. */
    return S.flow === 'accident' ? 'flow' : 'car';
  }

  function leadDelivered(res) {
    if (!res) return false;
    return res.emailed === 'sent' || res.crm === 'sent' || res.inbox === 'sent';
  }

  /* Every other network call in this file is on a clock - the reg lookup at 9s, the postcode
     lookup at 7s, the Brain at its own - but the three routes a LEAD goes out on had none. If
     web3forms or Supabase accepts the connection and then stalls, Promise.all below never
     settles: the button sits on "Saving..." for as long as the customer is willing to watch
     it, and they are told nothing at all. That is the worst way for this form to fail. They
     have typed everything, the tab is still open, and the page has simply stopped - no error,
     no phone number, no reason to try again.

     So each route gets 12 seconds and is then aborted, reporting 'timeout'. Promise.all
     always settles, leadDelivered() sees no 'sent', and the customer gets the call/WhatsApp
     fallback instead of a dead button. A route that is merely slow still counts if it comes
     back inside the window. */
  function capped(make, ms) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var settled = false, timer;
    return new Promise(function (resolve) {
      timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        resolve('timeout');
      }, ms || 12000);
      make(ctrl).then(function (v) {
        if (settled) return;
        settled = true; clearTimeout(timer); resolve(v);
      }, function () {
        if (settled) return;
        settled = true; clearTimeout(timer); resolve('failed');
      });
    });
  }

  /* Split out of sendLead() so the half lead can go by sendBeacon as the tab closes and still
     be the SAME email - same subject, same fields, same reference - rather than a stripped-down
     "recovered lead" that reads like a different customer. Building the form and sending it are
     two jobs; only the sending differs between the two routes. */
  function buildLeadForm() {
    var d = leadPayload(), id = S.lead.id || (S.lead.id = 'web-' + Date.now().toString(36));
    /* Email restored 21 Nov 2026. It was dropped on the 11th on the basis that the triage AI's
       WhatsApp ping plus the CRM board entry had replaced it. In practice neither half was
       carrying it: the CRM push is still unconfigured (empty keys below, so that fetch never
       runs), which left the inbox POST as the single route out of this funnel, and Logan has
       had nothing by email in the ten days since. One route with no fallback is how leads go
       missing quietly, so the email goes back as a second, independent path.

       NOTE: this resolves to the STRING 'sent', not true. leadDelivered() compares against
       'sent', so returning a boolean here would make every successful email read as a failure
       and show the customer "that didn't send" after their details had gone through. */
    var fd = new FormData();
    fd.append('access_key', WEB3FORMS_KEY);
    /* Flagged in the subject so it reads as more work on a job already open, not a new
       customer: otherwise the same person gets rung twice about two "separate" enquiries. */
    /* The qualification is in the subject because that is the only part Logan reads on a phone
       standing in the workshop. "THIS WEEK" in the subject line is the whole point of asking.
       A send the net forced carries no answers; a send after they answered, on a lead the net
       already pushed, is flagged as the follow-up to it rather than as a second customer. */
    var atag = S.accepted ? 'ACCEPTED THE RANGE — ' : '';
    var qscore = qualScore();
    /* Two emails per customer, and they must not look alike. The first goes at the questions,
       so the number is on the desk even if they walk away at the price. The second goes when
       they press "I like this range" - and somebody who has just said yes to a figure is a HOT
       lead whatever the three answers scored, so the grade is overridden rather than reported.
       Logan, 14 Dec 2026: "two things - one when we get their details, and two, make it hot
       when they press book in." */
    var gtag = S.accepted ? '[HOT] ' : qscore ? '[' + qscore.grade + '] ' : '';
    var qs = d.qual, qtag = qs && qs.when
      ? ' · ' + (qs.when === 'week' ? 'THIS WEEK' : qs.when === 'month' ? 'this month' : 'within 6 months') +
        (qs.budgetSaid ? ', ' + qs.budgetSaid : '') + (qs.care ? ', ' + qs.care : '')
      /* Only the funnels that ask can fail to answer. A claim or a recovery was never put the
         question, and tagging those NOT QUALIFIED would have Logan chasing an answer nobody
         was asked for. */
      : (qualifyNeeded() ? ' · NOT QUALIFIED' : '');
    fd.append('subject', gtag + (S.addTo ? 'ADDITION to ' + S.addTo + ' — ' : '') + atag +
      (PHOTO_FLAG ? d.photos.length + ' PHOTO' + (d.photos.length === 1 ? '' : 'S') + ' for ' + id + ' — '
        : S.accepted ? 'YES from ' + id + ' — '
        : S.netSent && S.qualSent ? 'ANSWERS for ' + id + ' — ' : '') +
      /* "BOOKED" was printed for anything marked hot, and a claim is marked hot the moment it
         arrives - so every accident lead reached the desk headed BOOKED with no slot behind it.
         An adviser opening that expects a car coming in on a date. It now says what it is. */
      (d.priority === 'urgent' ? 'URGENT RECOVERY'
        : (S.day && S.time) ? 'BOOKED'
        /* They have seen the range and said yes to it. That is the one email on the desk that
           is worth dropping everything for, so it says what it is rather than "Estimate". */
        : S.accepted ? 'ACCEPTED THE RANGE — call back'
        : S.flow === 'accident' ? 'CLAIM — call back'
        : d.priority === 'hot' ? 'HOT' : 'Estimate') + ': ' + d.service + ' · ' + vehicleName() + (d.webEstimate ? ' · ' + range(d.webEstimate.lo, d.webEstimate.hi) : '') + qtag);
    fd.append('from_name', 'KITH website instant quote');
    fd.append('Name', d.name); fd.append('Phone', d.phone);
    if (d.email) { fd.append('email', d.email); fd.append('Email', d.email); }
    fd.append('Registration', (d.reg || '-') + (S.regUnverified ? ' — NOT VERIFIED (DVLA lookup was unavailable; customer typed the car in)' : ''));
    fd.append('Vehicle', [d.vehicle.year, d.vehicle.make, d.vehicle.model].filter(Boolean).join(' ') + ' · ' + d.vehicle.size);
    fd.append('Service', d.service);
    /* The jobs without their own figures, because the customer no longer sees per-job prices
       either - only what the job covers and one range underneath. Listing them here meant
       Logan was reading numbers the customer never saw, and ringing them quoting a line price
       that was not on their screen. The quote now reads the way the customer's screen reads. */
    fd.append('Quote', d.jobs.map(function (j) {
      return '• ' + j.name + (typeof j.low === 'number' ? '' : ' (to confirm)');
    }).join('\n') +
      (d.webWas ? '\n\nFull price: ' + range(d.webWas.lo, d.webWas.hi) +
        '\n' + d.webWas.percent + '% off (' + d.webWas.name + ')' : '') +
      (d.webEstimate ? '\nCustomer saw: ' + range(d.webEstimate.lo, d.webEstimate.hi) : ''));
    fd.append('Slot', d.requestedSlot ? d.requestedSlot.date + ' ' + d.requestedSlot.time + ' (' + d.requestedSlot.calendar + ')' : 'not picked');
    fd.append('Collection', d.collection ? 'Yes, please collect' : 'No');
    fd.append('They told us', qualLine() +
      (qscore ? '\nLead quality: ' + qscore.grade + ' (' + qscore.score + ' of ' + qscore.outOf +
        ', scored from what they were asked — a sorting aid, not a verdict)' : '') +
      /* Said in the body as well as the subject, because the subject gets truncated on a phone
         and this is the line that decides who gets rung first. */
      (S.accepted ? '\n\nTHEY ACCEPTED THE RANGE and asked for the final price. This is the '
        + 'second email about this enquiry — the first one carried their details.' : ''));
    fd.append('Lead ref', id);
    /* Links rather than attachments: web3forms does not take files on this plan, and a lead
       email that bounces for size is worse than one that needs a click. */
    /* A failed upload is OUR failure, and the customer was deliberately waved through it rather
       than being pushed out to WhatsApp. That only works if somebody actually asks them for the
       photograph on the call, so it says so here in capitals rather than reading as "none". */
    fd.append('Photos', d.photos.length ? d.photos.join('\n')
      : S.photoFailed ? 'UPLOAD FAILED — they HAD photos and our upload refused them. ASK FOR THEM ON THE CALL.'
      : S.photosLater ? 'NONE YET — they said they are not at the car and will send them later'
      : 'none attached');
    if (d.vehicle.motExpiry) {
      var md = motDays(S.vehicle);
      fd.append('MOT', d.vehicle.motExpiry + (md === null ? '' :
        md < 0 ? ' — EXPIRED ' + Math.abs(md) + ' days ago' : ' — ' + motHowLong(md)) +
        (d.wantMot ? ' · CUSTOMER WANTS THE MOT DOING THIS VISIT' : ''));
    }
    // The campaign discount did not exist when this block was written. Without it the email
    // shows the discounted figure with no sign that 30% has already come off, and whoever
    // writes the firm quote has no way of knowing the customer was promised that.
    var ep = promoOn();
    fd.append('Promotion', ep ? ep.name + ' · ' + ep.percent + '% already deducted from the figures above' : 'none');
    fd.append('Discount', d.coupon ? d.coupon.code + ' · £' + d.coupon.amount : 'none');
    fd.append('Price book', d.priceBookVersion);
    return { fd: fd, d: d, id: id };
  }

  function inboxSend(d) {
    // ── Parallel POST to KITH's unified inbox (triage AI picks it up and
    // fires the rapid-fire SRT-informed range on WhatsApp within seconds).
    // The page-side range above is still shown instantly from the client
    // catalogue; the Brain's range lands on the customer's WhatsApp.
    var jobsBrief = d.jobs.map(function (j) { return '• ' + j.name + (typeof j.low === 'number' ? ': ' + range(j.low, j.high) : ''); }).join('\n');
    var combinedText = d.service + '\n' + jobsBrief +
      (d.webEstimate ? '\nWebsite estimate: ' + range(d.webEstimate.lo, d.webEstimate.hi) : '') +
      (d.requestedSlot ? '\nWants: ' + d.requestedSlot.date + ' ' + d.requestedSlot.time + ' (' + d.requestedSlot.calendar + ')' : '') +
      (d.qual ? '\n' + qualLine() : '') +
      (d.photos.length ? '\nPhotos attached on the website:\n' + d.photos.join('\n') : '');
    /* What the two answers mean for the first message out. The triage step is told what the
       customer said and what to do about it, not left to infer a tone from a price range. A
       "six months, price" lead getting the same push as a "this week, quality" one is how the
       one worth ringing gets a template. */
    /* Photographs change what the first message should say. Without them the honest opener is
       a range; with them the estimator can give a figure, and telling the customer "we have
       your photos" is the difference between a quote and a form letter. */
    var photoHint = (!d.photos.length && S.photosLater)
      ? ' They were asked for photographs and said they are not at the car - ask for them in the first message, because the range cannot tighten without them.'
      : d.photos.length
      ? ' They attached ' + d.photos.length + ' photo' + (d.photos.length === 1 ? '' : 's') +
        ' on the website (links in the message above) - say so, and price from those rather than asking for more.'
      : '';
    var qualHint = !d.qual ? ''
      : ' They were asked two questions and answered: ' + qualLine() + '.' +
        (d.qual.when === 'week' ? ' Treat as urgent - offer the earliest drop-off we have.' : '') +
        (d.qual.when === 'later' ? ' Not booking yet: send the range and the written estimate, do not push for a date.' : '') +
        (d.qual.care === 'price' ? ' Price is what they care about: lead with the figure and what it includes.' : '') +
        (d.qual.budgetSaid ? ' Their stated budget is ' + d.qual.budgetSaid + ' - if the estimate is above it, say so plainly and explain what drives it rather than quietly sending the figure.' : '') +
        (d.qual.care === 'quality' ? ' Quality is what they care about: lead with how the panel is straightened and baked, and the 12-month workmanship warranty, not the figure.' : '');
    return capped(function (ctrl) {
    return fetch('https://mxyrxyhvjndgjqupgstu.supabase.co/functions/v1/inbox-ingest', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14eXJ4eWh2am5kZ2pxdXBnc3R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTMyNjgsImV4cCI6MjA5Nzc4OTI2OH0.z7F_sUqx56bIcBLxjWFJSP3rT1jhNPAL9_1SWZ7cUog',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14eXJ4eWh2am5kZ2pxdXBnc3R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTMyNjgsImV4cCI6MjA5Nzc4OTI2OH0.z7F_sUqx56bIcBLxjWFJSP3rT1jhNPAL9_1SWZ7cUog',
        'x-caller': 'kithcars_website_form'
      },
      body: JSON.stringify({
        channel: 'website',
        sender_name: d.name,
        sender_phone: d.phone,
        sender_email: d.email || '',
        reg: d.reg || '',
        year: d.vehicle.year || null,
        make: d.vehicle.make || '',
        model: d.vehicle.model || '',
        message_text: combinedText + (d.requestedSlot ? '\n\n' + confirmationText() : ''),
        /* When a slot has actually been taken the customer needs a CONFIRMATION, not a quote.
           They have seen the date, the time and the address on screen and then closed the tab,
           and until this they were left with no record of any of it. The exact wording to send
           is written out here rather than described, so the triage step has nothing to compose
           and nothing to get wrong. */
        /* 26 Dec 2026 (Logan, FLOWS.md): "Happy with this price?" — "I like this range" = yes, "I don't like this"
           (sent to the video) = no. Carried onto the CRM job so the Service CRMs show who wasn't happy. */
        context: { happy: S.accepted ? 'yes' : (S.objected ? 'no' : ''), happyReason: S.objected ? 'Didn\u2019t like the price \u2014 sent to the video' : '',
          formDoneAt: formFinished() ? new Date().toISOString() : '', flow: S.flow || '' },
        job_id: S.crmId || '',
        intent: d.requestedSlot ? 'booking_confirmation' : 'estimate_follow_up',
        confirmation_text: d.requestedSlot ? confirmationText() : '',
        context_hints: d.requestedSlot
          ? 'BOOKING TAKEN. Send the confirmation_text to the customer on WhatsApp now, as a '
            + 'confirmation of the slot they just booked. Do not open with a price range - they '
            + 'have already accepted the estimate of '
            + (d.webEstimate ? range(d.webEstimate.lo, d.webEstimate.hi) : '(none)')
            + ' and the written price follows separately.'
          : 'Customer has already seen a website estimate of '
            + (d.webEstimate ? range(d.webEstimate.lo, d.webEstimate.hi) : '(not yet calculated)')
            + '. Rapid-fire a brain-based range on WhatsApp to confirm.' + qualHint + photoHint
      }),
      keepalive: true, signal: ctrl && ctrl.signal
    }).then(function (r) { return r.ok ? 'sent' : 'failed ' + r.status; });
    });

  }

  function sendLead() {
    var built = buildLeadForm(), fd = built.fd, d = built.d, id = built.id;
    var email = capped(function (ctrl) {
      return fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd, signal: ctrl && ctrl.signal })
        .then(function (r) { return r.json(); })
        .then(function (j) { return (j && j.success) ? 'sent' : 'failed'; });
    });
    var crm = capped(function () { return crmPush(); });
    var inbox = crm.then(function () { return inboxSend(d); });   // after the job, so the inbox links to it
    return Promise.all([email, crm, inbox]).then(function (r) { return { emailed: r[0], crm: r[1], inbox: r[2] }; });
  }

  /* ---------- render + events ---------- */
  /* Every render holds the page where it was.
     ---------------------------------------------------------------------------------------
     Logan, 6 Dec: "after the panel bit the page jumped down and I had to scroll up." Nothing
     in this file was scrolling - no scrollTo fired at all. The browser moves the page itself
     when a tall step is replaced by a short one, and it was lurching 912px down, landing the
     customer below the form they had just asked for.

     It is guarded here rather than in go() because go() is not where it happened: the step
     changes, and then the pricing call comes back a moment later and renders AGAIN, and it was
     that second render - the one nobody pressed a button for - that moved the page. Every
     render is covered now, whatever called it.

     Asserted on the next frame and again a beat after, because the move lands after the first
     frame is painted. Only while the funnel is on screen: somebody arriving from the film on
     #book still gets brought to it by go(). */
  var HOLD_Y = null, HOLD_AT = 0, HOLD_OFF = false;
  /* The customer always wins. The hold exists to undo a jump nobody asked for, so the moment
     somebody actually reaches for the page - a finger, a wheel, a key - it lets go of the
     position it was defending rather than dragging them back to it. Without this, widening the
     window to cover the pricing call would have meant a second and a half where scrolling the
     page fought back. */
  ['touchstart', 'wheel', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { HOLD_Y = null; }, { passive: true });
  });
  function holdScroll() {
    if (HOLD_OFF) return;
    var r = root.getBoundingClientRect();
    if (!(r.bottom > 0 && r.top < window.innerHeight)) return;
    var now = Date.now();
    /* One reading per burst, not one per render. The step change renders, the pricing call
       comes back fifty milliseconds later and renders again - and the browser's jump lands
       between the two. A per-render reading meant the second render dutifully captured and
       held the position the jump had just moved us to, and the correct one was overwritten.
       Inside 600ms the first reading stands; after that the customer has settled and the next
       render takes a fresh one. */
    if (HOLD_Y === null || now - HOLD_AT > 1500) HOLD_Y = window.pageYOffset;
    HOLD_AT = now;
    var target = HOLD_Y;
    var put = function () {
      if (HOLD_OFF || HOLD_Y !== target) return;
      if (Math.abs(window.pageYOffset - target) > 1) window.scrollTo({ top: target, behavior: 'auto' });
    };
    requestAnimationFrame(function () { put(); requestAnimationFrame(put); });
    setTimeout(put, 80); setTimeout(put, 220);
  }

  /* 30 Dec 2026 (Logan: "the link must be tracked so I know the customer has opened it… each section of the funnel,
     I must know where they drop off… so I can call them up after"). One row per step reached, per visit:
     __lf_<ref>_<step>__ in the CRM's jobs table. ref = the lead / job id Sarah put on the link (so the CRM knows who it is),
     or a random id for someone who found the page on their own (counted for drop-off, nobody to call). Nothing personal. */
  var _lfRef = null, _lfSeen = {};
  function stepTrack() {
    var st = S.step + (S.dueStep ? '-extras' : '') + (S.bookStep ? '-bookoffer' : '') + (S.sent && S.step === 'more' ? '-sent' : '');
    if (_lfSeen[st]) return; _lfSeen[st] = 1;
    if (_lfRef === null) {
      var qp = new URLSearchParams(location.search), r = (qp.get('ref') || qp.get('k') || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 60);
      if (!r) { try { r = sessionStorage.getItem('kith-lf') || ''; } catch (x) {} if (!r) { r = 'o' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('kith-lf', r); } catch (x) {} } }
      _lfRef = r;
    }
    var K = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14eXJ4eWh2am5kZ2pxdXBnc3R1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIyMTMyNjgsImV4cCI6MjA5Nzc4OTI2OH0.z7F_sUqx56bIcBLxjWFJSP3rT1jhNPAL9_1SWZ7cUog';
    var now = Date.now();
    fetch('https://mxyrxyhvjndgjqupgstu.supabase.co/rest/v1/jobs', { method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: K, Authorization: 'Bearer ' + K, Prefer: 'return=minimal' },
      body: JSON.stringify({ id: '__lf_' + _lfRef + '_' + st + '__', updated_at: new Date(now).toISOString(),
        data: { ref: _lfRef, own: _lfRef.charAt(0) === 'o' && _lfRef.length === 9, page: location.pathname.replace(/^\/|\.html$/g, ''), flow: S.flow || '', step: st, at: now } }) }).catch(function () {});
  }
  /* 1 Jan 2027 (Logan: "maybe have a help button on the form — if they struggle they can come back to here"): every step
     but the last has a WhatsApp help link. It opens a chat with KITH already saying which page and step they're stuck on,
     their reg and their reference, so Sarah (or the team) picks it up where they left off. The tap is logged as a step
     ("help-<step>") so the CRM links page shows who asked for help. */
  function helpBar() {
    if (S.step === 'done' || (S.sent && S.step === 'more')) return '';
    return '<p class="kq-help" style="text-align:center;margin:14px 0 4px;font-size:14px">' +
      '<a href="#" data-act="help" style="color:#1a7f37;font-weight:700;text-decoration:underline">Stuck? Tap here and we\'ll help you on WhatsApp</a></p>';
  }
  function helpLink() {
    var page = location.pathname.replace(/^\/|\.html$/g, '') || 'home', reg = S.vehicle && S.vehicle.registrationNumber;
    var ref = _lfRef || ((new URLSearchParams(location.search)).get('ref') || '');
    var msg = 'Hi KITH, I\'m stuck on the price page (' + page + ', step: ' + S.step + ')' + (reg ? ' for ' + reg : '') + '. Can you help?' + (ref ? '\nRef: ' + ref : '');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }
  function render() {
    holdScroll();
    var body = S.step === 'flow' ? viewFlow() : S.step === 'car' ? viewCar() : S.step === 'build' ? viewBuild() :
      S.step === 'options' ? viewOptions() :
      S.step === 'photos' ? viewPhotos() :
      S.step === 'qualify' ? viewQualify() :
      S.step === 'more' ? viewMore() :
      S.step === 'estimate' ? viewEstimate() : S.step === 'details' ? viewDetails() : S.step === 'calendar' ? viewCalendar() : viewDone();
    /* Which step we are on, readable from CSS. The scuff landing page sits the funnel in a
       two-column hero beside the before-and-after photos, which is right for a reg box and
       far too narrow for a panel picker or a date strip - so it needs to know when to give
       the funnel the whole width. */
    root.setAttribute('data-step', S.step);
    try { stepTrack(); } catch (x) {}
    root.innerHTML = (C.draft ? '<p class="kq-draft">Draft prices: still being checked by KITH.</p>' : '') +
      (S.step === 'flow' ? '' : progress()) + '<div class="kq-body">' + body + '</div>' + helpBar();
    if (S.step === 'car') bindCar();
    if (S.step === 'build') bindBuild();
    if (S.step === 'details') bindDetails();
    if (S.step === 'build' && S.flow === 'starlight') bindStars();
    bindPhotos();
    syncPills();
    /* The countdown runs when the countdown is on the screen, and not otherwise.
       -------------------------------------------------------------------------------------
       This used to name three steps and then require S.expires to already be set - and the
       only thing that set it was one branch of the to-estimate handler. Two changes since
       walked round that branch: the photo screen now sits between the panels and the details,
       and Starlight reaches the details through to-details. Both left S.expires at zero, so
       the guard refused to start the clock, so fmtLeft printed 00:00 under "book a slot in
       the next" - an offer counting down from nothing.

       Asking whether the element is there removes the bookkeeping entirely: startTimer sets
       the expiry itself on first run, and a screen without an offer on it does not start a
       clock it has nothing to show. */
    if ($('#kq-timer') && !S.offerGone) startTimer(); else clearInterval(TICK);
  }
  /* Phone numbers.
     The only check used to be "ten digits or more", which 00000000000 passes. A lead came in
     on 27 Nov with exactly that, and a lead with no number is worse than no lead: it is counted
     as a conversion, it is paid for if it came from an ad, it sits in the CRM looking like work,
     and nobody can ever ring it.

     The aim is to stop junk without ever turning away somebody real, so anything that could be
     a genuine way of writing a number is accepted - spaces, brackets, dashes, +44, 0044 - and
     only the shapes no customer could have are refused. */
  function cleanPhone(raw) {
    var p = String(raw || '').replace(/[^\d+]/g, '');
    if (p.indexOf('+') > 0) p = p.replace(/\+/g, '');       // a + anywhere but the front is a slip
    if (p.indexOf('+44') === 0) return '0' + p.slice(3);
    if (p.indexOf('0044') === 0) return '0' + p.slice(4);
    if (/^44[1237]/.test(p)) return '0' + p.slice(2);
    return p;
  }

  var RUN_UP = '01234567890123456789', RUN_DOWN = '09876543210987654321';

  /* Returns a sentence to show the customer, or '' when the number is fine. The sentences say
     what is wrong with THIS number rather than "invalid phone number", because a person who
     mistyped their own number needs to be told which part to look at. */
  function phoneProblem(raw) {
    var p = cleanPhone(raw), d = p.replace(/\D/g, '');
    if (!d) return 'We need a number to ring you back on.';
    if (d.length < 10) return 'That number is too short &mdash; a UK number has 11 digits.';
    if (d.length > 15) return 'That number is too long. Check it and try again.';
    if (/^(\d)\1+$/.test(d)) return 'That is the same digit eleven times. We need a number that rings.';
    /* 07777777777 and 01111111111 walked straight past the test above, because the leading 0
       makes them not-all-one-digit. Checked again without it. (8 Dec 2026) */
    if (/^0(\d)\1{8,}$/.test(d)) return 'That is the same digit over and over. We need a number that rings.';
    if (RUN_UP.indexOf(d) >= 0 || RUN_DOWN.indexOf(d) >= 0) return 'We need a real number &mdash; that one counts up.';
    /* And a run that starts after the prefix - 07123456789 - which is the shape people type
       when they want something that looks like a mobile. Only a remainder that is ENTIRELY a
       run is refused, so a real number that happens to contain 3456 is untouched. */
    var tail = d.replace(/^0[0-9]/, '');
    if (tail.length >= 7 && (RUN_UP.indexOf(tail) >= 0 || RUN_DOWN.indexOf(tail) >= 0)) {
      return 'We need a real number &mdash; those digits just count up.';
    }
    /* Ofcom keeps these aside for television and training so that no real person is ever rung by
       mistake. Which also means nothing here ever connects. */
    if (/^07700900/.test(d) || /^1632960/.test(d.slice(1)) || /^2079460/.test(d.slice(1))) {
      return 'That is a reserved number that does not connect. Please use your own.';
    }
    if (p.charAt(0) === '+') return d.length >= 8 ? '' : 'That international number looks too short.';
    if (d.charAt(0) !== '0') return 'A UK number starts with 0, or use +44.';
    if (d.charAt(1) === '7') {
      if (d.length !== 11) return 'A UK mobile is 11 digits, like 07923 688259.';
      /* 070 is personal numbering, not a mobile, and it forwards at a premium - it is the range
         people give when they do not want to be rung on their own phone. 076 is paging, bar
         07624 on the Isle of Man. Neither is a mobile we can call back on. */
      if (/^070/.test(d)) return 'That is a personal-numbering line, not a mobile. We need a number we can ring you back on.';
      if (/^076/.test(d) && !/^07624/.test(d)) return 'That is a paging number, not a mobile. We need a number we can ring you back on.';
      return '';
    }
    if ('123'.indexOf(d.charAt(1)) >= 0) {
      return (d.length === 10 || d.length === 11) ? '' : 'That landline number is not the right length.';
    }
    return 'That does not look like a UK number. Mobiles start 07, landlines 01, 02 or 03.';
  }

  window.KithPhone = { clean: cleanPhone, problem: phoneProblem };
  /* So the sticky call bar can tag its WhatsApp button with the same reference. That
     button is a bare wa.me link with no message at all, which makes it the easiest way
     for a customer who has already submitted to arrive looking like somebody new. */
  window.KithQuoteRef = leadRef;

  /* The funnel is not the only way a number reaches us. Any other form on the page with a
     telephone box gets the same check, so a new form added later is covered without anyone
     remembering to wire it up - and so the one rule lives in one place rather than being
     copied into each page and drifting. */
  function guardOtherForms() {
    var tels = document.querySelectorAll('input[type="tel"]');
    for (var i = 0; i < tels.length; i++) {
      var input = tels[i], form = input.form;
      if (!form || form.closest('#kq') || form.hasAttribute('data-kith-enquiry') ||
          form.getAttribute('data-phone-guard')) continue;
      form.setAttribute('data-phone-guard', '1');
      form.addEventListener('submit', function (ev) {
        var fields = this.querySelectorAll('input[type="tel"]');
        for (var k = 0; k < fields.length; k++) {
          var fl = fields[k];
          // an optional box left empty is not a bad number, it is no number
          if (!fl.value.trim() && !fl.required) continue;
          var why = phoneProblem(fl.value);
          if (why) {
            ev.preventDefault();
            fl.setCustomValidity(why.replace(/&mdash;/g, '—'));
            fl.reportValidity();
            fl.focus();
            return;
          }
          fl.setCustomValidity('');
          fl.value = cleanPhone(fl.value);
        }
      });
      input.addEventListener('input', function () { this.setCustomValidity(''); });
    }
  }

  /* The standalone enquiry forms.
     These were built for Netlify, which caught a POST to its own handler and emailed it on.
     The site moved to Cloudflare Pages, where nothing catches it: functions/ holds estimate.js
     and vehicle.js and nothing else, so every submission since the migration has gone to a
     page that is not a form handler and the lead has been lost without anybody seeing an error.

     They now go out by the same route as the funnel's own leads - the one that is known to
     arrive - and the customer is told what happened on the page instead of being sent to a
     thank-you page that was lying to them. */
  function enquiryForms() {
    var forms = document.querySelectorAll('form[data-kith-enquiry]');
    for (var i = 0; i < forms.length; i++) {
      forms[i].addEventListener('submit', function (ev) {
        ev.preventDefault();
        var form = this;
        // the honeypot: a real person cannot fill a field that is not rendered
        var pot = form.querySelector('[name="bot-field"]');
        if (pot && pot.value) { say(form, 'Thanks &mdash; we&rsquo;ll be in touch.', false); return; }

        var tel = form.querySelector('input[type="tel"]');
        if (tel) {
          var why = phoneProblem(tel.value);
          if (why) { say(form, why, true); tel.focus(); return; }
        }
        var btn = form.querySelector('button[type="submit"]');
        var label = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }

        var get = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
        var fd = new FormData();
        fd.append('access_key', WEB3FORMS_KEY);
        fd.append('from_name', 'KITH website enquiry form');
        fd.append('subject', 'Enquiry: ' + (get('service_required') || 'General') + ' · ' +
                  (get('registration').toUpperCase() || 'no reg'));
        fd.append('Name', get('name'));
        fd.append('Phone', cleanPhone(get('phone')));
        if (get('whatsapp')) fd.append('WhatsApp', cleanPhone(get('whatsapp')));
        fd.append('Registration', get('registration').toUpperCase() || '-');
        fd.append('Service', get('service_required') || get('service') || 'General enquiry');
        fd.append('Notes', get('notes') || '-');
        fd.append('Page', location.pathname);

        capped(function (ctrl) {
          return fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd, signal: ctrl && ctrl.signal })
            .then(function (r) { return r.json(); })
            .then(function (j) { return (j && j.success) ? 'sent' : 'failed'; });
        }).then(function (res) {
          if (btn) { btn.disabled = false; btn.textContent = label; }
          if (res === 'sent') {
            try { track('generate_lead', { flow: 'enquiry-form' }); } catch (e) {}
            form.reset();
            say(form, 'Got it &mdash; we&rsquo;ll come back to you shortly. If it is urgent, ring ' +
                      '<a href="tel:' + PHONE_TEL + '">' + PHONE + '</a>.', false);
          } else {
            /* Never a dead end. If the send fails the customer gets the two routes that do not
               depend on this page working, rather than a form that quietly ate their enquiry -
               which is the whole fault being fixed here. */
            say(form, 'That did not send. Please ring <a href="tel:' + PHONE_TEL + '">' + PHONE +
                      '</a> and we will pick it up.', true);
          }
        });
      });
    }
  }

  function say(form, html, isError) {
    var box = form.querySelector('.kq-formmsg');
    if (!box) {
      box = document.createElement('p');
      box.className = 'kq-formmsg';
      box.setAttribute('role', 'status');
      form.appendChild(box);
    }
    box.innerHTML = html;
    box.style.cssText = 'margin:14px 0 0;padding:12px 14px;border-radius:10px;font-size:14px;line-height:1.5;' +
      (isError ? 'background:#fdecea;color:#8c1d13;border:1px solid #f3c3bd'
               : 'background:#eaf7ee;color:#14532d;border:1px solid #bfe3c9');
  }

  /* The hero's service pills are tabs, not links: whichever flow the funnel is on is the one lit.
     Without this the first pill is lit in the markup for ever, so a customer who taps "Accident
     management" watches the card change while "Bodywork & paint" stays red - which reads as a
     page that did not register the tap. The li keeps its own class for the page's own styling. */
  function syncPills() {
    /* Only the hero's tab row. Plenty of pages carry other [data-quote] buttons ("Price my
       bodywork" in a section further down), and those are calls to action, not tabs - lighting
       them would mark a button the customer is nowhere near. */
    var pills = document.querySelectorAll('.pillars-mini [data-quote]');
    if (!pills.length) return;
    for (var i = 0; i < pills.length; i++) {
      var p = pills[i], f = p.getAttribute('data-quote'), on = !!f && f === S.flow;
      p.classList.toggle('on', on);
      if (p.parentNode && p.parentNode.tagName === 'LI') p.parentNode.classList.toggle('lead', on);
      if (p.hasAttribute('data-quote') && f) p.setAttribute('aria-current', on ? 'true' : 'false');
    }
  }

  /* The registration of the car we are actually holding - not S.reg, which the homepage hero box
     sets for itself before handing over, so a guard on S.reg compares a plate with itself. */
  function heldReg() {
    return ((S.vehicle && S.vehicle.registrationNumber) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  /* A different plate is a different car, so everything inferred from the last one goes.
     Without this the previous vehicle survived a second lookup, and the line that reads
     "if (model && !S.model)" actively preferred the old car's model to the new car's - which is
     why a quote could come back showing the reg typed before this one.

     The job selections stay: what someone wants doing does not change because they corrected a
     typo in their plate, only the car it is priced against. */
  function resetCar() {
    S.vehicle = null; S.model = ''; S.manual = false;
    S.cc = null; S.ccBand = null; S.ccOpen = false;
    S.band = null; S.bandAuto = true; S.bandOpen = false;
    S.ai = {}; S.brainRange = null; S.brainTried = false;
    S.lines = []; S.totals = null;
  }

  /* Everything the customer chose for the PREVIOUS car.

     resetCar above throws away the vehicle and the pricing but deliberately kept the job
     selections, on the reasoning that correcting a typo in a plate should not lose your choices.
     That reasoning was wrong in practice, because the registration is the FIRST step: at the
     moment someone types a plate they have not chosen anything yet unless they went forward and
     came back, and if they went forward, came back and changed the plate, it is a different car
     and a different job.

     What it produced was the reported fault - put in a reg, pick MOT, come back, put in another
     reg, and the new car is still on MOT. Same for a dent marked on the diagram, a tyre size, a
     remap, an accident intake. All of it belonged to a car that is no longer being quoted.

     Contact details are kept. The person is usually the same person even when the car is not,
     and making them retype a name and number is a separate annoyance with no safety argument. */
  function resetJob() {
    S.flow = ''; S.suggest = ''; S.wantMot = false;
    S.mech = []; S.body = {}; S.mark = {}; S.wheels = {}; S.carry = {}; S.adjOk = false;
    S.tyre = { w: 205, p: 55, r: 16, qty: 4, tier: 'mid', rf: false }; S.tyStep = 0; S.tyUnsure = false; S.tyAdds = []; S.tyMode = ''; S.tyHole = ''; S.tyreFromRepair = false; S.exProb = ''; S.motStep = 0; S.motPicked = false; S.motKnown = []; S.tuneStep = 0; S.tunePicked = false; S.cosWhat = '';
    S.tune = { fuel: 'tp', bhp: '', stage: 's1', addons: [] };
    S.rec = { what: '', where: '', when: 'book' };
    S.acc = { fault: '', drivable: '', replacement: '', reported: '' };
    S.addons = []; S.collectBand = ''; S.oil = null; S.parts = null;
    S.power = null; S.expires = 0; S.offerGone = false;
    S.day = null; S.time = null; S.sent = false;
    S.accepted = false; S.objected = false; S.moreSent = false;
  }

  /* The shapes the DVLA has actually issued. Every real plate - including every personalised
     and cherished one - is one of these, because the DVLA has never issued an arbitrary string:
     a private plate is a rearrangement within an existing format, not a free-text field. So
     this rejects no real customer while killing the junk that a letter-and-a-digit test waved
     through. ZZ99ZZ, ABC123X and QWERTY1 all die here.

       AB12CDE   current, since 2001
       A123ABC   prefix, 1983-2001
       ABC123A   suffix, 1963-1983
       ABC1234   dateless letters first, and Northern Ireland
       1234ABC   dateless numbers first
  */
  var UK_PLATE = [
    /^[A-Z]{2}[0-9]{2}[A-Z]{3}$/,
    /^[A-Z][0-9]{1,3}[A-Z]{3}$/,
    /^[A-Z]{3}[0-9]{1,3}[A-Z]$/,
    /^[A-Z]{1,3}[0-9]{1,4}$/,
    /^[0-9]{1,4}[A-Z]{1,3}$/
  ];
  function plateShapeOk(reg) {
    for (var i = 0; i < UK_PLATE.length; i++) if (UK_PLATE[i].test(reg)) return true;
    return false;
  }

  function bindCar() {
    var f = $('.kq-reg');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault();
      var reg = f.reg.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), err = $('.kq-err');
      /* Logan, 6 Dec 2026: "you can also put a fake reg and fake number into the starlight
         funnel and probably the bodywork. disable this."

         Length alone let AAAAAA, 111111 and ABCDEF through, and when the DVLA lookup is down
         every one of them falls to manual entry and becomes a lead with no car behind it.

         The test is deliberately the weakest one that cannot be wrong: every UK registration
         ever issued contains at least one letter AND at least one digit. That kills the junk
         people actually type without rejecting a single real plate - including dateless and
         personalised ones, whose formats are too varied to pattern-match without turning away
         the customers most likely to buy a starlight roof. A plate the DVLA cannot find is
         still handled below, where it belongs. */
      /* Update, 8 Dec 2026: "make sure fake reg or fake numbers cannot be put in." The
         letter-and-a-digit test above was the weakest thing that could not be wrong, and it was
         too weak - ZZ99ZZ, AB1 and ABC123X all satisfied it. Checking the shape against the
         formats the DVLA has actually issued is both stricter and still safe for private
         plates, because every private plate is one of those formats too. */
      if (!/^[A-Z0-9]{2,8}$/.test(reg) || !plateShapeOk(reg)) {
        err.textContent = 'That is not a registration. Please type the plate as it reads on the car.';
        err.hidden = false; return;
      }
      /* A different registration is a different car, so everything inferred from the last one is
         thrown away before we look this one up. Without this the previous vehicle survived: a
         failed or ambiguous lookup left it standing whole, and on a successful one the line
         below - "if (model && !S.model)" - actively preferred the old car's model to the new
         car's. That is the quote showing the reg you typed before this one.

         The job selections stay. What someone wants doing does not change because they corrected
         a typo in their plate; only the car it is priced against does. */
      /* Compared against the car we are actually holding, not S.reg. The hero box on the homepage
         sets S.reg itself before handing over to this form, so a guard on S.reg compares the new
         plate with itself and never fires - which is the path most people take. */
      if (heldReg() && heldReg() !== reg) { resetCar(); resetJob(); }
      S.reg = reg; track('quote_start', { flow: S.flow });
      var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Finding your car…';
      post('/api/vehicle', { reg: reg }, 8000).then(function (r) {
        if (r.vehicle) {
          S.vehicle = r.vehicle; S.manual = false;
          // The MOT History API gives the model name, which the DVLA's does not. Use it: it sharpens
          // the estimate and saves the customer typing it.
          if (r.vehicle.model && !S.model) S.model = r.vehicle.model;
          // Band from the engine size when we have it, otherwise from the make and model.
          S.band = E.bandFromText(C, [r.vehicle.make, r.vehicle.model].filter(Boolean).join(' ')) || E.guessBand(r.vehicle);
          if (r.vehicle.engineCapacity) S.cc = Number(r.vehicle.engineCapacity) || null;
          S.bandAuto = true; S.bandOpen = false;
          track('vehicle_found');
          /* The lookup answered, so the confirmation screen has nothing to ask. It showed the
             customer their own car and a Next button, which is a step that costs a tap and
             returns nothing. Go straight on: the car stays visible as a strip on every step
             after this, with "Not my car" on it, so a wrong lookup is still one tap to fix.
             And where the page already declares its service - a bodywork landing page, a
             servicing page - the service picker is skipped too. Asking someone who clicked a
             bodywork ad what they came for is asking a question we were told the answer to. */
          save();
          go(S.flow ? 'build' : 'flow');
          return;
        }
        // Saved even though nothing was found: the previous car has just been cleared, and
        // without writing that away a reload would bring it back under the new registration.
        else if (r._status === 404) { save(); b.disabled = false; b.textContent = 'Find my car'; err.innerHTML = 'We couldn’t find that reg. Check it, or <button type="button" class="kq-link" data-act="manual">enter the car yourself</button>.'; err.hidden = false; }
        /* Anything that is not a car and not a 404 - a 503 because the DVLA keys are not set on
           the host, a timeout, the service down - used to drop silently into manual entry with
           no sign anything had gone wrong. That is the hole Logan found: while the lookup is
           unavailable NOTHING is ever checked, so any plate that passes the shape test above is
           accepted as real.

           It still has to let them through, because refusing would mean no leads at all for as
           long as the service is down. But it stops pretending: the customer is told the check
           could not run, and the lead is flagged so the plate is not taken on trust at the
           desk. Logan can see which it is at /api/vehicle?health=1. */
        else {
          S.vehicle = { registrationNumber: reg };
          S.manual = true;
          S.regUnverified = true;
          render(); save();
          var e2 = $('.kq-err');
          if (e2) {
            e2.textContent = 'We could not check that registration just now, so please fill the '
              + 'car in yourself and we will confirm it when we call.';
            e2.hidden = false;
          }
        }
      });
    });
    $$('input[name=band]').forEach(function (r) {
      r.addEventListener('change', function () {
        S.band = r.value; S.bandAuto = false;   // their choice stands; stop guessing over it
        $$('.kq-chip').forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); });
        save();
      });
    });
    // Work the size out of the make and model as they type, so the question never has to be asked.
    var mk = $('#kq-make'), box = $('.kq-size');
    if (mk && box) mk.addEventListener('input', function () {
      if (S.bandOpen) return;                   // they've opened the picker; leave their choice alone
      var b = E.bandFromText(C, mk.value);
      var next = b || '', was = S.bandAuto ? S.band : '';
      if (next === was) return;
      if (b) { S.band = b; S.bandAuto = true; } else { S.bandAuto = false; }
      box.innerHTML = viewSize(false);
      bindSize();
      save();
    });
    bindSize();
  }
  function bindSize() {
    var open = $('[data-act="band-open"]');
    if (open) open.addEventListener('click', function () {
      S.bandOpen = true;
      var box = $('.kq-size');
      if (box) { box.innerHTML = viewSize(false); bindSize(); }
      $$('input[name=band]').forEach(function (r) {
        r.addEventListener('change', function () {
          S.band = r.value; S.bandAuto = false;
          $$('.kq-chip').forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); });
          save();
        });
      });
    });
  }
  function bindBuild() {
    // Service add-ons are their own checkboxes with their own list; data-addon is the tuning
    // flow's and is read differently, so they are deliberately kept apart.
    $$('.kq-addon input[data-svcaddon]').forEach(function (c) {
      c.addEventListener('change', function () {
        var id = c.getAttribute('data-svcaddon');
        S.addons = S.addons || [];
        var i = S.addons.indexOf(id);
        if (c.checked && i === -1) { S.addons.push(id); track('quote_addon', { id: id }); }
        if (!c.checked && i !== -1) S.addons.splice(i, 1);
        save(); render();
      });
    });
    $$('.kq-job input[type=checkbox]').forEach(function (c) {
      c.addEventListener('change', function () {
        readBuild();
        var list = c.hasAttribute('data-addon') ? S.tune.addons : S.mech, i = list.indexOf(c.value);
        if (c.checked && i === -1) list.push(c.value);
        // 26 Dec 2026: one service at a time — picking full drops interim, and so on
        if (c.checked && list === S.mech && SERVICE_IDS.indexOf(c.value) !== -1) for (var k = list.length - 1; k >= 0; k--) if (list[k] !== c.value && SERVICE_IDS.indexOf(list[k]) !== -1) list.splice(k, 1);
        if (c.checked && list === S.mech && EX_PARTS.indexOf(c.value) !== -1) { var xc = list.indexOf('exhaust-check'); if (xc !== -1) list.splice(xc, 1); }
        if (!c.checked && i !== -1) list.splice(i, 1);
        save(); render();
      });
    });
    var bhp = $('#kq-bhp');
    if (bhp) bhp.addEventListener('change', function () { S.tune.bhp = bhp.value.replace(/\D/g, ''); var t = E.tuneLines(C, S.tune.fuel, Number(S.tune.bhp) || 0, S.tune.stage, S.tune.addons); S.power = t.power; save(); render(); });
  }
  function readBuild() { var b = $('#kq-bhp'); if (b) S.tune.bhp = b.value.replace(/\D/g, ''); }
  function bindDetails() {
    var f = $('.kq-lead');
    var box = f.querySelector('input[name=collect]');
    if (box) box.addEventListener('change', function () {
      // Keep whatever has been typed so far: render() rebuilds the form from state, and losing a
      // half-typed phone number because someone ticked a box is the kind of thing nobody reports,
      // they just leave.
      S.lead = {
        id: S.lead && S.lead.id, name: f.name.value, phone: f.phone.value,
        email: f.email.value, reg: f.reg.value, collect: box.checked,
      };
      if (!box.checked) S.collectBand = '';
      save(); render();
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = f.querySelector('.kq-err'), name = f.name.value.trim();
      if (!name) {
        err.innerHTML = 'Please add your name so we know who we are talking to.';
        err.hidden = false; f.name.focus(); return;
      }
      var bad = phoneProblem(f.phone.value);
      if (bad) {
        err.innerHTML = bad; err.hidden = false;
        f.phone.focus(); try { f.phone.select(); } catch (e2) {}
        track('quote_phone_rejected', { flow: S.flow });
        return;
      }
      /* The reg box on this screen took whatever was typed. On a priced funnel it arrives
         pre-filled from a lookup that already passed, but an edit here went through unchecked -
         and on a claim or a recovery this is the ONLY place a registration is ever entered, so
         nothing had checked it at all. Same shape test as the lookup screen. Left blank is
         still fine where the label says it is optional. */
      var regTyped = f.reg.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (regTyped && !plateShapeOk(regTyped)) {
        err.innerHTML = 'That registration does not look right. Please type it as it reads on the car.';
        err.hidden = false; f.reg.focus(); try { f.reg.select(); } catch (e3) {}
        return;
      }
      /* Stored in the normalised form, so +44 and 0044 land in the CRM the same way a plain
         07 number does and an adviser is never deciding how to dial it. */
      var phone = cleanPhone(f.phone.value);
      S.lead = { id: S.lead && S.lead.id, name: name, phone: phone, email: f.email.value.trim(), reg: f.reg.value.toUpperCase().trim(), collect: f.collect.checked, collectBand: S.collectBand };
      /* The claim and urgent-recovery funnels never ask for a registration of their own: they
         open at "what happened", so somebody standing at the roadside is not made to type a
         plate before they can tell us anything. The box on this screen is the only place they
         can give it, and it was landing in S.lead and going no further - so the lead reached
         the desk headed "your vehicle", and accident-claim.html opened with the plate blank, on
         the one job where the plate matters most. */
      if (!S.reg && S.lead.reg) { S.reg = S.lead.reg; }
      if (S.lead.reg && !(S.vehicle && S.vehicle.registrationNumber)) {
        S.vehicle = S.vehicle || {}; S.vehicle.registrationNumber = S.lead.reg;
      }
      /* The priced flows do not send from here any more. Two compulsory questions sit between
         this screen and the price, and a lead that has already left cannot be gated by them -
         so the send moves to the end of those questions, and qualNetArm() above makes sure it
         goes anyway if they stall or close the tab. The claim and urgent-recovery funnels have
         no such screen and still send straight from here. */
      if (qualifyNeeded()) {
        save();
        go('qualify');
        /* The half lead is ARMED here, not sent. Logan, 16 Dec 2026: one email per customer -
           the full one if they finish, the half one only if they don't.
           For one day this fired immediately, because the armed version was not reaching him.
           The cause was the exit handler using a fetch, which a closing page kills; it uses
           sendBeacon now, so arming is reliable and the customer who finishes costs Logan one
           email instead of two. See qualNetFire above. */
        qualNetArm();
        crmPush();   // on the pipeline now, not when they finish
        return;
      }
      var urgent = callbackFlow();
      var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Saving…';
      sendLead().then(function (res) {
        leadLanded(res);
        /* Same rule as the qualifying screen below. A priced funnel never withholds the price
           over a send WE could not complete - they go through, and we carry the failure. An
           urgent recovery or a claim is different: there is no price screen to go to and the
           whole point of the screen is that somebody rings them back, so that one still has to
           say plainly that it did not reach us. */
        if (!leadDelivered(res)) {
          S.sendFailed = true; save();
          retryLead();
          if (urgent) {
            b.disabled = false; b.textContent = 'Send this and call me back';
            err.innerHTML = sendFailedHTML(); err.hidden = false;
            return;
          }
        }
        if (!urgent) { go('estimate'); return; }
        S.sent = true; track('quote_urgent'); try { sessionStorage.removeItem('kq2'); } catch (x) {} go('done');
      });
    });
  }

  /* Letting the customer through means WE now owe the lead, so it has to keep trying rather
     than being dropped on the floor the moment we stop blocking them.

     Three more chances, backing off, and only while the tab is open - a lead that lands two
     minutes late is still a lead, and the customer is on the estimate screen by then and never
     sees any of it. The moment one route reports 'sent' the flag clears and the reassurance
     line on the estimate disappears with it. */
  var retryTimer = null, retriesLeft = 3;
  function retryLead() {
    if (retryTimer || !S.sendFailed || retriesLeft <= 0) return;
    var wait = [8000, 25000, 60000][3 - retriesLeft] || 60000;
    retryTimer = setTimeout(function () {
      retryTimer = null; retriesLeft--;
      if (!S.sendFailed) return;
      sendLead().then(function (res) {
        if (leadDelivered(res)) {
          S.sendFailed = false; save();
          track('quote_lead_retry_ok');
          var note = root.querySelector('#kq-send-note');
          if (note) note.hidden = true;
          return;
        }
        retryLead();
      });
    }, wait);
  }

  /* Last chance as the tab goes. sendBeacon survives the page closing, which a fetch does not,
     and it is not blocked by the things that block the other two routes nearly as often. */
  function beaconLead() {
    if (!S.sendFailed || !S.lead || !navigator.sendBeacon) return;
    try {
      var fd = new FormData();
      fd.append('access_key', WEB3FORMS_KEY);
      fd.append('subject', 'RECOVERED LEAD (page closed before it sent): ' +
        (S.flow || 'quote') + ' · ' + vehicleName());
      fd.append('from_name', 'KITH website instant quote');
      var d = leadPayload();
      fd.append('Name', d.name); fd.append('Phone', d.phone);
      if (d.email) fd.append('email', d.email);
      fd.append('Registration', d.reg || '-');
      fd.append('Service', d.service);
      fd.append('Note', 'The funnel could not deliver this lead while the customer was on the ' +
        'page. Sent on exit. They were shown their price.');
      navigator.sendBeacon('https://api.web3forms.com/submit', fd);
    } catch (e) {}
  }
  window.addEventListener('pagehide', beaconLead);

  function sendFailedHTML() {
    return 'That didn’t send. Please <a href="tel:' + PHONE_TEL + '">call ' + PHONE + '</a>.';
  }
  /* Everything that happens once a lead has gone out, wherever it was sent from: the claim and
     urgent-recovery funnels send from the details screen, the priced funnels from the end of the
     two questions, and the safety net from a timer. Kept in one place so the conversion is
     counted once and the same way whichever of the three fired. */
  function leadLanded(res) {
    var l = lead();
    /* An addition to an enquiry already sent today is the same lead, so it is not counted
       again. Logan still gets it; Meta is not told one person is two. The net-fired send is the
       same lead twice over for the same reason. */
    if (S.addTo) track('quote_lead_addition', { flow: S.flow });
    else if (S.netSent && S.qualSent) track('quote_lead_qualified', { flow: S.flow });
    else track('generate_lead', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
    if (leadDelivered(res)) {
      rememberLead({ id: l.id || '', name: l.name || '', phone: l.phone || '', email: l.email || '',
                     reg: l.reg || '',
                     service: (FLOWS[S.flow] && FLOWS[S.flow].label) || 'enquiry', at: Date.now() });
    }
  }

  stepPingArm(root);
  root.addEventListener('change', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('kq-motknown')) { var mk = e.target.getAttribute('data-motknown'); S.motKnown = (S.motKnown || []).filter(function (x) { return x !== mk && (mk === 'none' || x !== 'none'); }); if (e.target.checked) S.motKnown = mk === 'none' ? ['none'] : S.motKnown.concat([mk]); save(); render(); return; }
    if (e.target && e.target.classList && e.target.classList.contains('kq-tyadd')) { var ta = e.target.getAttribute('data-tyadd'); S.tyAdds = (S.tyAdds || []).filter(function (x) { return x !== ta; }); if (e.target.checked) S.tyAdds.push(ta); save(); render(); return; }
    if (e.target && e.target.id === 'kq-lastmiles') { readLastSvc(); S.lastDone = $$('.kq-lastdone').filter(function (c) { return c.checked; }).map(function (c) { return c.value; }); S.nowBand = ''; save(); render(); }
    else if (e.target && e.target.id === 'kq-nowband') { readLastSvc(); save(); }
    else if (e.target && e.target.classList && e.target.classList.contains('kq-dueadd')) { S.dueAdds = $$('.kq-dueadd').filter(function (c) { return c.checked; }).map(function (c) { return c.value; }); save(); render(); }
  });
  root.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || !root.contains(el)) return;
    // A button we are holding shut sends them to the question instead of doing nothing.
    if (el.getAttribute('aria-disabled') === 'true') { e.preventDefault(); nudgeNeed(el); return; }
    var a = el.dataset.act, v = el.dataset.v;
    if (a === 'help') {
      e.preventDefault();
      var hs = S.step; S.step = 'help-' + hs; try { stepTrack(); } catch (x) {} S.step = hs;
      track('funnel_help', { step: hs });
      window.open(helpLink(), '_blank', 'noopener');
      return;
    }
    if (a === 'flow') {
      /* Switching service starts that service's funnel clean.
         ------------------------------------------------------------------------------------
         It used to only swap S.flow and leave every answer in place, so somebody who picked
         bodywork, tapped two panels, then went back and chose Servicing arrived at the service
         job card still carrying the panels - and they came through on the quote. The car is
         kept, because it is the same car; only the job goes. */
      if (S.flow && S.flow !== v) {
        var car = S.vehicle, manual = S.manual, model = S.model, band = S.band, reg = S.reg;
        resetJob();
        S.vehicle = car; S.manual = manual; S.model = model; S.band = band; S.reg = reg;
        S.lines = [];
      }
      S.flow = v; track('quote_flow', { flow: v }); go('build');
    }
    /* The two compulsory questions. Tapping one re-renders rather than just toggling a class,
       so the main button's own label carries whether both are in yet - a disabled button with
       no reason given is the thing people tap twice and then leave. */
    else if (a === 'qual-when' || a === 'qual-care' || a === 'qual-budget') {
      S.qual[a === 'qual-when' ? 'when' : a === 'qual-budget' ? 'budget' : 'care'] = v;
      save(); render();
      // Each answer buys another 40 seconds: somebody reading the second question is not stalling.
      qualNetArm();
    }
    else if (a === 'qual-go') {
      var q = S.qual || {};
      if (!q.when || (!motPage() && !q.care) || (QUAL_BUDGET().length && !q.budget)) return;
      qualNetClear();
      var qb = el, qerr = $('#kq-qual-err');
      qb.disabled = true; qb.textContent = 'Working out your price…';
      track('quote_qualified', { flow: S.flow, when: q.when, care: q.care, budget: q.budget || '' });
      S.qualSent = true;
      /* They have answered, so the net has nothing left to catch. Cleared here rather than
         relying on the step having moved, because the send below is asynchronous and the step
         is still 'qualify' for the moment it takes to start - long enough for a pagehide to
         beacon out a half lead for somebody who has in fact just finished. */
      qualNetClear();
      save();
      crmPush();
      /* Logan, 15 Dec 2026: "working out price takes ages - let's get it quicker."
         It was not working anything out. The price comes off the catalogue on this page and is
         ready instantly; what they were watching was the lead email leaving, because the route
         to the price screen sat inside the send's callback. On a slow phone that is several
         seconds of a disabled button for no reason at all. The send still happens, still
         retries, still flags its own failure - it just no longer stands between the customer
         and the thing they came for. */
      /* Held, not sent. See holdStart above: the minute is there so that accepting the range -
         which happens on the very next screen - arrives folded into this one email instead of
         chasing it. Nothing the customer sees waits on it. */
      holdStart();
      var afterSend = function (res) {
        leadLanded(res);
        /* A failed send used to stop them dead here: the button reset and they were told to
           ring us instead. They had already given their name, their number, their email and
           answered three questions, and the one thing they came for - the price - was withheld
           because OUR plumbing failed. Logan hit it himself on 8 Dec 2026.

           It is not a rare case either. The two live routes are web3forms and a Supabase
           endpoint, and uBlock, Brave, AdGuard and plenty of office and mobile networks block
           exactly those; the CRM leg cannot cover for them while its keys are empty. So every
           customer on a blocker was losing the price screen, and the price-first film behind it.

           The price is worked out on this page from the catalogue. Nothing about showing it
           depends on the send. So they always go through now, and the failure is handled as
           ours: flagged for the estimate screen, retried in the background, and beaconed on the
           way out. The booking confirm further down still refuses to lie - "you are booked in"
           is a promise about the workshop's diary, not a number we already know. */
        if (!leadDelivered(res)) {
          S.sendFailed = true; save();
          retryLead();
        }
        /* They told us price matters more than how long it lasts. Sending that customer a
           range first invites them to shop it; sending them the argument first is the only
           thing that changes the answer. Logan, 7 Dec 2026. */
      };
      void afterSend;
      /* They told us price matters more than how long it lasts. Sending that customer a
         range first invites them to shop it; sending them the argument first is the only
         thing that changes the answer. Logan, 7 Dec 2026.
         The film is a navigation away from this page, so the hold is flushed on the way out
         by pagehide and the email goes as they leave rather than a minute into a video.
         They skip the price screen, but every question is answered and the details are in, so
         this is the end of their funnel too: without funnelDone() Meta is never told. */
      // 29 Dec 2026 (Logan: "this VSL is just for bodywork"): only bodywork goes to the film; other services carry on to their price.
      if ((S.qual || {}).care === 'price' && S.flow === 'bodywork') { funnelDone(); toFilm('price'); return; }
      go('estimate');
    }
    /* Carry on into the same enquiry: the work still reaches Logan, tagged onto the job he
       already has, and no second Lead is raised. */
    else if (a === 'lead-add') {
      var prev = recentLead();
      S.addTo = (prev && prev.id) || 'earlier';
      if (prev && prev.name) S.lead = { id: prev.id, name: prev.name, phone: prev.phone || '', email: prev.email || '' };
      track('quote_add_to_lead');
      save(); render();
    }
    /* A different car is a different job. Clearing the marker lets this one count properly. */
    else if (a === 'lead-new') { forgetLead(); S.addTo = ''; S.lead = null; track('quote_new_lead'); save(); render(); }
    /* Reopens the four causes after they have been collapsed to the chosen one. */
    else if (a === 'cause-open') { S.cause = ''; S.bfault = ''; save(); render(); }
    else if (a === 'manual') { S.manual = true; S.vehicle = S.vehicle || {}; render(); }
    else if (a === 'back') {
      if (S.step === 'build') readBuild();
      if (S.step === 'car') readCar();
      // Nothing reaches the chooser from a page that declares its own service, whatever the
      // button says - the calendar's "add or change something" points at 'flow' for recovery.
      go(v === 'flow' && pageOwnsFlow() ? 'car' : v);
    }
    // Clear the held vehicle and go back to the plate. Also clears the flow, because a
    // different car may well want a different job.
    else if (a === 'recar') { resetCar(); resetJob(); S.reg = ''; save(); go('car'); }
    else if (a === 'acc') { var kv = v.split(':'); S.acc[kv[0]] = kv[1]; save(); render(); }
    else if (a === 'rwhat') { S.rec.what = v; save(); render(); }
    else if (a === 'rwhere') { S.rec.where = v; S.rec.pc = null; var ar = C.recovery.areas.filter(function (x) { return x.id === v; })[0]; S.rec.car = ar && isFinite(ar.lat) ? { lat: ar.lat, lon: ar.lon, label: ar.label } : null; save(); render(); }
    else if (a === 'rroll') { S.rec.roll = v; save(); render(); }
    else if (a === 'rdest') { S.rec.dest = v; S.rec.destPc = null; S.rec.roll = ''; save(); render(); }
    else if (a === 'rdestpc') { lookupDest(); }
    else if (a === 'rpc') { lookupPostcode(); }
    else if (a === 'rwhen') { S.rec.when = v; save(); render(); }
    else if (a === 'add-mot') { if (S.mech.indexOf('mot') === -1) S.mech.push('mot'); track('quote_add_mot'); save(); render(); }
    // Outside the mechanical flow there is no job card to add it to, so record the intent and
    // put it on the booking the workshop receives.
    else if (a === 'ccband') { S.ccBand = v; S.ccOpen = false; save(); render(); }
    // Opens the picker rather than wiping what we have: the customer is checking an assumption,
    // and clearing it first would blank the prices they are standing in front of.
    else if (a === 'cc-edit') { S.ccOpen = true; save(); render(); }
    else if (a === 'oil') { S.oil = v; track('quote_oil', { grade: v }); save(); render(); }
    else if (a === 'parts') { S.parts = v; track('quote_parts', { grade: v }); save(); render(); }
    else if (a === 'bundle-mot') {
      var i = S.mech.indexOf('mot');
      if (i === -1) { S.mech.push('mot'); track('quote_mot_bundle'); } else { S.mech.splice(i, 1); }
      save(); render();
    }
    else if (a === 'flag-mot') { S.wantMot = true; track('quote_add_mot', { flow: S.flow }); save(); render(); }
    else if (a === 'to-build') { readCar(); go(S.flow ? 'build' : 'flow'); }
    else if (a === 'to-estimate' && photoStep() && !S.photosAsked) {
      readBuild(); compute(); save();
      go('photos');
    }
    else if (a === 'to-estimate') {
      readBuild();
      // One page between the job card and the price, and only where it has something to ask:
      // engine size, oil and parts all move the servicing figure, so they are settled before a
      // price is shown rather than underneath it.
      if (S.step === 'build' && optionsNeeded()) { go('options'); return; }
      /* Compute from the local catalogue FIRST so S.lines is populated and the estimate renders
         straight away, then fire the Brain and fetchAi in parallel - neither blocks the view.
         This shape is the right one: it is why a price always appears even when a remote call is
         slow or dead, which is the failure that used to leave a customer on "Working out your
         price..." indefinitely. Both calls re-render when they land. */
      S.brainRange = null; S.brainTried = false;
      compute();
      if (!S.expires) S.expires = Date.now() + (coupon().hold_minutes || 15) * 60000;
      track('quote_price', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
      go('details');
      fetchBrain().then(function () { save(); render(); }).catch(function () {});
      fetchAi().then(function () { compute(); save(); render(); }).catch(function () {});
    }
    // Carries the value: this is the start of checkout, and a conversion event without a figure
    // on it is one Meta cannot optimise against.
    else if (a === 'to-details') {
      track('quote_book_click', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
      go('details');
    }
    // From the estimate. The details are already in, so this goes straight to the calendar.
    else if (a === 'photos-done' || a === 'photos-later') {
      S.photosAsked = true;
      S.photosLater = (a === 'photos-later');
      track(a === 'photos-done' ? 'quote_photos_added' : 'quote_photos_deferred', { flow: S.flow });
      save();
      go('details');
    }
    else if (a === 'to-slot' && !S.dueSeen && hasService() && Object.keys(dueExtras()).length) {
      S.dueSeen = true; S.dueStep = true; track('quote_due_step', { flow: S.flow }); save(); render(); try { root.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {}
    }
    else if (a === 'due-step-back' || a === 'due-step-done') {
      S.dueStep = false; try { compute(); } catch (x) {} save(); render(); try { root.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {}
    }
    else if (a === 'to-slot' && slotStep() && !S.bookStep) {
      track('quote_range_liked', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
      S.bookStep = true; save(); render(); try { root.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {}
    }
    else if (a === 'book-step-back') { S.bookStep = false; save(); render(); }
    else if (a === 'book-later') {
      // Liked the range, didn't want a slot now: goes through as an accept, same as a no-slot funnel.
      S.bookStep = false; el.disabled = true; el.textContent = 'Sending…';
      S.accepted = true; save();
      track('quote_range_accepted', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow, booked: false });
      holdFlush(false); S.sent = true; save();
      try { sessionStorage.removeItem('kq2'); } catch (x) {}
      go('more');
    }
    else if (a === 'to-slot') {
      S.bookStep = false;
      track('quote_book_click', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
      if (slotStep()) { go('calendar'); return; }
      /* No slot on a span. They have accepted the range, which is the thing the desk needs to
         know and the thing the old calendar step was really recording, so it goes through as
         an update against the enquiry they already sent and they get told what happens next.
         Their details went out at the questions, so nothing is riding on this send: if it
         fails they are still a lead, and the screen says a person is coming back either way. */
      el.disabled = true; el.textContent = 'Sending…';
      S.accepted = true; save();
      track('quote_range_accepted', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
      /* The hold is still running, so this is not a second email - it IS the email, now
         carrying the accept. Flushing ends the minute early: the desk hears sooner, not later,
         because the thing it was waiting to find out has just happened. */
      holdFlush(false);
      S.sent = true; save();
      try { sessionStorage.removeItem('kq2'); } catch (x) {}
      go('more');
    }
    /* The price objection, handled rather than lost. They go to a page that answers it, and
       the figure and the job go with them in the URL so that page can talk about their number
       and their panel instead of a generic one. Their answers stay in sessionStorage under the
       same key, so Back returns them to this exact estimate rather than an empty funnel. */
    else if (a === 'last-svc') {
      readLastSvc(); S.lastDone = $$('.kq-lastdone').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      S.lastService = el.getAttribute('data-v'); save(); render();
    }
    else if (a === 'last-svc-reset') { if (e && e.preventDefault) e.preventDefault(); S.svcQDone = false; save(); render(); }
    else if (a === 'repair-next') { S.repairStep = 'diag'; save(); render(); }
    else if (a === 'repair-back' && S.leak) { S.repairStep = ''; S.mech = S.mech.filter(function (id) { return !LEAKS[S.leak].from.some(function (x) { return x[0] === id; }); }); save(); render(); }
    else if (a === 'repair-back') { S.repairStep = ''; save(); render(); }
    else if (a === 'leak-sure') {
      if (el.getAttribute('data-v') === 'no') { S.selfDiag = 'diagnose'; if (S.mech.indexOf('diagnostic') === -1) S.mech.push('diagnostic'); }
      S.repairStep = 'diag'; save(); render();
    }
    else if (a === 'leak') { S.leak = el.getAttribute('data-v') || ''; S.repairStep = ''; save(); render(); }
    else if (a === 'leak-from') {
      var lf = el.getAttribute('data-v');
      if (lf === 'unsure') { S.selfDiag = 'diagnose'; if (S.mech.indexOf('diagnostic') === -1) S.mech.push('diagnostic'); }
      else { if (S.mech.indexOf(lf) === -1) S.mech.push(lf); S.selfDiag = ''; }
      S.repairStep = lf === 'unsure' ? 'diag' : 'leak-sure'; track('quote_leak', { leak: S.leak, from: lf, flow: S.flow }); save(); render();
    }
    else if (a === 'repair-need') { /* nothing picked / answered yet */ }
    else if (a === 'self-diag') {
      if (el.getAttribute('data-v') === 'sure' && !S.mech.filter(function (id) { return id !== 'diagnostic'; }).length) return;   // nothing picked to be sure of
      S.selfDiag = el.getAttribute('data-v'); var di = S.mech.indexOf('diagnostic');
      if (S.selfDiag === 'diagnose' && di === -1) S.mech.push('diagnostic');
      if (S.selfDiag === 'sure' && di !== -1) S.mech.splice(di, 1);
      track('quote_self_diag', { answer: S.selfDiag, flow: S.flow }); save(); render();
    }
    else if (a === 'due-ans') {
      if (e && e.preventDefault) e.preventDefault();
      var kv = String(el.getAttribute('data-v') || '').split(':'); S.dueAns = S.dueAns || {}; S.dueAns[kv[0]] = kv[1] || '';
      S.dueAdds = Object.keys(S.dueAns).filter(function (k) { return S.dueAns[k] === 'est'; });
      track('quote_due_answer', { item: kv[0], answer: kv[1] || 'reset', flow: S.flow }); save(); render();
    }
    else if (a === 'svc-q-next') {
      readLastSvc(); S.lastDone = $$('.kq-lastdone').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (!lastMilesN()) S.lastService = '12m';   // no mileage known → treat as over a year / not sure (major)
      else delete S.lastService;
      if (lastMilesN() && (S.nowBand == null || S.nowBand === '')) { var nd2 = $('#kq-svcq-need'); if (nd2) nd2.textContent = 'Pick roughly what the mileage is now.'; save(); return; }
      var rec2 = lastSvcRec();
      if (rec2) { for (var q = S.mech.length - 1; q >= 0; q--) if (SERVICE_IDS.indexOf(S.mech[q]) !== -1) S.mech.splice(q, 1); S.mech.push(rec2); }
      S.svcQDone = true; track('quote_last_service', { answer: S.lastService, miles: S.miles || '', done: (S.lastDone || []).join(','), flow: S.flow }); save(); render();
    }
    else if (a === 'too-much') { S.objected = true; save(); crmPush(); if (S.flow === 'bodywork') toFilm('objection'); else render(); }   // 29 Dec: the films are bodywork only
    /* Picking a package prices it there and then, so the figure on the card and the figure on
       the next screen are the same number arrived at the same way. */
    else if (a === 'star') {
      S.star = v; compute(); save(); render();
      track('quote_starlight_pick', { flow: S.flow, tier: v,
        value: (starTier() || {}).price_inc_vat || 0, currency: 'GBP' });
    }
    /* Taking the upsell reprices in place: the customer stays on the price screen and watches
       the figure change, rather than being sent back to the packages to pick again. */
    else if (a === 'star-up') {
      S.star = v; compute(); save(); render();
      track('quote_starlight_upgrade', { flow: S.flow, tier: v,
        value: (starTier() || {}).price_inc_vat || 0, currency: 'GBP' });
    }
    else if (a === 'day') { S.day = v; S.time = null; save(); render(); }
    else if (a === 'time') { S.time = v; save(); render(); }
    /* Flushed before S.sent is set, not after. Skipping the slot used to be pure bookkeeping,
       because the lead had already gone at the questions; now it is held, and holdFlush bails
       on S.sent - so setting it first would have thrown this customer's email away entirely. */
    else if (a === 'skip-slot') { S.day = null; S.time = null; holdFlush(false); S.sent = true; save(); go('done'); }
    else if (a === 'confirm') {
      el.disabled = true; el.textContent = 'Booking…';
      /* This send carries the slot, so it says everything the held email would have said and
         more. Stand the hold down rather than let it go out alongside. */
      holdCancel();
      /* The booking confirm checked nothing at all: it declared success and moved on. If
         delivery fails here the customer must not be shown "You're booked in" for a booking the
         workshop has never heard of - they get told to WhatsApp instead, and the state is kept
         so nothing they entered is lost. */
      sendLead().then(function (res) {
        if (!leadDelivered(res)) {
          var cb = root.querySelector('[data-act="confirm"]');
          if (cb) { cb.disabled = false; cb.textContent = 'Confirm my booking'; }
          var ce = root.querySelector('.kq-err');
          if (!ce) {
            ce = document.createElement('p');
            ce.className = 'kq-err';
            var nav = root.querySelector('.kq-nav');
            if (nav && nav.parentNode) nav.parentNode.insertBefore(ce, nav);
          }
          ce.innerHTML = 'That did not reach us &mdash; your slot is <b>not</b> booked yet. ' +
            'Please <a href="tel:' + PHONE_TEL + '">call ' + PHONE + '</a> and we will ' +
            'put it in for you.';
          ce.hidden = false;
          track('quote_booking_failed');
          return;
        }
        S.sent = true;
        track('quote_booked', { value: S.totals ? S.totals.low : 0, currency: 'GBP', flow: S.flow });
        try { sessionStorage.removeItem('kq2'); } catch (x) {}
        go('more');
      });
    }
    else if (a === 'more-pick') { var mp = v.split(':'); readMore(); S.more[mp[0]] = S.more[mp[0]] === mp[1] ? '' : mp[1]; save(); render(); }
    else if (a === 'more-go' || a === 'more-skip') {
      if (a === 'more-go') { readMore(); S.moreSent = true; track('quote_more_done', { flow: S.flow }); crmPush(); }
      go('done');
    }
    else if (a === 'panel') { if (S.body[v]) delete S.body[v]; else S.body[v] = C.bodywork_damage[0].id; delete S.carry[v]; S.adjOk = false; pruneCarry(); save(); render(); }
    else if (a === 'unpanel') { delete S.body[v]; delete S.mark[v]; S.adjOk = false; pruneCarry(); save(); render(); }
    else if (a === 'adj-add') { var qq = v.split(':'); S.carry[qq[0]] = qq[1]; S.adjOk = false; track('quote_adjacent_added', { panel: qq[0] }); save(); render(); }
    else if (a === 'adj-undo') { delete S.carry[v]; S.adjOk = false; save(); render(); }
    else if (a === 'adj-ok') { S.adjOk = true; save(); render(); }
    else if (a === 'dmg') { var p = v.split(':'); S.body[p[0]] = p[1]; save(); render(); }
    /* The merged question hands back one value carrying both answers. It is split here into
       the two fields the rest of the funnel has always read, so the claim nudge, the lead note
       and the adviser's "not asked online" list all keep working untouched. */
    else if (a === 'cause') {
      if (v === 'hit-theirs') { S.cause = 'hit'; S.bfault = 'theirs'; }
      else if (v === 'hit-mine') { S.cause = 'hit'; S.bfault = 'mine'; }
      else { S.cause = v; S.bfault = ''; }
      S.claimNo = false; save(); render();
    }
    else if (a === 'bfault') { S.bfault = v; S.claimNo = false; save(); render(); }
    else if (a === 'claim-no') { S.claimNo = true; save(); render(); }
    else if (a === 'to-claim') {
      /* Carry what they have already told us across rather than asking it again. Somebody who
         has just said another driver hit them and it was not their fault should not then be
         asked whose fault it was on the next screen. */
      S.flow = 'accident'; S.suggest = 'accident';
      S.acc.fault = (S.bfault === 'theirs') ? 'theirs' : 'unsure';
      S.step = 'build';
      track('quote_claim_switch', { from: 'bodywork', fault: S.acc.fault });
      save(); render();
    }
    else if (a === 'collectband') { S.collectBand = v; save(); render(); }
    else if (a === 'wheel') { if (S.wheels[v]) delete S.wheels[v]; else S.wheels[v] = true; S.lines = []; save(); render(); }
    else if (a === 'unwheels') { S.wheels = {}; S.lines = []; save(); render(); }
    else if (a === 'marksize') { var ms = v.split(':'); if (S.mark[ms[0]]) { S.mark[ms[0]].size = ms[1]; S.lines = []; save(); render(); } }
    else if (a === 'ty-mode') { S.tyMode = v; S.tyHole = ''; S.tyStep = 0; if (v === 'replace' && S.tyreFromRepair) S.tyre.qty = 1; save(); render(); }
    else if (a === 'ty-hole') {
      S.tyHole = v; if (v === 'edge') S.tyreFromRepair = true;
      if (v === 'middle' || v === 'unsure') track('quote_puncture', { where: v });
      save(); render();
    }
    else if (a === 'cos-what') {
      S.cosWhat = v; S.kitPkg = ''; S.kitFinish = ''; S.mech = S.mech.filter(function (id) { return COS_JOBS.indexOf(id) === -1; });
      if (v === 'starlight') { S.flow = 'starlight'; track('quote_cosmetic', { what: v }); save(); render(); return; }
      if (v === 'alloy-fit') S.cosWhat = 'picked';
      if (v && v !== 'alloys' && v !== 'body-kit') S.mech.push(v);
      if (v) track('quote_cosmetic', { what: v }); save(); render();
    }
    else if (a === 'kit-pkg') { S.kitPkg = v; S.kitFinish = ''; save(); render(); }
    else if (a === 'kit-finish' && v && v !== 'colour' && S.kitPkg && (S.vehicle || {}).make) {
      var ctKey = [S.vehicle.make, S.model, S.kitPkg].join('|');
      if (!S.ct || S.ct.key !== ctKey) {
        S.ct = { key: ctKey, pkg: S.kitPkg, found: false };
        fetch('/api/ctcarbon?make=' + encodeURIComponent(S.vehicle.make) + '&model=' + encodeURIComponent(S.model || '') + '&pkg=' + S.kitPkg)
          .then(function (r) { return r.json(); }).then(function (j) {
            if (S.ct && S.ct.key === ctKey && j && j.found) { S.ct.found = true; S.ct.low = j.low; S.ct.high = j.high; S.ct.items = j.items; try { compute(); } catch (x) {} save(); render(); }
          }).catch(function () {});
      }
      S.kitFinish = v; S.mech = S.mech.filter(function (id) { return COS_JOBS.indexOf(id) === -1; }); S.mech.push('kit-' + S.kitPkg + '-' + ({ 'gloss-black': 'gloss', colour: 'colour', unsure: 'unsure' }[v] || 'unsure')); track('quote_bodykit', { pkg: S.kitPkg, finish: v, ct: true }); save(); render();
    }
    else if (a === 'kit-finish') { S.kitFinish = v; S.mech = S.mech.filter(function (id) { return COS_JOBS.indexOf(id) === -1; }); S.mech.push('kit-' + S.kitPkg + '-' + ({ 'gloss-black': 'gloss', colour: 'colour', unsure: 'unsure' }[v] || 'unsure')); track('quote_bodykit', { pkg: S.kitPkg, finish: v }); save(); render(); }
    else if (a === 'cos-job') { S.mech = S.mech.filter(function (id) { return COS_JOBS.indexOf(id) === -1; }); S.mech.push(v); S.cosWhat = 'picked'; save(); render(); }
    else if (a === 'mot-opt') { S.mech = ['mot'].concat(v ? [v] : []); S.motPicked = true; S.motStep = 1; track('quote_mot_option', { option: v || 'mot-only' }); save(); render(); }
    else if (a === 'mot-class') { S.motClass = v; S.motStep = 0; S.more = S.more || {}; if (v) S.more.kind = v === '7' ? 'Large van (MOT class 7)' : 'Car'; track('quote_mot_class', { cls: v }); save(); render(); }
    else if (a === 'mot-step') { S.motStep = Number(v); save(); render(); }
    else if (a === 'ex-prob') { S.exProb = v; track('quote_exhaust_problem', { problem: v }); save(); render(); }
    else if (a === 'ex-unsure') { var xi = S.mech.indexOf('exhaust-check'); if (xi === -1) { S.mech = S.mech.filter(function (id) { return EX_PARTS.indexOf(id) === -1; }); S.mech.push('exhaust-check'); } else S.mech.splice(xi, 1); save(); render(); }
    else if (a === 'ty-step') { S.tyStep = Number(v); save(); render(); }
    else if (a === 'ty-size') { S.tyUnsure = v === 'unsure'; S.tyStep = 1; track('quote_tyre_size', { unsure: S.tyUnsure }); save(); render(); }
    else if (a === 'tq-go') { S.tyre.qty = Number(v); if (S.tyre.qty === 4) { S.tyre.pos = ''; S.tyStep = 2; } save(); render(); }
    else if (a === 'ty-pos') { S.tyre.pos = v; S.tyStep = 2; save(); render(); }
    else if (a === 'tt-go') { S.tyre.tier = v; S.tyStep = 3; save(); render(); }
    else if (a === 'tw') { S.tyre.w = Number(v); save(); render(); }
    else if (a === 'tp') { S.tyre.p = Number(v); save(); render(); }
    else if (a === 'tr') { S.tyre.r = Number(v); save(); render(); }
    else if (a === 'tq') { S.tyre.qty = Number(v); save(); render(); }
    else if (a === 'trf') { S.tyre.rf = v === 'yes'; save(); render(); }
    else if (a === 'tc') { S.tyre.c = v === 'yes'; save(); render(); }
    else if (a === 'tt') { S.tyre.tier = v; save(); render(); }
    else if (a === 'tf') { S.tune.fuel = v; readBuild(); var t1 = E.tuneLines(C, v, Number(S.tune.bhp) || 0, S.tune.stage, S.tune.addons); S.power = t1.power; save(); render(); }
    else if (a === 'ts-go') { S.tune.stage = v; S.tunePicked = true; S.tuneStep = 1; readBuild(); var tg = E.tuneLines(C, S.tune.fuel, Number(S.tune.bhp) || 0, v, []); S.power = tg.power; track('quote_tune_stage', { stage: v }); save(); render(); }
    else if (a === 'tune-step') { S.tuneStep = Number(v); save(); render(); }
    else if (a === 'ts') { S.tune.stage = v; readBuild(); var t2 = E.tuneLines(C, S.tune.fuel, Number(S.tune.bhp) || 0, v, S.tune.addons); S.power = t2.power; save(); render(); }
    else if (a === 'wa') track('quote_whatsapp');
  });

  /* Placing the marker. The click arrives in screen pixels; the panel is drawn in the diagram's
     units, so it goes back through the SVG's own transform rather than being approximated from
     the bounding rectangle, which is wrong as soon as the viewBox is not square. */
  root.addEventListener('click', function (e) {
    var svg = e.target.closest ? e.target.closest('.kq-mark-svg') : null;
    if (!svg) return;
    var id = svg.getAttribute('data-v');
    var box = panelBox(id);
    if (!box) return;
    var pt, x, y;
    if (svg.createSVGPoint && svg.getScreenCTM) {
      pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      x = loc.x; y = loc.y;
    } else {
      var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      x = vb.x + (e.clientX - r.left) / r.width * vb.width;
      y = vb.y + (e.clientY - r.top) / r.height * vb.height;
    }
    // Keep it on the panel: a tap just outside still reads as "about here".
    x = Math.max(box.x, Math.min(box.x + box.w, x));
    y = Math.max(box.y, Math.min(box.y + box.h, y));
    var had = S.mark[id];
    S.mark[id] = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, size: had ? had.size : 'm' };
    S.lines = [];
    track('quote_mark_placed', { panel: id });
    save(); render();
  });

  root.addEventListener('keydown', function (e) {
    // Enter in the postcode box should price the job, not submit whatever form is around it.
    if (e.target && e.target.id === 'kq-pc' && e.key === 'Enter') {
      e.preventDefault(); lookupPostcode(); return;
    }
    var el = e.target.closest ? e.target.closest('.kq-panel') : null;
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  /* Coming back from the why-our-price page with "#book".

     Those buttons pointed at an anchor that did not exist, so they landed at the top of the
     landing page and the customer had to find the funnel and scroll to where they already were.
     Somebody arriving on #book has been priced, has read the argument and has decided; the only
     correct place to put them is the calendar.

     Their answers are still in sessionStorage, so this is a step change, not a rebuild. If they
     arrive on #book with nothing priced - a shared link, a bookmark - there is nothing to book,
     so the funnel opens where it normally would and the hash is ignored. */
  function bookHash() {
    if ((location.hash || '').toLowerCase() !== '#book') return;
    if (!C) { PENDING = { book: true }; return; }
    var priced = S.lines && S.lines.length;
    if (!priced && !Object.keys(S.body || {}).length) return;
    if (S.sent) return;
    S.step = 'calendar';
    save(); render(); reveal();
  }
  bookHash();
  window.addEventListener('hashchange', bookHash);

  /* Anything on the page with data-quote="bodywork" (etc.) opens that flow. */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-quote]') : null;
    if (!t) return;
    e.preventDefault();
    var f = t.dataset.quote;
    if (!C) { PENDING = { flow: f }; reveal(); return; }
    if (S.sent) { S.sent = false; S.lines = []; S.mech = []; S.body = {}; S.mark = {}; S.wheels = {}; S.carry = {}; S.adjOk = false; S.carry = {}; S.adjOk = false; S.expires = 0; S.offerGone = false; S.day = S.time = null; }
    /* A claim is not quoted, so the accident flow does not open on a registration. Asking a
       customer who has just been hit to find their V5 before anyone will speak to them is a
       step that earns nothing: the reg is useful, but it is useful on the details screen,
       where it sits beside the phone number as an optional box. */
    if (f === 'accident') { S.suggest = f; S.flow = f; S.step = 'build'; }
    else if (FLOWS[f]) { S.suggest = f; S.flow = f; S.step = (S.vehicle || S.manual) ? 'build' : 'car'; }
    else S.step = (S.vehicle || S.manual) ? 'flow' : 'car';
    save(); render();
    reveal();
    var p = $('#kq-plate'); if (p) setTimeout(function () { p.focus({ preventScroll: true }); }, 400);
  });
  var hero = document.getElementById('hero-reg');
  if (hero) hero.addEventListener('submit', function (e) {
    e.preventDefault();
    var reg = hero.querySelector('input').value.trim();
    if (!C) { PENDING = { reg: reg.toUpperCase() }; reveal(); return; }
    /* A new plate here has to clear the old car before we render, or the car step shows the
       confirmation for the car we already hold instead of the registration form - and with no
       form on the page there is nothing to submit, so the plate just typed is never looked up.
       That is the bug where a second registration appears to do nothing at all. */
    var typed = reg.toUpperCase().replace(/[^A-Z0-9]/g, '');
    // A different plate here is a different enquiry, so the previous car's job selections go with
    // the car. Otherwise someone who priced an MOT, left the page and came back with another
    // registration gets the new car already sitting on the old car's job.
    if (heldReg() && heldReg() !== typed) { resetCar(); resetJob(); }
    // Always the car step: the plate has just been typed and needs looking up. What they want
    // doing is asked immediately afterwards, on the choice step, rather than assumed here.
    S.reg = reg.toUpperCase(); S.step = 'car';
    render(); reveal();
    var f = $('.kq-reg'); if (f && reg) { f.requestSubmit ? f.requestSubmit() : f.querySelector('button[type=submit]').click(); }
  });

  /* A fetch with no timeout can stall forever, and a stalled fetch never rejects - so the catch
     below never ran and the funnel sat on "Loading..." for as long as the customer was willing
     to look at it. That is what in-app browsers (Instagram, Facebook) do on a weak signal, and
     it is exactly where our ad traffic lands. Logan, 13 Dec 2026, watching it hang.

     So: give up on a stalled attempt, try again, and if the catalogue genuinely cannot be had,
     fall through to the catch and show the phone number. Five seconds first - long enough for a
     slow connection, short enough that nobody is still staring at it - then eight. Worst case
     the phone number is on screen inside fourteen seconds instead of never. */
  function getCatalogue(url) {
    var MAX = 2;
    return new Promise(function (resolve, reject) {
      var n = 0;
      (function go() {
        n++;
        var ctrl = window.AbortController ? new AbortController() : null;
        var done = false;
        var timer = setTimeout(function () {
          if (done) return;
          if (ctrl) ctrl.abort();            /* rejects the fetch, so the handler below runs */
          else { done = true; retry(new Error('timeout')); }
        }, n === 1 ? 5000 : 8000);
        function retry(err) {
          clearTimeout(timer);
          if (n < MAX) setTimeout(go, 500 * n);
          else reject(err);
        }
        fetch(url, ctrl ? { signal: ctrl.signal, cache: 'default' } : undefined)
          .then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
          })
          .then(function (c) {
            if (done) return;
            done = true; clearTimeout(timer); resolve(c);
          })
          .catch(function (e) { if (!done) { done = true; retry(e); } });
      })();
    });
  }

  /* 17 Dec 2026 (Logan: "the website should follow the SOP prices - they should be the exact same").
     The CRM's price list (kith_sop_config, the one Logan edits in the SOP editor or by texting Joseph
     "SOP ...") is read here and laid over this file's fixed prices, so a change made there shows on the
     website too. SOP prices are ex VAT; the website shows inc VAT (MOT is outside VAT). Anything the SOP
     doesn't have, or a slow / failed read (3 s), leaves this file's own figure in place. */
  var SOP_URL = 'https://mxyrxyhvjndgjqupgstu.supabase.co/rest/v1/kith_sop_config?id=eq.current&select=data,version';
  function sopNum(v) { v = typeof v === 'string' ? parseFloat(v) : v; return typeof v === 'number' && isFinite(v) && v > 0 ? v : null; }
  function applySop(c, sop) {
    if (!c || !sop || typeof sop !== 'object') return c;
    var inc = function (x) { return Math.round(x * 1.2 * 100) / 100; }, used = [];
    try {
      var mot = sop.mot || {}, m4 = sopNum(mot['4']);
      (c.jobs || []).forEach(function (j) {
        if (j && j.id === 'mot' && m4) { j.price = m4; j.label = '£' + m4; j.note = 'MOT is outside VAT, so £' + m4 + ' is the whole price.'; used.push('mot'); }
      });
      var wsKey = Object.keys(mot).filter(function (k) { return /serv/i.test(k); })[0];
      var ws = wsKey != null ? sopNum(mot[wsKey]) : null;   // e.g. withService, set by Joseph's "SOP MOT with a service …"
      if (ws && c.servicing) { c.servicing.mot_with_service_inc_vat = ws; used.push('mot+service'); }
      var t = sop.tuning || {};
      (c.tuning && c.tuning.stages || []).forEach(function (st) {
        var v = sopNum(t[st.id === 's1' ? 'Stage 1 remap' : st.id === 's2' ? 'Stage 2 remap' : '']);
        if (v) { st.price = [inc(v), inc(v)]; used.push(st.id); }
      });
      if (Array.isArray(sop.recovery) && sop.recovery.length && c.recovery) {
        var bands = sop.recovery.map(function (b) { var p = sopNum(b && b.price), m = sopNum(b && (b.toMiles != null ? b.toMiles : b.to)); return p && m ? { max: m, ex_vat: p, price: inc(p) } : null; }).filter(Boolean);
        if (bands.length === sop.recovery.length) { c.recovery.recovery_bands_inc_vat = bands; c.recovery.max_miles = bands[bands.length - 1].max; used.push('recovery'); }
      }
      var tf = sopNum(sop.tyreFitEach);   // ex VAT in the SOP (17 Dec 2026: £20 + VAT)
      if (tf) { var fi = Math.round(tf * 1.2); if (c.tyres) c.tyres.fit_each = fi; (c.jobs || []).forEach(function (j) { if (j && j.fit_each) j.fit_each = fi; }); used.push('tyre fit'); }
      // collection / delivery is NOT taken from the SOP: Logan wants it dear on the website (17 Dec 2026)
      var oil = sopNum(sop.oilPerLitre);
      if (oil && c.servicing && c.servicing.oil) { c.servicing.oil.standard_ex_vat_per_litre = oil; used.push('oil'); }
    } catch (e) { console.warn('[KITH SOP] not applied:', e && e.message); }
    c._sopApplied = used;
    return c;
  }
  function withSop(c) {
    return new Promise(function (resolve) {
      var ctrl = window.AbortController ? new AbortController() : null, done = false;
      var timer = setTimeout(function () { if (!done) { done = true; if (ctrl) ctrl.abort(); resolve(c); } }, 3000);
      fetch(SOP_URL, { headers: { apikey: BRAIN_KEY, Authorization: 'Bearer ' + BRAIN_KEY }, signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (rows) { if (done) return; done = true; clearTimeout(timer); resolve(applySop(c, rows && rows[0] && rows[0].data)); })
        .catch(function () { if (done) return; done = true; clearTimeout(timer); resolve(c); });
    });
  }
  getCatalogue(root.dataset.catalogue || '/quote-catalogue.json').then(withSop).then(function (c) {
    C = c; load();
    var pf = root.dataset.flow, pj = root.dataset.job;
    /* 26 Dec 2026 (Logan): every job goes through the website funnel for its service. The link we send
       (kithcars.com/price-<service>?reg=…&name=…&phone=…) fills in what we already know, so the customer
       only answers the questions and sees their price. */
    try {
      var qp = new URLSearchParams(location.search), qreg = (qp.get('reg') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!S.sent) {
        S.lead = S.lead || {};
        if (qp.get('name') && !S.lead.name) S.lead.name = qp.get('name').slice(0, 80);
        if (qp.get('phone') && !S.lead.phone) S.lead.phone = qp.get('phone').replace(/[^0-9+ ]/g, '').slice(0, 20);
        if (qp.get('email') && !S.lead.email) S.lead.email = qp.get('email').slice(0, 120);
        if (qreg && !S.vehicle && !PENDING) PENDING = { reg: qreg };
        if (qp.get('ref') && !S.crmId) S.ref = qp.get('ref').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
      }
    } catch (e) { /* an odd link just means they type it in themselves */ }
    /* A page that declares a flow starts that flow.
       --------------------------------------------------------------------------------------
       This used to only pre-select the flow on the generic "What does it need?" chooser, so
       somebody who had just read the accident-repairs page, understood what we do, and typed
       their registration was then asked what they wanted - having already said so by being on
       that page. Each service asks different questions (the accident flow asks fault, drivable,
       replacement vehicle and whether it is reported; bodywork asks which panels; servicing
       asks which jobs), and none of them were being reached without that extra tap.

       It sets the flow only when none is already held, so somebody returning mid-quote stays
       on the job they were building. The build step's Back button still goes to the chooser,
       so anyone who wants something else can switch. */
    if (FLOWS[pf] && !S.sent) {
      S.suggest = pf;
      if (!S.flow) S.flow = pf;
    }
    if (pj && E.findJob(C, pj) && S.mech.indexOf(pj) === -1 && !S.sent) { S.mech.push(pj); S.lines = []; if (S.step === 'estimate') S.step = 'build'; }
    if (PENDING) {
      if (FLOWS[PENDING.flow]) { S.suggest = PENDING.flow; S.flow = PENDING.flow; }
      if (PENDING.reg) S.reg = PENDING.reg;
    }
    // Reg first, then the choice. Anything already answered is kept, so someone returning
    // mid-quote lands where they left off rather than back at the plate.
    if (!S.sent) {
      /* The accident flow is the exception: it never opens on the plate. A claim needs who you
         are, whose fault it was and a number to ring - the registration comes later, from the
         person handling it. The hero pill that starts this flow has always skipped the plate,
         and a landing page that declares the flow has to behave the same way, or somebody who
         has just read the claims page is asked for a reg while the step tracker has already
         hidden that very step. */
      if (S.flow === 'accident') { if (S.step === 'car') S.step = 'build'; }
      else if (!S.vehicle && !S.manual) S.step = 'car';
      else if (!S.flow) S.step = 'flow';
      else if (S.step === 'flow' && pageOwnsFlow()) S.step = 'build';
    }
    if (S.step === 'estimate' && !S.lines.length) S.step = 'build';
    /* A restored session sitting on the two questions with no contact details behind it - the
       details were cleared, or the reload lost them. Sending them to the price would hand out a
       figure the funnel was holding back; sending them to the questions would gate nothing.
       Back to the details, which is the step that was actually not finished. */
    if (S.step === 'qualify' && (!(S.lead && S.lead.phone) || !qualifyNeeded())) S.step = 'details';
    // Picked the funnel up again on the questions: the clock starts again with it.
    if (S.step === 'qualify') qualNetArm();
    /* A #book arrival that got here before the price book had loaded. Applied after the
       step rules above, because those would otherwise send them back to the plate. */
    if (PENDING && PENDING.book && !S.sent &&
        ((S.lines && S.lines.length) || Object.keys(S.body || {}).length)) {
      S.step = 'calendar';
    }
    render();
    if (PENDING && PENDING.reg) { var rf = $('.kq-reg'); if (rf) { rf.requestSubmit ? rf.requestSubmit() : rf.querySelector('button[type=submit]').click(); } }
    PENDING = null;
  }).catch(function () {
    root.innerHTML = '<p class="kq-note">Instant quotes are unavailable right now. Please <a href="tel:' + PHONE_TEL + '">call ' + PHONE + '</a>.</p>';
  });
})();
