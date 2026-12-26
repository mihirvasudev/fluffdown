// The circle: four paper corners and a dot. They jump round whoever you point at, turn into a star on a glowing spot, punch in when you hit and burst when he goes pop. Under them hangs a coin with what is in your hand, and the coin is also who tells you things.
// Aiming itself is not here (findTarget, magnet and AIM decide that). This file only shows it, for touch, mouse, hand and head alike, in Zombies, Blast and the practice.
//
// For the other parts:  g.aim.say('bees', { icon: '<svg…>', col: '#ffc91f', secs: 8, count: true })   the coin turns over and shows it; count: its rim runs down. g.aim.quiet('bees') ends it early.
//                       o.guard = 'shut' (shots knock on him: grey, and the corners bounce off) or 'open' (now it hurts twice: gold, and they hop), undefined again when it is over.
//                       o.point = { x, y, z, r }  the one place that counts just now (a wheel, a loudspeaker): the star sits there while you point at him.
import { pane } from './gentle.js';
import { GUNS } from '../shared/fair.js';
import { FLOW_AT, FLOW_GAP, SWEET } from '../shared/arena.js';
import { first } from './arenahooks.js';
import { Marks, cut } from './arenaaimgl.js';
import './arenaaim.css';

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), S = Math.sin, TAU = Math.PI * 2;
/** rest: half the size with nobody there, head: the same when only the head aims. pad: air round a monster. least: never smaller. stay: seconds with one before the corners may jump to the next, keep: seconds they wait for one who is gone. sum: seconds without a hit until the number flies off. row: from here on the row of hits is shown. bite: seconds the golden bite lasts with a thumb or a mouse, never less than this part of the biscuit; a hand that has to come down and up again gets all the referee allows. */
export const LOOK = { rest: 21, head: 31, pad: 7, least: 17, stay: 0.14, keep: 0.1, sum: 0.6, row: 3, bite: 0.22, part: 0.2 };
/** Only here the row of hits makes a jump: the first three are where every hit really begins to hurt more (FLOW in shared/arena.js), the last two are for the glory. */
export const steps = () => [...FLOW_AT.slice(1), 50, 100];
export const stepOf = (n) => { let l = 0; for (const s of ST ||= steps()) if (n >= s) l++; return l; }; let ST = null;
/** From where to where the golden bite goes, as parts of the whole reload. Always inside what the referee takes, so whoever hits it has it. */
export function bite(secs, hand) { const all = SWEET[1] - SWEET[0], w = hand ? all : Math.min(all, Math.max(LOOK.part, LOOK.bite / secs)), m = (SWEET[0] + SWEET[1]) / 2; return [m - w / 2, m + w / 2]; }
/** Whoever is about to strike and stands where you cannot see him. a: how far round from where you look (0 ahead, + left), half: how much you see to each side, k: his kind, d: metres to you, friend: metres to the other one. */
export const sneaks = (a, half, k, d, friend) => Math.abs(a) > half * 0.92 && (k.spit ? d < 14 && d < friend + 1 : d < k.reach + 1.4);
const COL = ['#a6e85c', '#ff9a3d', '#5fd0e0', '#efeaff', '#8dfc6a', '#ff7ab8', '#ff8a7a', '#b99aff', '#a8e9ff', '#a8e9ff', '#cfeaff', '#ffd23f'], PAPER = '#fff1d6', SUN = '#ffc91f', GREY = '#a79bb5', SORE = '#ff8a7a';
const I = 'stroke="#1a1220" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"', svg = (p, v = '0 0 40 40') => `<svg viewBox="${v}" aria-hidden="true">${p}</svg>`;
const star = (r, q, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, l = i % 2 ? q : r; return `${(20 + S(a) * l).toFixed(1)} ${(20 - Math.cos(a) * l).toFixed(1)}`; }).join('L');
/** What is in your hand, one small picture each, in the order of GUNS, and what it does when you shoot. */
const ME = [
  ['pop', `<path d="M13 9h14l-2 11 3 11H12l3-11z" fill="#d9a05c" ${I}/><path d="M15 20h10" ${I}/>`],
  ['rise', `<circle cx="20" cy="20" r="13" fill="#7fdcff" ${I}/><path d="M13 18c1-4 3-5 6-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`],
  ['wob', `<path d="M8 21h24c0 8-5 12-12 12S8 29 8 21z" fill="#fff6e4" ${I}/><path d="M7 21c0-6 5-5 7-9 2 3 4-6 8-5 4 0 2 5 6 6 4 0 5 4 5 8z" fill="#ffe14a" ${I}/>`],
  ['spin', `<path d="M${star(16, 6, 4)}z" fill="#7dff5a" ${I}/>`],
  ['hop', `<path d="M7 20h26v13H7z" fill="#fff1d6" ${I}/><path d="M7 19c0-6 26-6 26 0v5c-3 4-5 0-7 0s-3 5-6 5-3-5-6-5-5 3-7 0z" fill="#ff8fb8" ${I}/><circle class="up" cx="20" cy="10" r="5" fill="#f4402c" ${I}/>`],
  ['spin', `<path d="M5 30a15 15 0 0 1 30 0h-9a6 6 0 0 0-12 0z" fill="#ff5a6a" ${I}/><path d="M9.500 29a10.500 10.500 0 0 1 21 0" fill="none" stroke="#ffe14a" stroke-width="3.500"/><path d="M12.500 29a7.500 7.500 0 0 1 15 0" fill="none" stroke="#4fd0ff" stroke-width="3"/>`],
  ['drip', `<path class="up" d="M20 5c5 8 10 12 10 19a10 10 0 0 1-20 0c0-7 5-11 10-19z" fill="#8bf05a" ${I}/>`],
  ['fly', `<path d="M8 23c0 7 6 10 13 10s13-4 12-11c-3 2-6 1-8-1 3-3 3-12-5-12-7 0-8 6-6 11-3 1-6 1-6 3z" fill="#ffd21f" ${I}/><path d="M12 15l-8 2 8 3z" fill="#ff8a1f" ${I}/><circle cx="18" cy="14.500" r="2" fill="#1a1220"/>`],
  ['wob', `<path d="M8 32c-1-13 3-22 12-22s13 9 12 22z" fill="#ff6a9a" ${I}/><path d="M15 21v2M25 21v2M17 27c2 2 4 2 6 0" fill="none" ${I}/>`],
  ['pop', `<circle cx="20" cy="20" r="13" fill="#ff7a2e" ${I}/><path d="M9 14c8 5 14 5 22 0" fill="none" stroke="#fff1d6" stroke-width="4"/>`],
  ['spin', `<path d="M${star(17, 8)}z" fill="#b48bff" ${I}/>`],
  ['wob', `<circle cx="20" cy="27" r="9" fill="#fff" ${I}/><circle cx="20" cy="13" r="7" fill="#fff" ${I}/><path d="M20 13l7 2-7 1z" fill="#ff8a1f"/><circle cx="17.500" cy="11" r="1.500"/><circle cx="22.500" cy="11" r="1.500"/>`],
];
/** The same movements as numbers: [across, down, turned, wide, high] at even steps. */
const MOVES = {
  pop: [[0, 0, 0, 1, 1], [0, -11, -1.2, 1, 1], [0, -3, -3.5, 1, 1], [0, 0, -TAU, 1, 1]], rise: [[0, 0, 0, 1, 1], [0, -7, 0, 1.2, 0.9], [0, 0, 0, 1, 1]], wob: [[0, 0, 0, 1, 1], [0, 0, 0, 1.3, 0.7], [0, 0, 0, 0.85, 1.2], [0, 0, 0, 1, 1]], spin: [[0, 0, 0, 1, 1], [0, 0, Math.PI, 1.2, 1.2], [0, 0, TAU, 1, 1]],
  drip: [[0, 0, 0, 1, 1], [0, 9, 0, 0.6, 1.2], [0, -4, 0, 0.4, 0.4], [0, 0, 0, 1, 1]], hop: [[0, 0, 0, 1, 1], [0, -14, 0, 1, 1], [0, 0, 0, 1, 1]], fly: Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [-S(a) * 46, -46 + Math.cos(a) * 46, 0, i > 2 && i < 10 ? -1 : 1, 1]; }),
}, SECS = { fly: 620, pop: 380 }, FLIP = [[0, 0, 0, 1, 1], [0, -5, 0, 0, 1], [0, 0, 0, 1.35, 1.35], [0, 0, 0, 1, 1]], NICE = [[0, 0, 0, 0.5, 0.5], [0, 0, 0.8, 1.15, 1.15], [0, 0, 1.6, 0.6, 0.6]];
const pose = (l, u, o) => { const x = Math.min(0.9999, Math.max(0, u)) * (l.length - 1), i = x | 0, f = x - i, a = l[i], b = l[i + 1]; for (let k = 0; k < 5; k++) o[k] = a[k] + (b[k] - a[k]) * f; return o; }, still = (o) => { o[0] = o[1] = o[2] = 0; o[3] = o[4] = 1; return o; };
/** What the coin can say by itself: how important, its colour, how long. The higher one comes first. */
const SAY = { magic: [1, '#ff9a3d', 2.6], hurt: [3, '#ff8a7a', 1e9], friend: [4, '#6fe8c0', 1e9] };
const HAND = '<path d="M14 36V24l-7-3c-3-2-1-6 2-5l7 2V7c0-5 7-5 7 0v9c6 0 11 1 11 7 0 6-2 9-4 13z" fill="#fff6e4" ' + I + '/>';

