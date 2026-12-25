// HANDS. Camera, touch, mouse and keys, all into the one input of shared/page.js: { look: { yaw, pitch } | null, hand, shoot, clap }. The agreement is design/PAGE-CONTRACT.md, "hands.js".
// All ways work at the same time. The camera is only asked for after the player picked it, and touch and keys go on working beside it.
import { input } from '../../shared/page.js';
const PALM_LINE = 'M20 58c-3-8-14-17-16-23-1-4 4-6 7-3l8 8-2-24c0-6 8-6 9 0l2 14 1-20c0-6 9-6 9 0l1 20 4-14c2-5 9-3 8 3l-4 24c-1 8-4 12-6 15z';
export const HAND = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${PALM_LINE}" fill="#ffe9cc" stroke="#17161c" stroke-width="3.500" stroke-linejoin="round"/></svg>`;
/** "Stay": a pen that goes slowly round the hand. While the hand is up it goes exactly as far as he has come. */
const ROUND = '<svg class="pg-round" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>', NOCAM = '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#17161c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="19" width="34" height="28" rx="6" fill="#fff6e4"/><path d="M41 30l15-8v22l-15-8"/><path d="M10 56L54 8" stroke="#d3202c" stroke-width="7"/></svg>';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), near = (dt, r) => 1 - Math.exp(-dt * r);
const YAW = 0.75, LOW = -0.45, HIGH = 0.5, PALM = 9.5, EYES = 2.6; // how far one can look (as in the rules); cm from the wrist to the middle knuckle; cm from the middle of the face up to the eyes

