import { MOVES } from '../shared/pose.js';
// The little moving pictures in the guide: a dancer, a dancer holding a phone, a bare hand, a finger on a phone, a key. One svg each, and only a few parts of it move.
const INK = '#1a1220', PAPER = '#fffdf4', L = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const ease = (k) => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k)), mix = (a, b, k) => a + (b - a) * k;
const TURN = { side: 0, up: -90, down: 90, left: 180, right: 0 };
const arrow = (c, m) => `<path data-m="${m}" d="M0-7H20V-17L44 0 20 17V7H0Z" fill="${c}" ${L}/>`;
const arm = (s, n, col, extra = '') => `<g transform="translate(${60 + s * 15} 53)"><g data-m="${n}u"><path d="M0 0V19" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M0 0V19" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round"/><g transform="translate(0 19)"><g data-m="${n}f"><path d="M0 0V17" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M0 0V17" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round"/><circle cy="21" r="9" fill="${PAPER}" ${L}/>${extra}</g></g></g></g>`;
const man = (phone) => `<path d="M53 84 47 110M67 84l6 26" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M47 48h26l-4 40H51Z" fill="#f4402c" ${L}/>${arm(-1, 'l', '#ffc91f', phone ? `<rect x="-9" y="14" width="18" height="29" rx="4" fill="#35c8ff" ${L}/>` : '')}${arm(1, 'r', '#ffc91f')}<path d="M43 26 42 6l13 8h10L78 6l-1 20a17 17 0 0 1-34 0Z" fill="#ffc91f" ${L}/><circle cx="54" cy="25" r="3" fill="${INK}"/><circle cx="66" cy="25" r="3" fill="${INK}"/><path d="M55 33q5 4 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const PALM = `<path d="M-20 40V8C-31 4-34-7-28-11-23-14-18-9-15-6V-27c0-9 12-9 12 0 0-12 13-12 13 0 1-10 13-9 12 1V12c0 12-6 18-8 28Z" fill="${PAPER}" ${L}/><path d="M-3-26V-6M10-26V-6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M-22 34h38v13h-38z" fill="#f4402c" ${L}/>`;
const FINGER = `<path d="M-6 46C-20 38-25 27-24 18c4-5 10-2 14 4V-8c0-9 13-9 13 0V10c4-3 9-2 10 2 5-2 9 0 10 4 4 0 7 3 6 8-1 10-5 14-7 22Z" fill="${PAPER}" ${L}/>`;
const PHONE = `<rect x="29" y="4" width="62" height="112" rx="13" fill="${INK}"/><rect x="35" y="13" width="50" height="94" rx="6" fill="#35c8ff"/>`;
const svg = (s) => `<svg viewBox="0 0 120 120" aria-hidden="true">${s}</svg>`;

export class Pic {
  constructor(host) { this.host = host; this.key = ''; this.m = {}; }
  /** way: how you play. act: 'pose' (move), 'tap' (dir: which arrow, hue), 'star' (super), 'swing' (dir). */
  set(way, act, o = {}) {
    const key = [way, act, o.move, o.dir, o.hue].join(); if (key === this.key) return; this.key = key; Object.assign(this, { way, act, o }); const d = o.dir || 'side'; let s = '';
    if (way === 'body' || way === 'arm') s = `${man(way === 'arm')}${act === 'swing' ? `<g transform="translate(${d === 'side' ? 40 : 99} ${d === 'up' ? 52 : d === 'down' ? 40 : 100}) rotate(${d === 'side' ? 180 : TURN[d]}) scale(.8)">${arrow('#3dff9a', 'a')}</g>` : ''}`;
    if (way === 'hand') s = `<g transform="translate(${d === 'side' ? 14 : 96} ${d === 'side' ? 104 : d === 'up' ? 84 : 32}) rotate(${TURN[d]}) scale(.9)">${act === 'swing' ? arrow('#3dff9a', 'a') : ''}</g><g data-m="h">${PALM}</g>`;
    if (way === 'touch') s = `${PHONE}${act === 'swing' ? `<path data-m="t" d="${d === 'side' ? 'M42 62H78' : d === 'up' ? 'M60 88V30' : 'M60 30V88'}" fill="none" stroke="#fffdf4" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/>` : act === 'star' ? `<circle cx="60" cy="56" r="21" fill="#f4402c" ${L}/><path d="m60 41 4.500 9.500L75 52l-7.500 7 2 10.500L60 64l-9.500 5.500 2-10.500L45 52l10.500-1.500Z" fill="#ffd21f"/>` : `<rect x="40" y="38" width="40" height="40" rx="9" fill="${o.hue || '#ffd21f'}" ${L}/><g transform="translate(60 58) rotate(${TURN[d]}) scale(.62) translate(-22 0)">${arrow(PAPER, 'x')}</g>`}<circle data-m="r" cx="60" cy="58" r="20" fill="none" stroke="#fffdf4" stroke-width="5"/><g data-m="h">${FINGER}</g>`;
    if (way === 'key') s = act === 'star' ? `<rect x="6" y="54" width="108" height="50" rx="12" fill="${INK}"/><g data-m="k"><rect x="8" y="38" width="104" height="50" rx="11" fill="#ffd21f" ${L}/><path d="M40 58v12h40V58" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>` : `<rect x="19" y="30" width="82" height="84" rx="16" fill="${INK}"/><g data-m="k"><rect x="21" y="12" width="78" height="78" rx="15" fill="${o.hue || '#3dff9a'}" ${L}/><g transform="translate(60 51) rotate(${TURN[d]}) translate(-22 0)">${arrow(PAPER, 'x')}</g></g>`;
    this.host.innerHTML = svg(s); this.m = Object.fromEntries([...this.host.querySelectorAll('[data-m]')].map((e) => [e.dataset.m, e])); this.f = -1;
  }
  /** t in seconds. Redrawn twelve times a second, like the rest of the cartoon. */
  tick(t) {
    const f = Math.floor(t * 12); if (f === this.f || !this.key) return; this.f = f; const T = f / 12, k = (T % 1.3) / 1.3, M = this.m, d = this.o.dir || 'side', tf = (n, v) => M[n]?.setAttribute('transform', v), go = ease((k - 0.25) / 0.3), back = ease((k - 0.8) / 0.2), g = go - back;
    if (this.way === 'body' || this.way === 'arm') {
      let r = [24, 12], l = this.way === 'arm' ? [35, 150] : [24, 12];
      if (this.act === 'pose' && MOVES[this.o.move]) { const m = MOVES[this.o.move]; r = [mix(24, m[1], g), mix(12, m[2], g)]; if (this.way === 'body') l = [mix(24, m[3], g), mix(12, m[4], g)]; }
      if (this.act === 'star') { r = [mix(24, 168, g), mix(12, 174, g)]; if (this.way === 'body') l = r; }
      if (this.act === 'swing') { const A = { side: [105, -50], up: [15, 165], down: [165, 25] }[d]; const a = mix(A[0], A[1], g); r = [a, a + (d === 'side' ? -10 : 6)]; }
      tf('ru', `rotate(${-r[0]})`); tf('rf', `rotate(${r[0] - r[1]})`); tf('lu', `rotate(${l[0]})`); tf('lf', `rotate(${l[1] - l[0]})`);
    }
    if (this.way === 'hand') { const w = this.act === 'swing' ? { side: [mix(28, 92, g), 58], up: [48, mix(88, 34, g)], down: [48, mix(34, 84, g)] }[d] : [60 + Math.sin(T * 9) * 24, 62]; tf('h', `translate(${w[0]} ${w[1]}) rotate(${this.act === 'swing' ? mix(-14, 14, g) : Math.sin(T * 9) * 16})`); }
    if (this.way === 'touch') {
      const p = this.act === 'swing' ? { side: [mix(44, 78, g), 70], up: [62, mix(96, 40, g)], down: [62, mix(40, 96, g)] }[d] : [mix(80, 62, g), mix(94, 66, g)]; tf('h', `translate(${p[0]} ${p[1]}) rotate(-12)`); if (M.r) { const q = this.act === 'swing' ? 0 : ease((k - 0.5) / 0.4); M.r.setAttribute('r', 16 + q * 30); M.r.style.opacity = q > 0 && q < 1 ? 1 - q : 0; }
      if (M.t) { M.t.style.strokeDashoffset = 1 - g; M.t.style.opacity = g > 0.02 ? 1 : 0; }
    }
    if (this.way === 'key') { const q = k > 0.4 && k < 0.7 ? 1 : 0; tf('k', `translate(0 ${q * 15})`); }
    if (M.a) M.a.setAttribute('transform', `translate(${mix(-6, 8, g)} 0) scale(${1 + g * 0.15})`);
  }
}