const WAVE = '<path d="M10 23V11c0-4 5-4 5 0V8c0-4 5-4 5 0v0c0-4 5-4 5 0v4c0-4 5-4 5 0v13c0 7-4 11-10 11-5 0-8-3-10-7l-5-7c-2-3 2-6 5-3z" fill="#fff6e4" ' + I + '/>';

/** Everything that is drawn, by name, on one sheet (arenaaimgl.js). White takes the colour it is given. */
const ring = (w, col, d = '') => `<circle cx="50" cy="50" r="36" fill="none" stroke="${col}" stroke-width="${w}" ${d}/>`;
cut({
  bis: [0, 0, 4, 4, [0, 0, 100, 100], `${ring(26, '#1a1220')}${ring(19, '#e3a558')}<circle cx="50" cy="50" r="44" fill="none" stroke="#c98338" stroke-width="3.5" pathLength="60" stroke-dasharray="1.2 1.3"/><g fill="#7a4526">${[20, 62, 112, 285, 325].map((a) => `<circle cx="${(50 + S(a / 57.3) * 36).toFixed(1)}" cy="${(50 - Math.cos(a / 57.3) * 36).toFixed(1)}" r="4"/>`).join('')}</g>`],
  gem: [4, 0, 4, 4, [0, 0, 100, 100], ring(19, '#fff')], gemok: [8, 0, 4, 4, [0, 0, 100, 100], ring(27, '#fff')], corner: [12, 0, 2, 2, [-2, -2, 32, 32], `<path d="M3 4L25 3 24 11 11 11 11 24 3 25z" fill="#fff" ${I}/>`], dot: [14, 0, 2, 2, [-10, -10, 20, 20], '<circle r="7" fill="#fff" stroke="#1a1220" stroke-width="3"/>'],
  wish: [12, 2, 2, 2, [0, 0, 40, 40], `<path d="M${star(17, 8)}z" fill="${SUN}" ${I}/>`], nice: [14, 2, 2, 2, [-1, -1, 42, 42], `<path d="M${star(18, 7, 4)}z" fill="#fff6b0" ${I}/>`], jaws: [0, 4, 3, 2, [-3, -3, 76, 50], `<path d="M3 23C16 2 54 2 67 23L60 38 50 21 35 41 20 21 10 38z" fill="#fff" ${I}/>`],
  coin: [3, 4, 2, 2, [-1, -1, 44, 44], '<circle cx="21" cy="21" r="20" fill="#fff" stroke="#1a1220" stroke-width="2"/><circle cx="21" cy="21" r="17.9" fill="none" stroke="#1a1220" stroke-width="7.3"/>'], rim: [5, 4, 2, 2, [-1, -1, 44, 44], '<circle cx="21" cy="21" r="17.9" fill="none" stroke="#fff" stroke-width="3.7"/>'], tri: [7, 4, 2, 2, [0, 0, 20, 20], `<path d="M10 4L17 16H3z" fill="#fff" ${I}/>`],
  white: [9, 4, 1, 1, [0, 0, 10, 10], '<path d="M0 0h10v10H0z" fill="#fff"/>'], ink: [15, 4, 1, 1, [0, 0, 10, 10], '<path d="M0 0h10v10H0z" fill="#1a1220"/>'], hand: [11, 4, 2, 2, [0, 0, 40, 40], HAND], up: [13, 4, 2, 2, [0, 0, 40, 40], /<circle class="up"[^>]*>/.exec(ME[4][1])[0]],
  ...Object.fromEntries(ME.map(([, p], i) => [`g${i}`, [i * 1.25, 6, 1.25, 1.25, [-1, -1, 42, 42], p.replace(/<circle class="up"[^>]*>/, '')]])),
});
const NONE = { start() {}, add() {}, corner() {}, end() {}, icon() {}, dispose() {} }, FS = [1.25, 1.4, 1.6, 1.9, 2.2, 2.2], ROW = [PAPER, SUN, '#ffa24a', '#ff7ac8', '#8dfcff', '#8dfcff'], EMB = ME.map((_, i) => `g${i}`), REM = 17;

