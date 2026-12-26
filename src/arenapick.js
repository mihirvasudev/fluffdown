// The pictures for shared/arenapick.js: three big cards to choose from, by touch, with 1, 2 and 3, or by pointing at one for a moment. And what each of them does when it does it.
import { PICKS } from '../shared/arenapick.js';
import './arenapick.css';
/** secs: so long to point at one. wait: the cards come so long after the wave has been won. again: the name of a trick is said at most so often. */
export const SHOW = { hold: 1.2, wait: 1.7, again: 14 };
const I = 'stroke="#1a1220" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"', L = 'fill="none" stroke="#1a1220" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const PIC = [
  `<path d="M6 44 24 16 38 44 56 14" ${L}/><circle cx="24" cy="15" r="7" fill="#37c8f0" ${I}/><circle cx="56" cy="14" r="7" fill="#ffc91f" ${I}/>`,
  `<path d="M16 30h32l-5 28H21z" fill="#f4402c" ${I}/><path d="M27 31l2 26M37 31l-2 26" ${L} style="stroke:#fff6e4"/><circle cx="20" cy="24" r="8" fill="#fff6e4" ${I}/><circle cx="33" cy="17" r="9" fill="#ffe14a" ${I}/><circle cx="45" cy="25" r="8" fill="#fff6e4" ${I}/>`,
  `<path d="M22 8h18v24c10 2 18 6 18 16v6H22z" fill="#c98b4d" ${I}/><path d="M20 54h40" ${L}/><path d="M12 20H4M14 32H2M12 44H5" ${L}/>`,
  `<path d="M32 4l6 14 15-7-6 15 14 6-14 6 6 15-15-6-6 14-6-14-15 6 6-15-14-6 14-6-6-15 15 7z" fill="#ffc91f" ${I}/><circle cx="32" cy="32" r="8" fill="#ff5a3d" ${I}/>`,
  `<circle cx="38" cy="36" r="21" fill="#ff4f9a" ${I}/><path d="M28 30a12 12 0 0 1 10-8" ${L} style="stroke:#fff"/><circle cx="9" cy="14" r="4" fill="#1a1220"/><circle cx="20" cy="9" r="4" fill="#1a1220"/>`,
  `<path d="M3 40c6-10 10 8 16-2s10 8 16-2" ${L}/><path d="M35 22h14c8 0 11 6 11 13s-4 13-12 13H35z" fill="#f4402c" ${I}/><path d="M37 34h12" ${L}/>`,
  `<path d="M6 12h16l8 14c4 7-1 12-8 12H6" fill="#7dff5a" ${I}/><path d="M58 12H42l-8 14c-4 7 1 12 8 12h16" fill="#ffc91f" ${I}/><circle cx="14" cy="21" r="3"/><circle cx="50" cy="21" r="3"/><path d="M26 50l6 8 6-8" ${L}/>`,
  `<path d="M18 58c12-4-6-10 8-14s-6-10 6-14" ${L}/><path d="M46 58c-12-4 6-10-8-14s6-10-6-14" ${L}/><path d="M32 26V6M22 15 32 5l10 10" ${L}/>`,
];
export const icon = (n) => `<svg viewBox="0 0 64 64" aria-hidden="true">${PIC[n]}</svg>`;
const S = (g) => g.pick_ ||= { of: null, own: [], said: {} };
function shut(g) { const s = S(g); s.of = null; s.held = null; s.el?.classList.remove('on'); g.root.classList.remove('picking'); }
function choose(g, i) { const s = S(g), n = s.of?.[i]; if (n === undefined || s.sent || !s.shown) return; s.sent = true; g.link.send({ t: 'ev', e: { k: 'pick', n } }); g.snd('tap'); s.el.children[1].children[i]?.classList.add('ok'); }
const puff = { 1: ['#fff6e4', '#ffe14a', '#f4402c'], 2: ['#c98b4d', '#fff1d6'], 3: ['#ffc91f', '#ff5a3d', '#fff'], 4: ['#ff4f9a', '#ffc91f', '#fff'], 7: ['#7dff5a', '#ffc91f', '#fff'] };