/** HOW IT FEELS. Centimetres above the eyes, seconds. */
export const RAISE = {
  rest: -26,                 // where a pointing hand usually is; each player's own place is learned from there
  over: 24, least: 2, most: 6, // the line: so far above that place, but never lower or higher than this
  alone: 18,                 // the same when only a hand is seen and no face
  roof: 0.84, room: 12,      // the line is never higher than this part of the picture (fingers need space), as long as it stays so far above the pointing place
  back: 6,                   // down again: so far under the line
  shot: 60,                  // so many cm a second upwards and then gone: it is up there somewhere
  fall: 13, quick: 0.35,     // on its way down: so far in this time, wherever it is
  blink: 0.65, sank: 0.12, gone: 6.5, // a lost hand is remembered; hardly at all if it was on its way down; longer when it left through the top of the picture (the empty page needs 2.6 s and 3 s, and elsewhere somebody sneezes after 5 s)
  tried: 12,                 // a hand that rose so far, twice, without being counted, was a raised hand (help)
  learn: 2.5, long: 6.5,     // how slowly the pointing place follows; a hand that is up for so long was only pointing from a low camera
  nod: [0.5, 0.2, 0.35],     // only a face: look up this much, down to this much, for so long
};
/** Is the hand up? Pure: one look at what the tracker holds, any number of times a second. */
export class Raise {
  constructor() { this.reset(); }
  ease = 0; // so much lower is the line for somebody who tried and could not get there
  reset() { Object.assign(this, { up: false, why: '', b: RAISE.rest, y0: null, h: null, line: 0, lineY: null, last: -1e9, t: 0, log: [], top: false, upAt: 0, low: null, bothAt: -1e9, nodT: 0, n: 0, sink: false, my: null, ot: null }); }
  set(up, why, t) { if (up === this.up) return; this.up = up; this.why = up ? why : ''; if (up) this.upAt = t; else this.low = this.h; }
  /** Which hand counts. People have two, and the other one is seen as well: in the lap, on the table, round a mug. The counting one goes on counting while it blinks, and the other one takes over only when it is clearly higher, or when the first has been away for a while.
   * Going over from one to the other is no movement: whatever was measured before is forgotten. A hand that comes back as a new one belongs to the nearer of the two places. */
  pick(t, all) {
    const R = RAISE, M = this.my, O = this.ot, far = (q, o) => Math.hypot(q.x - o.x, q.y - o.y); let a = null, b = null; for (const q of all) if (M && q === M.q) a = q; else if (O && q === O.q) b = q;
    for (const q of all) if (q !== a && q !== b) { if (!a && !(M && O && !b && t - O.at < 3000 && far(q, O) < far(q, M))) a = q; else b = q; }
    const keep = (q, o) => (q ? { q, x: q.x, y: q.y, s: q.s, at: q.at } : o); if (a || !M) this.my = keep(a, M); this.ot = keep(b, O); if (!b) return a && a.at > this.last ? a : null;
    const N = this.my, higher = b.y > N.y + N.s * 0.3 && b.at >= N.at - 60, away = t - N.at > (this.up && this.top ? R.gone : R.blink) * 1000 && b.at > N.at; if (!higher && !away) return a && a.at > this.last ? a : null;
    this.ot = N; this.my = keep(b); this.log.length = 0; this.sink = this.top = false; if (higher) this.low = null; this.last = Math.max(this.last, b.at - 1); return b;
  }
  /** The hint came and went, and nothing counted, although the hand rose clearly each time (peak: how high it got, cm). Then the line comes to the hand and not the hand to the line, but never so low that pointing would count. */
  help(peak) { const R = RAISE; if (this.up || peak < this.b + R.tried) return false; const line = cl(this.b + R.over, R.least, R.most); this.ease = cl(line - (peak - 3), 0, line - (this.b + R.tried - 2)); return true; }
  /** t in ms. all: hands { x, y, s, at } in picture heights, y up, at = when last seen. face: { y, s (picture heights for a cm) } or null. both: two hands up. nod: -1 to 1, how far the head looks up. pic: when the newest picture was taken. Pictures come late: a hand is only gone when there is a newer one without it. */
  see(t, all, face, both = false, nod = 0, pic = t) {
    const R = RAISE, dt = cl((t - this.t) / 1000, 0, 0.2); this.t = t; const m = this.pick(t, all);
    if (m) {
      const c = face ? face.s : m.s / PALM, gap = cl((m.at - this.last) / 1000, 0, 0.3); if (!!face !== this.faced) { this.log.length = 0; if (!face) this.y0 = this.h === null ? Math.min(m.y, 0.5) : m.y - (this.h - this.b) * c; this.faced = !!face; }
      this.y0 ??= Math.min(m.y, 0.5); const h = this.h = face ? (m.y - face.y) / c - EYES : this.b + (m.y - this.y0) / c, at = (v) => (face ? face.y + (v + EYES) * c : this.y0 + (v - this.b) * c); this.last = m.at; this.n++;
      let line = (face ? cl(this.b + R.over, R.least, R.most) : this.b + R.alone) - this.ease; const roof = line - (at(line) - R.roof) / c; if (roof < line) line = Math.max(roof, Math.min(line, this.b + R.room)); this.line = line; this.lineY = at(line);
      const L = this.log; L.push([m.at, h]); while (L.length > 1 && m.at - L[0][0] > R.quick * 1000) L.shift(); let hi = h; for (const e of L) if (e[1] > hi) hi = e[1];
      const p = L.length > 1 ? L[L.length - 2] : null, v = p ? (h - p[1]) / Math.max(0.02, (m.at - p[0]) / 1000) : 0; this.sink = hi - h > 7 && v < -40; this.top = (m.y + v * c * 0.1 > R.roof && h > this.b + R.room && (v > 25 || this.up)) || (v > R.shot && m.y + v * c * 0.25 > 1 && h > this.b + 5) || (gap > 0.12 && m.y > 0.6 && h > this.b + R.room); // about to leave the picture through the top
      if (this.up) {
        if (this.why !== 'both' && ((h < line - R.back && v < 25) /* never while it still rises */ || (hi - h > R.fall && v < 0 && this.why !== 'nod'))) this.set(false, '', t);
        else if (t - this.upAt > R.long * 1000 && this.why !== 'both') { this.b = Math.min(h - R.over + 6, 8); this.y0 = m.y; this.low = h; this.set(false, '', t); }
      } else {
        if (this.low !== null) { this.low = Math.min(this.low, h); if (h < line - R.back || h - this.low > 8) this.low = null; }
        if (this.low === null && h > line) this.set(true, 'hand', t);
        else if (h < this.b + R.room) { /* a raise that just fails must not teach that hands point up there */ const k = near(gap, 1 / (this.n < 15 ? 0.5 : R.learn)); if (face) this.b = cl(this.b + (h - this.b) * k, -36, 6); else this.y0 += (m.y - this.y0) * k; }
      }
    }
    const lost = (t - this.last) / 1000;
    if (this.top && !this.up && this.low === null && pic - this.last > (pic === t ? 50 : 20) && lost < 0.4) this.set(true, 'hand', t); // it left through the top of the picture
    if (both) this.bothAt = t; if (both && !this.up) this.set(true, 'both', t); if (this.why === 'both' && t - this.bothAt > 300) { if (this.h > this.line - R.back && lost < 0.3) this.why = 'hand'; else this.set(false, '', t); }
    if (this.why === 'hand' && lost > (this.top ? R.gone : this.sink ? R.sank : R.blink)) { this.set(false, '', t); this.top = false; this.low = null; }
    // nobody's hand to be seen: looking up is the same
    const face_ = lost > 0.6 && face; this.nodT = face_ && nod > R.nod[0] ? this.nodT + dt : 0; if (this.nodT > R.nod[2]) this.set(true, 'nod', t); if (this.why === 'nod' && nod < R.nod[1]) { this.set(false, '', t); this.low = null; } return this.up;
  }
}
/** Where a hand pointed a moment ago: on its way up it must not drag the pen along, and on its way down neither. */
class Aim {
  constructor() { this.reset(); }
  reset() { this.x = this.y = 0; this.log = []; this.wait = 0; this.was = false; }
  see(t, x, y, up, seen, dt) {
    const L = this.log; if (up !== this.was) { this.was = up; if (up) { const q = L.find((e) => t - e[0] < 280); if (q) { this.x = q[1]; this.y = q[2]; } } else this.wait = 0.3; L.length = 0; } this.wait = Math.max(0, this.wait - dt); if (up || !seen || this.wait) return;
    const k = near(dt, 16); this.x += (x - this.x) * k; this.y += (y - this.y) * k; L.push([t, this.x, this.y]); if (L.length > 40) L.shift();
  }
}
export const TAP = 0.35, STILL = 0.22; // a short tap on the button counts as a hand for so long; a finger that rests anywhere is a hand after this long
/** A hand before the camera that flutters: after each change it stays as it is for so long. The first change counts at once. The picture goes along with the hand, and light must never come and go more than three times in a second. */
export const STEADY = 0.35;
/** The camera is on, a hand is wanted, and none has been in its picture yet: after so many seconds of asking the small picture shows where one would be seen. */
export const WHERE = 2;
/** For worlds in which a finger on the picture means looking (rest): a slow finger looks after so long, one laid down on nothing is a hand after so long, and within so many pixels of the edge it only holds the phone. A mouse that was clicked waits until it moved so far. */
export const SLOW = 0.18, LAID = 0.6, RIM = 28, PIN = 6;
/** What else a world may say:
 * eyes: what it really shows, { yaw, pitch, fov } (its view.js). Without it the view of YOUR TURN is worked out here.
 * both: false = two hands in front of the chest are no raised hand (a mug, two children who both point).
 * rest: (yaw, pitch) => is a finger that lies still there a raised hand just now? With it a finger on the picture means looking, however long it stays, and only the button, the keys and the camera are always a hand.
 * sign: () => may the crossed-out camera be shown now? With it, it comes once in a visit and not every time the camera is lost.
 * The input counts as well: raises (every new press or raised hand, also when the last tap still counts) and pokes (every new touch on the picture; look is where). */