/** Where somebody stands on the screen: the middle and half the width and height, in points. false: not in the picture. w, h: the page. */
export function frame(cam, x, y, z, r, H, w, h, out) {
  const e = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, at = (Y) => -(e[2] * x + e[6] * Y + e[10] * z + e[14]), d0 = at(y), d1 = at(y + H); if (d0 < 0.3 || d1 < 0.3) return false;
  const X = (Y, d) => (1 + (e[0] * x + e[4] * Y + e[8] * z + e[12]) * p[0] / d) / 2 * w, Yy = (Y, d) => (1 - (e[1] * x + e[5] * Y + e[9] * z + e[13]) * p[5] / d) / 2 * h, wide = r * p[0] / ((d0 + d1) / 2) / 2 * w, xa = X(y, d0), xb = X(y + H, d1);
  const l = Math.max(12, Math.min(xa, xb) - wide), R = Math.min(w - 12, Math.max(xa, xb) + wide), t = Math.max(h * 0.1, Yy(y + H, d1)), b = Math.min(h * 0.86, Yy(y, d0)); if (R - l < 4 || b - t < 4) return false;
  out.x = (l + R) / 2; out.y = (t + b) / 2; out.w = (R - l) / 2; out.h = (b - t) / 2; return true;
}

export class Aim {
  constructor(g) {
    this.g = g; const $ = g.$, box = this.box = document.createElement('div'); box.className = 'aim'; $.x.textContent = '';
    box.innerHTML = '<b class="am-yum">Yum!</b><b class="am-sum"></b><b class="am-sum"></b><b class="am-row"></b>'; $.x.append(box); /* words are of the page, everything else is drawn in the world */
    this.m = g.W.qs ? new Marks(g.W) : NONE; this.yum = box.querySelector('.am-yum'); this.row = box.querySelector('.am-row'); this.near = [0, 1, 2].map(() => ({ a: 0, u: 0 })); this.nearN = 0; this.lim = [...SWEET]; this.ps = [0, 0, 0, 1, 1]; this.pf = [0, 0, 0, 1, 1]; this.floor = 1e9; this.floorT = this.flipT = this.moveT = -9; this.dn = this.bs = 0;
    this.sums = [...box.querySelectorAll('.am-sum')].map((d) => ({ d, m: null, v: 0, t: -9, p: 0, side: 1, live: false })); this.sumN = 0;
    this.to = { x: 0, y: 0, w: 0, h: 0 }; this.off = new Float64Array(5); this.vel = new Float64Array(5); this.now = new Float64Array(5); this.set = new Float64Array(5); this.o = null; this.oT = this.lostT = -9; this.in = this.out = 0; this.talks = []; this.dom = {}; this.T0 = -9; this.shot = g.shotT; this.was = 0;
    /* the page's own ring, cross and numbers are not drawn any more: whatever it still writes goes nowhere, and what it reports comes here */ $.ammo = $.chg = $.hm = $.run = document.createElement('i'); g.hitMark = (l) => this.hit(l); g.num = (...a) => this.num(...a);
  }
  put(k, v, f) { if (this.dom[k] === v) return; this.dom[k] = v; f(v); }
  /** Something to tell. The coin turns over and shows it; the most important one wins. See the top of this file. */
  say(kind, { icon, col, secs, count = false, weight } = {}) {
    const B = SAY[kind] || [2, SUN, 3], T = this.g.T, t = this.talks.find((q) => q.kind === kind) || (this.talks.push({ kind }), this.talks.at(-1)); Object.assign(t, { icon: icon ?? this.icon(kind), col: col || B[1], w: weight ?? B[0], from: T, secs: secs ?? B[2], count, n: (t.n || 0) + 1 }); this.talks.sort((a, b) => b.w - a.w);
  }
  quiet(kind) { const i = this.talks.findIndex((q) => q.kind === kind); if (i >= 0) this.talks.splice(i, 1); }
  icon(kind) { const $ = this.g.$; return kind === 'magic' ? $.mi.innerHTML : kind === 'hurt' ? $.hearts.firstElementChild?.outerHTML || '' : kind === 'friend' ? svg(WAVE) : ''; }
  /** 1 a hit, 2 a good one, 3 that was the end of him. */
  hit(l) { const s = this.o?.guard === 'shut'; if (l > 2) { this.out = 1; this.in = 0; for (const n of this.sums) if (n.live) this.away(n); } else { this.in = Math.min(1, this.in + (l > 1 ? 0.75 : 0.5)); this.knock = s; if (l > 1 && this.g.T > (this.niceT || 0)) { this.niceT = this.g.T + 0.36; } } }
  /** All hits on one and the same add up into one number beside the circle. It flies off when it is finished. */
  num(m, x, y, z, v, cls) {
    if (first('hush', this.g, '', 'num', 0)) return; const T = this.g.T; let n = this.sums[this.sumN]; if (!n.live || n.m !== m) { if (n.live) this.away(n); n = this.sums[this.sumN = 1 - this.sumN]; if (n.live) this.away(n); n.d.getAnimations?.().forEach((a) => a.cancel()); n.live = true; n.m = m; n.v = 0; n.s = -1; n.side = (this.g.cross.x + 1) / 2 * pane.w > pane.w - 118 ? -1 : 1; }
    n.v += v; n.t = T; n.p = 1; n.d.textContent = Math.round(n.v); n.d.className = `am-sum on ${cls || ''}`;
  }
  away(n) { n.live = false; n.m = null; const s = n.side, y = this.g.W.calm ? 10 : 34; n.d.animate?.([{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: `${s * 30}px ${-y}px`, offset: 0.4 }, { opacity: 0, translate: `${s * 74}px ${-y * 0.5}px` }], { duration: 460, easing: 'ease-out' }); n.d.className = 'am-sum'; }
  /** Was that tap in the golden bite? u: how far the hand has run. */
  bite(u) { return u >= this.lim[0] && u <= this.lim[1]; }
  /** The golden bite was hit. */
  sweet() { const c = this.g.W.calm; this.yum.animate?.([{ opacity: 1, transform: 'scale(.5) rotate(9deg)' }, { opacity: 1, transform: `scale(${c ? 1 : 1.25}) rotate(-6deg)`, offset: 0.2 }, { opacity: 1, transform: 'scale(1) rotate(-6deg)', offset: 0.75 }, { opacity: 0, transform: 'scale(1) translateY(-14px) rotate(-6deg)' }], { duration: 850 }); this.out = Math.max(this.out, 0.7); }
  /** Whom the corners hold: the one under the dot, but never a new one every moment. */
  hold(T) { const g = this.g, m = g.me.state === 2 || g.over ? null : g.tgt.m, o = this.o; if (m) this.lostT = T; if (m === o) return o; if (m ? !o || T - this.oT > LOOK.stay || g.mon.get(o.id) !== o : T - this.lostT > LOOK.keep || g.mon.get(o.id) !== o && o !== g.you) { this.o = m; this.oT = T; return m; } return o; }
  /** The place that counts, if he has one and you point at it. */
  spot(o, on) { const g = this.g; if (o.point) return o.point; if (!on || !o.spots?.length) return null; let b = null, bd = 1e9; const t = g.tgt; for (const k of o.spots) { const w = g.weakAt(o, k), d = Math.hypot(w.x - t.x, w.y - t.y, w.z - t.z); if (w.seen && d < bd) { bd = d; b = this.sp ||= { x: 0, y: 0, z: 0, r: 0 }; b.x = w.x; b.y = w.y; b.z = w.z; b.r = w.r; } } return b; }
  step(dt) {
    const g = this.g, T = g.T, calm = !!g.W.calm, to = this.to, p = g.me, gi = p.guns[p.cur][0], gun = GUNS[gi], cam = g.W.cam, head = g.handOn && (!g.handUp || g.lent); dt = Math.min(dt, 0.034);
    // ---- the corners ----
    if (!this.tied && g.off) { this.tied = true; g.off.push(() => this.m.dispose()); } this.room(T);
    const o = this.hold(T); if (g.tgt.m === o && o) { if (g.tgt.part === 3) this.weakT = T; if (g.tgt.part === 1) this.headT = T; } const foe = o === g.you; let turn = 0, on = 0, R = head ? LOOK.head : LOOK.rest;
    if (o) {
      const s = foe ? 1 : o.size * g.sizeOf(), low = !foe && (o.fall || 0) > 0.5, w = foe ? null : this.spot(o, T - (this.weakT ?? -9) < 0.15), k = !foe && this.o.k, H = foe ? 1.85 : k.h * s * (low ? 0.4 : 1), r = foe ? 0.42 : k.r * s * (low ? 1.7 : 1), x = foe ? o.tr.x : o.vx, z = foe ? o.tr.z : o.vz;
      if (w && frame(cam, w.x, w.y - w.r, w.z, w.r, w.r * 2, pane.w, pane.h, to)) { on = 2; to.w = to.h = cl(Math.max(to.w, to.h) + 2, 17, 54); turn = Math.PI / 4; } else if (frame(cam, x, foe ? 0 : o.y || 0, z, r, H, pane.w, pane.h, to)) { on = 1; to.w = Math.max(LOOK.least, to.w + LOOK.pad); to.h = Math.max(LOOK.least, to.h + LOOK.pad); }
    }
    const low_ = this.floor, top_ = to.y - to.h; if (on && to.y + to.h > low_ && top_ < low_ - 40) { to.h = (low_ - top_) / 2; to.y = top_ + to.h; }
    const cx = g.cx_ ?? 0, cy = g.cy_ ?? 0; if (!on) { to.x = cx; to.y = cy; to.w = to.h = R; } const N = this.now, D = this.off, U = this.vel, S5 = this.set, key = on * 1e6 + (o ? (o.id ?? -1) + 2 : 0); S5[0] = to.x - cx; S5[1] = to.y - cy; S5[2] = to.w; S5[3] = to.h; S5[4] = turn;
    if (key !== this.key) { if (this.key !== undefined) for (let i = 0; i < 5; i++) D[i] = N[i] - S5[i]; if (on === 2 && this.on !== 2 && T > (this.clickT || 0)) { this.clickT = T + 0.7; g.app.audio.toy?.('plip', { vol: 0.45, semi: 9 }); } this.key = key; } this.on = on;
    const K = calm ? 200 : head ? 260 : 520, C = calm ? 29 : head ? 26 : 27; for (let i = 0; i < 5; i++) { U[i] += (-K * D[i] - C * U[i]) * dt; D[i] += U[i] * dt; N[i] = S5[i] + D[i]; }
    this.in = Math.max(0, this.in - dt * 6.5); this.out = Math.max(0, this.out - dt * 3.2); const a = calm ? 0.45 : 1, open = !!o && o.guard === 'open', shut = !!o && o.guard === 'shut', gulp = this.in * (this.knock ? 0.14 : -0.17) * a, burst = S(Math.min(1, this.out) * Math.PI) * Math.min(0.7, 24 / Math.max(9, N[2])) * a, hop = open && !calm ? Math.abs(S(T * 7)) * 0.07 : 0, w = Math.max(9, N[2]) * (1 + gulp + burst + hop), h = Math.max(9, N[3]) * (1 + gulp + burst + hop), ang = N[4] + burst * 0.5, sn = S(ang), cs = Math.cos(ang), pt = cl(N[4] / (Math.PI / 4), 0, 1), size = on === 2 ? 1.2 : on ? cl(Math.min(w, h) / 34, 0.62, 1.15) : head ? 0.85 : 0.68;
    const sore = p.state === 1 || (p.state === 0 && p.hp < p.max * 0.4), col = shut ? GREY : on === 2 || open || g.gold > 0 || (on && T - (this.headT ?? -9) < 0.22) ? SUN : foe ? '#ff9ad0' : on ? o.k.col || COL[o.kind] || '#ffb3e6' : sore ? SORE : PAPER; if (T > (this.colT || 0) || on !== this.colOn) { if (this.col !== col) this.colT = T + 0.25; this.colOn = on; this.col = col; } this.put('big', head ? 1 : 0, (v) => this.box.classList.toggle('far', !!v));
    const M = this.m, far = head ? 1 : 0, seen = p.state !== 2 && !g.over && !(g.train && g.root?.closest?.('.ts-look,.ts-walk')), P = this.ps, gold = g.gold > 0; M.start(); if (seen) M.add('dot', cx, cy, on ? 0.8 : far ? 1.2 : 1, 0, 1, 1, gold || on === 2 ? SUN : on ? this.col : PAPER, 1, 0, 0);
    // ---- the wish in the middle: it grows while the star or the surprise fills up ----
    const c = Math.max(g.chg || 0, g.glowV || 0), full = !!g.wow || c >= 1; if (seen && c >= 0.04) M.add('wish', cx, cy, 1.1 * (0.25 + c * 0.75), (full && !calm ? S(T * 6) * 0.244 : 0) + c * 1.257, 1, 1, '#ffffff');
    // ---- the biscuit ----
    /* an offer, a choice or the name of a big one needs the room under the circle: no counter and no coin there, and the biscuit goes above it */ const card = !!(g.$.ask?.classList.contains('on') || g.root?.classList?.contains('picking') || (g.$.card?.classList.contains('on') && g.$.card.classList.contains('boss'))); this.box.classList.toggle('am-off', card);
    const re = g.reT > 0, u = re ? 1 - g.reT / g.reN : 0; this.put('re', re ? (g.tried ? 2 : 1) : 0, (v) => { this.box.dataset.re = v; }); this.put('dn', on === 2 && Math.abs(S5[0]) < S5[2] + 24 && S5[1] + S5[3] > 24 && S5[1] - S5[3] < 90 ? Math.round(cl(S5[1] + S5[3] - 28, 0, 110) / 8) * 8 : 0, (v) => { this.row.style.translate = this.yum.style.translate = `0 ${v}px`; }); this.dn += (this.dom.dn - this.dn) * Math.min(1, dt * 18); this.bs = re ? Math.min(1, this.bs + dt * 6) : 0;
    if (re) { this.put('gem', g.reN * 2 + (g.inp === 'hand' ? 1e3 : 0), () => { this.lim = bite(g.reN, g.inp === 'hand'); }); const ok = !g.tried && this.bite(u), A = u * TAU, k = 0.76 * (far ? 1.2 : 1) * (0.6 + 0.4 * this.bs), y = card ? cy - (far ? 92 : 76) : cy + (far ? 92 : 76) + this.dn; if (seen) { M.add('bis', cx, y, k, 0, 1, 1, '#ffffff', 1, 50, 50); M.add(ok ? 'gemok' : 'gem', cx, y, k, 0, 1, 1, g.tried ? '#c98338' : ok ? '#ffe66a' : SUN, 1, 50, 50, this.lim[0], this.lim[1]); M.add('hand', cx + S(A) * 39.5 * k, y - Math.cos(A) * 39.5 * k, k * (ok ? 1.3 : 1.05), 0, 1, 1, '#ffffff', 1, 17.5, 12); } }
    // ---- the coin ----
    this.tell(T, p, g); const say = this.talks[0], face = say ? `${say.kind}${say.n}` : `g${gi}`; this.put('face', face, () => { if (this.faced) this.flipT = T; this.faced = true; if (say) M.icon(say.icon); });
    const left = say?.count ? cl(1 - (T - say.from) / say.secs, 0, 1) : re ? u : p.fx & 16 ? 1 : cl(g.ammo / gun.mag, 0, 1), few = !re && !say?.count && left <= 0.25 && !(p.fx & 16); this.put('rim', Math.round(left * 50), () => {});
    if (g.shotT !== this.shot) { this.shot = g.shotT; if (!say && !calm && T >= this.moveT + this.moveS) { const m = ME[gi]?.[0] || 'pop'; this.moveT = T; this.moveS = (SECS[m] || 300) / 1000; this.move = MOVES[m]; } }
    if (seen && !re && !card) {
      const f = calm || T - this.flipT > 0.33 ? still(P) : pose(FLIP, (T - this.flipT) / 0.33, P), y = cy + 65 + far * 14 + this.dn + f[1], fx = f[3], fy = f[4]; M.add('coin', cx, y, 1, 0, fx, fy, say ? say.col : PAPER, 1, 21, 21); M.add('rim', cx, y, 1, 0, fx, fy, gold ? SUN : few ? '#ff7a6a' : PAPER, 1, 21, 21, 0, Math.round(left * 50) / 50);
      const q = this.move && !say && T < this.moveT + this.moveS ? pose(this.move, (T - this.moveT) / this.moveS, this.pf) : still(this.pf), beat = say && !calm && (say.kind === 'hurt' || say.kind === 'friend') ? 1 + 0.4 * Math.max(0, S(T % 0.8 / 0.5 * Math.PI)) * (T % 0.8 < 0.5 ? 1 : 0) : 1, tilt = few && !calm && !say ? 0.157 * Math.sign(S(T * TAU)) : 0, hop4 = gi === 4 && !say;
      M.add(say ? 'say' : EMB[gi] || EMB[0], cx + (hop4 ? 0 : q[0]), y + (hop4 ? 0 : q[1]), 0.75 * beat, tilt + (hop4 ? 0 : q[2]), fx * (hop4 ? 1 : q[3]), fy * (hop4 ? 1 : q[4]), '#ffffff'); if (hop4) M.add('up', cx, y + q[1], 0.75, tilt, fx, fy, '#ffffff');
    }
    // ---- the numbers ----
    for (const n of this.sums) if (n.live) { if (T - n.t > LOOK.sum) { this.away(n); continue; } n.p = Math.max(0, n.p - dt * 7); const s = (Math.min(1.35, 0.85 + n.v / 900) * (1 + n.p * 0.18 * a)).toFixed(2); if (s !== n.s) { n.s = s; n.d.style.transform = `translate(${n.side > 0 ? 40 : -40}px,-34px) translate(${n.side > 0 ? 0 : -100}%,-50%) scale(${s})`; } }
    const run = g.run && T - (g.runT || -9) <= FLOW_GAP && g.run >= LOOK.row ? g.run : 0; this.put('row', run, (v) => {
      const l = stepOf(v); const up = v && l > (this.was || 0), lost = !v && this.was > 0, R = this.row; this.was = v ? l : 0; R.classList.toggle('on', !!v); if (v) { R.textContent = `x${v}`; R.dataset.l = l; }
      if (up) R.animate?.([{ scale: '1' }, { scale: calm ? '1.15' : '1.9', rotate: '-9deg' }, { scale: '.9', rotate: '3deg' }, { scale: '1', rotate: '0deg' }], 420); else if (lost) R.animate?.([{ opacity: 1, filter: 'grayscale(1)', rotate: '0deg', transform: 'none' }, { opacity: 0, filter: 'grayscale(1)', rotate: calm ? '0deg' : '-28deg', transform: `translateY(${calm ? 8 : 46}px)` }], { duration: 420, easing: 'ease-in' }); // it was worth something: one sees it fall
    }); this.put('rs', cx < 92 ? 1 : 0, (v) => this.row.classList.toggle('flip', !!v));
    if (run && seen && !card) { /* how much more a hit is worth, and how long it still counts */
      const l = this.was, fs = FS[l] * REM, w = (run > 99 ? 4 : run > 9 ? 3 : 2) * fs * 0.6, side = this.dom.rs ? 1 : -1, e = cx + side * (re ? 41 : 27), x0 = side < 0 ? e - w : e, y = cy + 54 + far * 12 + this.dn, t = cl(1 - (T - g.runT) / FLOW_GAP, 0, 1); for (let i = 0; i < Math.min(3, l); i++) M.add('tri', e + side * (7 + i * 13), y - 6, 0.85, 0, 1, 1, SUN, 1, 10, 10);
      M.add('ink', x0 - 2.5, y + fs + 4, 0.1, 0, w + 5, 11, '#ffffff', 1, 0, 5); if (t > 0) M.add('white', x0, y + fs + 4, 0.1, 0, w * t, 6, ROW[l], 1, 0, 5);
    }
    if (seen) {
      if (this.niceT && T < this.niceT - 0.1) { const u = 1 - (this.niceT - 0.1 - T) / 0.26, q = pose(NICE, u, P); M.add('nice', cx, cy, 0.9 * q[3], q[2], 1, 1, '#ffffff', u < 0.5 ? 1 : 2 - 2 * u); }
      for (let i = 0; i < 4; i++) { const sx = i === 0 || i === 3 ? -1 : 1, sy = i < 2 ? -1 : 1, X = sx * w, Y = sy * h, d = i * Math.PI / 2 + ang, k = size, l = 1 + pt * 0.75, b = 1 - pt * 0.22; M.corner(cx + N[0] + X * cs - Y * sn, cy + N[1] + X * sn + Y * cs, d + Math.PI / 4, k * l, k * b, this.col); }
    }
    this.danger(T, p, g, calm, cx, cy, seen); M.end();
  }
  /** Somebody at your side or behind you lifts his arm: a claw on that side of the circle, and it closes in until he strikes. Turn round, duck or walk away before it is there. */
  danger(T, p, g, calm, cx, cy, seen) {
    const L = this.near, half = Math.atan(Math.tan(g.W.cam.fov * Math.PI / 360) * g.W.cam.aspect); let n = 0; if (!p.state && !g.over) for (const o of g.mon.values()) {
      if (o.st !== 1) { o.windT = 0; continue; } o.windT ||= T; if (n > 2) continue; const dx = o.vx - p.x, dz = o.vz - p.z, a = Math.atan2(-dx, -dz) - p.yaw, w = Math.atan2(S(a), Math.cos(a)), f = g.you.state ? 1e9 : Math.hypot(o.vx - g.you.tr.x, o.vz - g.you.tr.z); if (!sneaks(w, half, o.k, Math.hypot(dx, dz), f)) continue; const q = L[n++]; q.a = w; q.u = cl((T - o.windT) / Math.max(0.25, o.k.wind || 0.5), 0, 1);
    }
    /* one sign for one side: the arrow of the page makes room for the claw */ const A = g.$.arrows; if (A?.length && (n || this.hid)) { this.hid = n > 0; for (const e of A) { let h = false; for (let i = 0; i < n; i++) { const d = (e.turn || 0) - L[i].a; if (Math.cos(d) > 0.86) h = true; } if (e.hid !== h) { e.hid = h; e.style.visibility = h ? 'hidden' : ''; } } }
    this.nearN = n; if (seen) for (let i = 0; i < n; i++) { const q = L[i], far = (1 - q.u) * 34, sx = -S(q.a), sy = -Math.cos(q.a), k = calm ? 1.15 : 0.9 + q.u * 0.5, X = sx * (74 + far), Y = Math.min(sy * ((sy > 0 ? 122 : 74) + far), Math.max(104, this.floor - cy - 20 * k)); this.m.add('jaws', cx + X, cy + Y, k, Math.atan2(X, -Y), 1, 1, '#ff6a4d', 1, 35, 22); }
  }
  /** The lessons lie low in the picture: the corners and the jaws stay above them. Asked four times a second, and only while there is one. */
  room(T) { const g = this.g; if (!(g.hintT > 0)) { this.floor = 1e9; return; } if (T < this.floorT) return; this.floorT = T + 0.25; const h = g.$.hint, a = h?.querySelector('.now') || h?.firstElementChild, b = h?.querySelector('.now') || h?.lastElementChild; this.floor = 1e9; if (!a?.getBoundingClientRect || !h.classList.contains('on')) return; const l = a.getBoundingClientRect(), r = b.getBoundingClientRect(), x = g.cx_ ?? 0; if (l.width && l.left < x + 60 && r.right > x - 60 && l.top > (g.cy_ ?? 0)) this.floor = l.top - 10; }
  /** What the coin says by itself: your friend is down, you are nearly down, the magic is ready. */
  tell(T, p, g) {
    for (let i = this.talks.length; i--;) if (T - this.talks[i].from > this.talks[i].secs) this.talks.splice(i, 1); if (g.train) return; const live = !g.over && g.t0;
    this.put('_f', !!live && !g.duel && g.you.state === 1 && !p.state, (v) => (v ? this.say('friend') : this.quiet('friend'))); this.put('_h', !!live && (p.state === 1 || (!p.state && p.hp < p.max * 0.4)), (v) => (v ? this.say('hurt') : this.quiet('hurt'))); this.put('_m', !!live && !!g.magOn && !p.state, (v) => (v ? this.say('magic') : this.quiet('magic')));
  }
}