export const hooks = {
  open(g) {
    const s = S(g), e = s.el = document.createElement('div'); e.className = 'ar-pick'; e.innerHTML = '<p>Choose one! <b></b></p><div></div>'; g.root.append(e); s.box = document.createElement('div'); s.box.className = 'ar-own'; g.$.l.append(s.box);
    e.addEventListener('pointerdown', (q) => { const b = q.target.closest('button'); if (!b) return; q.preventDefault(); q.stopPropagation(); if (q.pointerType !== 'mouse') g.use_('touch'); choose(g, [...b.parentNode.children].indexOf(b)); }); e.addEventListener('click', (q) => { const b = q.target.closest('button'); if (b) choose(g, [...b.parentNode.children].indexOf(b)); });
    const key = (q) => { const m = /^(?:Digit|Numpad)([1-3])$/.exec(q.code); if (!s.of || !s.shown || !m || q.metaKey || q.altKey) return; q.stopImmediatePropagation(); if (!q.repeat) { g.use_('keys'); choose(g, m[1] - 1); } }; window.addEventListener('keydown', key, true); g.off.push(() => window.removeEventListener('keydown', key, true));
  },
  on_pick(g, m) { const s = S(g); s.of = m.of.filter((n) => PICKS[n]); s.till = g.T + m.ms / 1000; s.at = g.T + SHOW.wait; s.shown = s.sent = false; s.held = s.of.map(() => 0); s.el.children[1].innerHTML = s.of.map((n, i) => `<button>${icon(n)}<span><b>${PICKS[n].name}</b><i>${PICKS[n].say}</i></span><kbd>${i + 1}</kbd><u></u></button>`).join(''); g.root.classList.add('picking'); return true; },
  on_picked(g, m) {
    const q = PICKS[m.n]; if (!q) return true; if (g.who(m.who)) { g.pop(g.you.tr.x, 2.4, g.you.tr.z, `${q.name}!`, 'gold'); return true; }
    const s = S(g); shut(g); s.own.push(m.n); s.box.innerHTML = s.own.map(icon).join(''); g.word_(`${q.name}!`, 'good small', 2000, q.say, null); g.snd('fanfare'); g.W.confetti.emit({ at: { x: g.me.x - Math.sin(g.me.yaw) * 3, y: 2.6, z: g.me.z - Math.cos(g.me.yaw) * 3 }, n: 40, colors: ['#ffc91f', '#ff8fb8', '#37c8f0'], size: 0.16, speed: 2.5, life: 1.6, shape: 3, gravity: 5 }); return true;
  },
  on_feat(g, m) {
    const mine = !g.who(m.who), T = g.T, s = S(g), c = puff[m.n]; if (c) { g.fx.boom(m.x, 0.8, m.z, c, m.n === 2 ? 0.6 : 1.1); if (m.n !== 2) g.fx.ring(m.x, m.z, m.n === 3 ? 4.4 : m.n === 7 ? 5 : 2.6, 320, c[0]); } g.snd({ 1: 'puff', 2: 'bonk', 3: 'quake', 4: 'cakeboom', 7: 'launch' }[m.n] || 'hit');
    if (!mine) return true; if (m.n === 3 || m.n === 7) g.W.shake = Math.max(g.W.shake, 1.2); if (T > (s.said[m.n] || 0) && PICKS[m.n]) { s.said[m.n] = T + SHOW.again; g.small(`${PICKS[m.n].name}!`, 'gold'); } return true;
  },
  did_wave(g) { shut(g); },
  curtain(g) { shut(g); },
  screen(g, dt) {
    const s = S(g), T = g.T; if (!s.of || g.over) return; if (!s.shown) { if (T < s.at) return; s.shown = true; s.el.classList.add('on'); g.snd('gift'); }
    g.put('pks', Math.max(0, Math.ceil(s.till - T)), (v) => { s.el.querySelector('p b').textContent = v; }); const l = s.el.children[1].children, hand = g.inp === 'hand' && !s.sent;
    for (let i = 0; i < l.length; i++) { let on = false; if (hand) { const r = l[i].getBoundingClientRect(); on = g.cx_ > r.left && g.cx_ < r.right && g.cy_ > r.top && g.cy_ < r.bottom; } const h = s.held[i] = Math.max(0, s.held[i] + (on ? dt : -dt * 2)); g.put(`pk${i}`, Math.round(Math.min(1, h / SHOW.hold) * 30), (v) => { l[i].lastChild.style.transform = `scaleX(${v / 30})`; }); if (h > SHOW.hold) { choose(g, i); return; } }
  },
};