export function createHands({ canvas, hud, eyes = null, both = true, rest = null, sign = null }) {
  const I = Object.assign(input(), { raises: 0, pokes: 0 }), look = { yaw: 0, pitch: -0.1 }, touch = matchMedia('(pointer:coarse)').matches, q = new URLSearchParams(location.search), raise = new Raise(), aim = new Aim(), arrows = {};
  let on = false, palm = null, way = 'fingers', key = false, btn = false, right = false, click = 0, steer = 0, reach = 0, fed = null, hint = '', trips = 0, high = -99, low = 0, turnNo = 0, tr = null, tap = 0, mouse = null, view = 0, played = false, again = 0, told = '', down = false, drew = 0, note = null, pin = null, was = false, shown = false, kept = 9, met = false, asked = 0;
  const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const b = el('button', 'pg-hand', `<i class="pg-dot"></i>${HAND}${touch ? '' : '<kbd>F</kbd>'}`), ghost = el('div', 'pg-ghost', HAND), me = el('canvas', 'pg-me'); b.hidden = me.hidden = true; b.setAttribute('aria-label', 'Hand up'); b.insertAdjacentHTML('afterbegin', ROUND);  me.width = 176; me.height = 132; me.setAttribute('aria-hidden', 'true'); hud.append(ghost, b, me); if (q.has('see')) hud.append((note = el('div', 'pg-note')));
  // the question on the front page: the same words and pictures as everywhere else (src/camcard.js)
  queueMicrotask(() => { const w = document.querySelector('#ways'); if (w) import('../camcard.js').then(({ WAYS }) => { w.classList.add('pg-ways'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'How do you want to play?'); for (const x of w.querySelectorAll('button')) x.innerHTML = `${WAYS[x.dataset.w === 'camera' ? 'on' : 'off'].pic}<b>${x.textContent}</b>`; }).catch(() => {}); });

  // ---------- fingers, mouse, keys ----------
  const drag = new Map(), turn = (yaw, pitch) => { look.yaw = cl(yaw, -YAW, YAW); look.pitch = cl(pitch, LOW, HIGH); steer = 1; };
  const eye = (x, y) => { if (eyes) { const v = Math.tan(eyes.fov * Math.PI / 360); return [eyes.yaw + Math.atan((x / innerWidth * 2 - 1) * v * innerWidth / innerHeight), eyes.pitch + Math.atan((1 - y / innerHeight * 2) * v)]; } const v = Math.tan((innerWidth < innerHeight ? 80 : 60) * Math.PI / 360); return [view + Math.atan((x / innerWidth * 2 - 1) * v * innerWidth / innerHeight), look.pitch * 0.35 + Math.atan((1 - y / innerHeight * 2) * v)]; }; // what is under a point of the screen
  const press = () => { tap = TAP; I.raises++; }, slip = (p) => (rest && p.t < 0.3 ? 16 : 9), rim = (p) => p.x < RIM || p.x > innerWidth - RIM || p.y > innerHeight - RIM, poke = (p) => { p.seen = p.at = eye(p.x, p.y); turn(...p.at); I.pokes++; };
  const move = (e, k) => { const p = drag.get(e.pointerId); if (!p) return; const s = k / Math.min(innerWidth, 700); p.far = Math.max(p.far, Math.hypot(e.clientX - p.x0, e.clientY - p.y0)); if (p.far > slip(p) || p.held) turn(look.yaw + (e.clientX - p.x) * s, look.pitch - (e.clientY - p.y) * s); p.x = e.clientX; p.y = e.clientY; };
  const put = (e, x = {}) => drag.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, t: 0, held: false, ...x });
  b.onpointerdown = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} btn = true; press(); put(e, { btn: true }); }; b.onpointermove = (e) => move(e, 1.5); b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => { drag.delete(e.pointerId); btn = false; }; b.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => { if (e.pointerType === 'mouse' && e.button === 2) { right = true; press(); } else { put(e, { mouse: e.pointerType === 'mouse' }); click = 0.25; if (rest && on && e.pointerType === 'mouse') { pin = [e.clientX, e.clientY]; mouse = null; poke(drag.get(e.pointerId)); } /* a click is a tap: it looks at what was clicked, although the view turns and other things come under the pointer */ } }; canvas.oncontextmenu = (e) => e.preventDefault();
  const onMove = (e) => { if (e.pointerType === 'mouse') { const p = drag.get(e.pointerId); if (p) p.far = Math.max(p.far, Math.hypot(e.clientX - p.x0, e.clientY - p.y0)); if (pin && Math.hypot(e.clientX - pin[0], e.clientY - pin[1]) <= PIN) return; pin = null; if (!btn) { mouse = [e.clientX, e.clientY]; steer = 1; } } else if (!drag.get(e.pointerId)?.btn) move(e, 1.9); };
  const onUp = (e) => { const p = drag.get(e.pointerId); drag.delete(e.pointerId); if (e.pointerType === 'mouse') right = false; else if (on && p && !p.btn && !p.held && p.far <= slip(p) && e.type === 'pointerup') { if (!rest) turn(...eye(p.x, p.y)); else if (!p.seen && !(p.t > TAP && rim(p))) poke(p); } }; // a tap looks where it tapped: on a palm that is a high five
  const onKey = (e) => { const d = e.type === 'keydown', o = e.target?.closest?.('button'), other = o && o !== b; if (d && (e.metaKey || e.ctrlKey || e.altKey)) return; // that is for the browser
    if (e.code === 'KeyF' || e.code === 'KeyE' || (!other && e.code === 'Space') || (o === b && e.code === 'Enter')) { if (d && (!on || (e.repeat && !key))) { if (on) e.preventDefault(); return; } if (d && !key) press(); key = d; } else if (e.code.startsWith('Arrow')) arrows[e.code] = d; else return; if (on) e.preventDefault(); };
  const off = () => { key = btn = right = false; tap = 0; pin = null; drag.clear(); for (const k in arrows) arrows[k] = false; };
  const all = [['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['keydown', onKey], ['keyup', onKey], ['blur', off]]; for (const [k, f] of all) addEventListener(k, f);

  // ---------- the camera ----------
  /** Which hand points. The tracker lets one of them lead until it goes down, and a hand round a mug never does, nor does that of a second child. Where two hands before the chest mean nothing (both: false), the one that travels takes over from the one that rests, and one that is too far away to belong to this face does not lead. */
  function leader(H, t) {
    const m = H.lead, o = m && H.all.find((n) => n !== m && n.up && t - n.at < 200), f = H.face; if (!o) return; const went = (n) => { const q = n.log.find((e) => t - e[0] < 700); return q ? Math.hypot(n.x - q[1], n.y - q[2]) * PALM / n.s : 0; }, own = (n) => !f || Math.abs(n.x - f.x) < 55 * f.s;
    if (own(o) !== own(m) ? own(o) : went(o) > 6 && went(o) > went(m) * 2.5) H.lead = o;
  }
  /** What the camera holds just now: hand up or not, and where it points. */
  function camera(t, dt) {
    const M = tr?.mover, H = M?.hands, live = tr?.state === 'on', face = live && t - M.head.at < 4000 ? M.head.place : null, head = M?.head; if (!live) { raise.reset(); down = false; return false; }
    const up = raise.see(t, H.all, face, both && H.both, head.ok ? head.nod : 0, H.at), hand = H.aiming; if (!both) leader(H, t); if (!up) down = true; let x = H.aim.x * 0.6, y = H.aim.y * 0.35 - 0.05, seen = hand;
    if (!hand && head.ok && t - raise.last > 600) { x = head.turn * 0.6; y = -0.1; seen = Math.abs(head.turn) > 0.02 || steer > 0.6; } // only a face: it steers
    aim.see(t, x, y, up, seen, dt); if (seen || up) { look.yaw = aim.x; look.pitch = aim.y; steer = 1; } return up;
  }
  /** A small picture of what is seen, without any video: your head, your hand, and the line above which it counts. */
  function mirror(t) {
    const g = me.getContext('2d'), w = me.width, h = me.height, M = tr?.mover, a = M?.hands.a || 1.333, k = Math.min(w / a, h), X = (x) => w / 2 + (x - a / 2) * k, Y = (y) => h - y * h, f = tr?.state === 'on' && t - M.head.at < 1500 ? M.head.place : null, up = raise.up; g.clearRect(0, 0, w, h); g.lineCap = 'round';
    const lineY = f ? f.y + ((raise.line && raise.faced ? raise.line : RAISE.least - raise.ease) + EYES) * f.s : raise.lineY; const where = asked > WHERE && !met; me.classList.toggle('where', where); me.classList.toggle('blind', !where && !f && !(tr?.state === 'on' && M.hands.all.some((m) => t - m.at < 1500))); /* it sees nothing: then it is not in the way */ if (lineY !== null) { g.strokeStyle = up ? '#2140ad' : '#17161c88'; g.lineWidth = 5; g.setLineDash([9, 11]); g.beginPath(); g.moveTo(12, Y(lineY)); g.lineTo(w - 12, Y(lineY)); g.stroke(); g.setLineDash([]); }
    g.strokeStyle = '#17161c'; g.lineWidth = 5; if (f) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(f.x), Y(f.y), Math.max(8, f.s * 10 * h), 0, 7); g.fill(); g.stroke(); }
    if (where && t % 1400 < 900) { const s = 1.05, x = cl(X((f?.x ?? a / 2) + 0.42), 40, w - 38); g.save(); g.translate(x - 32 * s, Math.max(2, Y(lineY ?? 0.6) - 62 * s)); g.scale(s, s); g.setLineDash([6, 6]); g.strokeStyle = '#2140ad'; g.lineWidth = 5; g.stroke((palm ||= new Path2D(PALM_LINE))); g.restore(); } /* nobody's hand to be seen: one belongs here, over the line beside the head */
    const lost = up && raise.why === 'hand' && t - raise.last > 150; if (lost) { g.fillStyle = '#2140ad'; g.beginPath(); g.arc(X((f?.x ?? a / 2) + 0.3 * (M.hands.lead?.side || 1)), 12, 13, 0, 7); g.fill(); g.stroke(); } /* out of the picture, and it still counts */
    if (tr?.state === 'on' && !lost) for (const m of M.hands.all) if (t - m.at < 400) { g.fillStyle = up && m.y > raise.lineY - 0.1 ? '#2140ad' : '#ffe9cc'; g.beginPath(); g.arc(X(m.x), Y(m.y), Math.max(9, Math.min(24, m.s * 0.6 * h)), 0, 7); g.fill(); g.stroke(); }
  }
  return {
    /** Which way of playing: 'camera' or 'fingers'. Fingers always work as well. Resolves with what it really became, never rejects. */
    async use(w) {
      way = w; const no = ++turnNo; if (w !== 'camera') { tr?.stop(); raise.reset(); return way; }
      try { const { Tracker } = await import('../tracking.js'); if (!tr) { tr = new Tracker(); tr.onHand = (e) => { if (e.m === 'jab') reach = 0.25; }; } if (no !== turnNo) return way; tr.play(true); raise.reset(); raise.ease = 0; aim.reset(); const ok = await tr.start(); if (no !== turnNo) return way; /* meanwhile the player chose something else */ if (!ok) way = 'fingers'; } catch { if (no !== turnNo) return way; way = 'fingers'; }
      if (way === 'fingers') tr?.stop(); return way;
    },
    /** The camera itself, on or off, without changing the way of playing. PROMISE of public/privacy.html, kept by main.js: it is on for a visit and at most 20 seconds after it, and never on a page that nobody looks at. */
    rest() { tr?.stop(); raise.reset(); down = false; again = 0; }, wake() { if (way === 'camera' && tr) { if (!tr.wanted) { tr.play(true); tr.start().catch(() => {}); } else tr.wake(); } },
    /** The camera said no: a crossed-out camera for a moment, and the button that is now the way to play bounces. */
    nocam() { const e = el('div', 'pg-nocam', NOCAM); e.setAttribute('role', 'status'); e.setAttribute('aria-label', 'No camera'); hud.append(e); shown = true; b.classList.add('here'); setTimeout(() => { e.remove(); b.classList.remove('here'); }, 2600); },
    /** 0 to 1 while a hand has to stay up, otherwise null. */
    progress(k) { b.style.setProperty('--k', k === null ? 0 : (k * 100).toFixed(1)); b.classList.toggle('round', k !== null && I.hand); },
    get way() { return way; }, get tracker() { return tr; }, raise,
    start() { on = true; b.hidden = false; look.yaw = 0; look.pitch = -0.1; steer = 0; mouse = pin = null; view = 0; again = 0; shown = met = false; asked = 0; kept = 9; aim.reset(); played = true; }, stop() { on = false; b.hidden = true; off(); this.hint(''); down = false; again = 0; },
    /** What a camera saw, or a test made up: { x, y: -1 to 1, up } or null for nobody. */
    feed(c) { fed = c; },
    /** '' | 'up' | 'down' | 'stay': teach it without a word. */
    hint(h) { if (h === hint) return; if (hint === 'up' && way === 'camera' && !I.hand && high > raise.b + RAISE.tried && ++trips > 1) { raise.help(high); trips = 0; } if (h === 'up') high = -99; hint = h; b.dataset.hint = way === 'camera' && h === 'up' && tr?.state === 'on' ? '' : h; /* with the camera nobody should come and touch the phone */ ghost.className = `pg-ghost ${way === 'camera' ? h : ''}`; },
    /** A finger that lay still was one raised hand, and that is over now, although it is still lying there: a thumb that only holds the phone must not keep a hand up for good. */
    lift() { for (const p of drag.values()) if (p.held) { p.held = false; p.done = true; } },
    /** Once per picture, before step(). The object is always the same one. */
    read(dt) {
      const t = performance.now(); let up = false;
      if (fed) { up = !!fed.up; if (!up) { look.yaw += (cl(fed.x, -1, 1) * 0.6 - look.yaw) * near(dt, 14); look.pitch += (cl(fed.y, -1, 1) * 0.35 - 0.05 - look.pitch) * near(dt, 14); } steer = 1; } else if (way === 'camera') { up = camera(t, dt); if (hint === 'up' && raise.h !== null && t - raise.last < 200) high = Math.max(high, raise.h); if (up) trips = 0; low = hint === 'stay' && !up && raise.h !== null && raise.h > raise.b + RAISE.tried && t - raise.last < 200 ? low + dt : 0; if (low > 0.7) { raise.help(raise.h); low = 0; } /* on the empty page it has to stay up: whoever holds it at the shoulder is holding it up */ if (on && tr?.trouble && tr.trouble !== told) { if (!sign || (!shown && sign())) { told = tr.trouble; this.nocam(); } } else if (tr?.state === 'on') told = ''; }
      kept += dt; if (up !== was) { if (kept < STEADY) up = was; else kept = 0; } if (up && !was) I.raises++; was = up;
      if (way === 'camera' && tr?.state === 'on') { met ||= up || tr.mover.hands.all.some((m) => t - m.at < 200); if (hint === 'up' && !met) asked += dt; else if (met) asked = 0; }
      const ax = (arrows.ArrowRight ? 1 : 0) - (arrows.ArrowLeft ? 1 : 0), ay = (arrows.ArrowUp ? 1 : 0) - (arrows.ArrowDown ? 1 : 0); if (ax || ay) { mouse = pin = null; turn(look.yaw + ax * dt * 1.1, look.pitch + ay * dt * 0.8); }
      for (const p of drag.values()) if (!p.btn) { p.t += dt; if (!rest) { if (p.t > STILL && (p.far <= 9 || p.mouse)) p.held = true; } else if (on && !p.held && p.far <= slip(p) && !rim(p)) { if (p.t > SLOW && !p.seen) poke(p); if (p.t > LAID && !p.done && p.at && rest(...p.at)) { p.held = true; I.raises++; } } } let lies = false; for (const p of drag.values()) if (p.held) lies = true;
      view += (look.yaw * (I.hand ? 0.9 : 0.55) - view) * near(dt, 9); if (mouse && steer > 0) { const [y, p] = eye(...mouse), s = steer; turn(y, p); steer = s; }
      steer = Math.max(0, steer - dt / (touch ? 2.5 : 12)); click = Math.max(0, click - dt); tap = Math.max(0, tap - dt); reach = Math.max(0, reach - dt);
      I.look = steer > 0 ? look : null; I.hand = on && (key || btn || right || lies || tap > 0 || up); I.shoot = click > 0; I.clap = reach > 0; b.classList.toggle('on', I.hand);
      if (way === 'camera') { me.hidden = !on && !played; if (t - drew > 66) { drew = t; mirror(t); } if (played && !on) { again = down && up ? again + dt : 0; const go = again > 0.7 && document.querySelector('#front:not(.soon) #go'); if (go) { again = 0; down = false; go.click(); } } } else me.hidden = true; // hand up on the last picture: once more
      if (note) { const s = `${I.clap ? 'HIGH FIVE' : I.hand ? 'HAND' : I.look ? 'POINT' : '-'}${raise.h === null ? '' : ` ${Math.round(raise.h)}/${Math.round(raise.line)}`}`; if (note.textContent !== s) note.textContent = s; } return I;
    },
    /** The rules move the eyes while nobody steers: begin again from there. */
    sync(yaw, pitch) { if (!I.look) { look.yaw = yaw; look.pitch = pitch; } },
    dispose() { for (const [k, f] of all) removeEventListener(k, f); tr?.stop(); b.remove(); ghost.remove(); me.remove(); note?.remove(); },
  };
}
