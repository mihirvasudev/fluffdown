import { Avatar } from '../avatar.js';
import { Rival } from '../rivals.js';
import { movePose } from '../../shared/pose.js';
import { LAND, POP, cl, soft } from '../hic.js';
/** Dance: it begins on the first beat of the drop, or two, four, six … beats later while a super is still at work, and it is over before the solos. If there was no free moment at all it comes in the final. */
export const DROP = 64, OVER = 92, FINAL = 130, LAST = 156, SUPER = 6000, WAIT = 8000;
/** The beat of the landing, or 0 if there is no free one. worked: until which beat a super works. */
export const landing = (worked) => { for (const [a, b] of [[DROP, DROP + 14], [FINAL, FINAL + 10]]) for (let x = a; x <= b; x += 2) if (x - 1.5 > worked) return x; return 0; };
const beats = (h, ms) => (ms * h.g.S.bpm) / 60000, beatAt = (h, b) => h.t0 + (b * 60000) / h.g.S.bpm - LAND * 1000;
/** Nobody tells us when a super was, and news come late, sometimes very late. So between two people we go by the cards that were danced before it: that is the same on both pages. It was before the next card, and at most WAIT after the last one. */
export function when(h, m, now) {
  if (m.k === 'g') return void (h.danced ||= [0, 0])[m.who]++; if (m.k !== 'super') return; if (h.g.link.bot) { h.worked = beats(h, now - h.t0 + SUPER); if (h.step === 1 && !h.forced) { h.mute(false); h.step = 0; } return; } // it has begun already: stop and wait
  const i = Math.max(...(h.danced || [0])), c = h.g.cards; h.worked = Math.min(c[i]?.b ?? LAST, (c[i - 1]?.b ?? 0) + beats(h, WAIT)) + 0.5 + beats(h, SUPER);
}
/** A solo that was over early has an end of its own at beats 128 to 133 (src/dance.js), so in the final that comes first. */
const TURNED = 134;
/** Once it is on its way back, or the match is over, the end stands. */
export function tick(h) { if (h.step > 4 || h.g.over) return; h.t0 = h.page(h.start); if (!h.forced && h.step === 0) { if (h.g.neck?.off || h.g.backwards) h.worked = Math.max(h.worked || 0, TURNED); const b = (h.lands = landing(h.worked || 0)); h.at = b ? beatAt(h, b) : 0; } if (h.at) h.till = h.forced ? h.at + 14000 : h.lands < FINAL ? Math.max(beatAt(h, OVER), h.at + 8000) : Math.min(beatAt(h, LAST), h.at + 12000); }

const PI = Math.PI, N = 5, me = (h, w) => (w === h.app.seat ? 0 : 1);
/** A picture of somebody as a sticker, small: ink line, white edge. */
function sticker(pic) {
  const P = pic.width, mk = () => { const c = document.createElement('canvas'); c.width = c.height = P; return c; }, a = mk(), g = a.getContext('2d');
  for (const [r, col] of [[0.044, '#1a1220'], [0.028, '#fffdf4']]) { const c = mk(), q = c.getContext('2d'); for (let i = 0; i < 12; i++) q.drawImage(pic, Math.cos((i * PI) / 6) * r * P, Math.sin((i * PI) / 6) * r * P); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, P, P); g.drawImage(c, 0, 0); } g.drawImage(pic, 0, 0); return a.toDataURL();
}
/** `ducklings` */
export const ducklings = {
  ready(h) {
    const s = h.s, g = h.g, near = g.cards.filter((c) => (c.b > DROP - 4 && c.b < OVER + 2) || c.b > FINAL - 4); s.need = [...new Set((h.forced ? g.cards : near).map((c) => c.m))]; s.his = {}; s.fell = [-9e9, -9e9]; s.next = performance.now() + 2500; s.box = document.createElement('div'); s.box.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden';
    s.few = h.W.tall ? 3 : N; /* on a phone there is only room for three of his */ s.ducks = [0, 1].flatMap((w) => Array.from({ length: w ? s.few : N }, (_, k) => { const e = new Image(); e.alt = ''; e.style.cssText = `position:absolute;left:0;top:0;transform-origin:50% 96%;will-change:transform;opacity:0;${h.calm ? 'transition:opacity .3s' : ''}`; return { e, w, k, m: '', x: 0, y: 0, px: 0, since: 0, down: 0 }; })); for (const w of [1, 0]) for (const d of s.ducks) if (d.w === w) s.box.append(d.e);
  },
  /** While the match goes on, long before the hiccup: the pictures, one at a time. */
  ahead(h, now) {
    const s = h.s; if (now < s.next || !s.need.length) return; s.next = now + 350; const m = s.need.shift(), a = (s.av ||= this.small(h)); a.snap = true; a.groove = 0; a.setFace('happy', 9); a.setPose(movePose(m)); a.root.rotation.y = 0; for (let k = 0; k < 3; k++) { a.time = 1; a.update(0.08, 0); } s.his[m] = sticker(h.W.portrait(a, 'pose', 128)); if (!s.need.length) { s.dress?.dispose(); a.dispose(); s.dress = s.av = null; }
  },
  /** The rival's figure once more, with everything that belongs to him. */
  small(h) { const a = new Avatar(h.g.looks?.[1] || h.g.rivalP.look); h.s.dress = new Rival(a, h.g.six || ''); return a; },
  hear(h, m, now) { if (m.k !== 'g' || !h.s.box.parentNode || h.step !== 4) return; const w = me(h, m.who); if (!m.q && now - h.s.fell[w] > 1500) h.s.fell[w] = now; },
  /** Where they stand. */
  floor(h) {
    const s = h.s, W = h.W, v = (s.v ||= W.camPos.clone()); s.w = innerWidth; s.h = innerHeight; for (const d of s.ducks) { const [x, z] = h.g.at(d.w), X = d.w ? (s.few < N ? x + 0.5 + d.k * 0.46 : x + (d.k - 2) * 0.43) : x + 0.6 + d.k * 0.41, Z = d.w ? z + (s.few < N ? -0.9 : 0.3) + (d.k % 2) * 0.12 : z + 0.72 + (d.k % 2) * 0.16, size = d.w ? (s.few < N ? 0.78 : 0.6) : 0.84, a = W.project(v.set(X, 0, Z)), b = W.project(v.set(X, size, Z)); d.px = Math.round((a[1] - b[1]) * 1.18); d.x = Math.round(a[0] - d.px / 2); d.y = Math.round(a[1] - d.px * 0.96); d.e.width = d.e.height = d.px; }
  },
  draw(h, t, u) {
    const s = h.s, g = h.g, now = performance.now(), beat = g.beat, back = u > -0.5, a = h.app.audio; if (!s.box.parentNode && !s.gone) { h.W.r.domElement.after(s.box); this.floor(h); } if (s.w !== innerWidth || s.h !== innerHeight) this.floor(h);
    for (const d of s.ducks) {
      const mine = !d.w, stay = mine && !d.k, late = 0.5 + d.k * 0.16 + (mine ? 0 : 0.2 + ((d.k * 7) % 5) * 0.11), bt = beat - late; let m = ''; if (back && u > POP && stay) m = Math.floor(beat / 2) % 2 ? 'sunshine' : 'highfive'; else for (const c of g.cards) { if (c.b > bt) break; m = c.m; }
      const art = mine ? g.parade.art : s.his, src = art[m] || art[d.m] || Object.values(art)[0]; if (src && d.src !== src) { d.e.src = d.src = src; d.since = now; if (h.step === 4 && !back && mine) a.toy('yip', { semi: d.k * 2, vol: 0.16 }); } d.m = m || d.m;
      const come = h.calm ? 1 : cl((t - LAND - d.k * 0.09) / 0.12), go = back && !stay ? (h.calm ? (h.step > 7 ? 0 : 1) : 1 - cl((u - POP - d.k * 0.07) / 0.12)) : 1, k = come * go; if (come && !d.here) { d.here = 1; if (!h.calm && mine) a.toy('pop!', { semi: d.k * 2, vol: 0.5 }); } if (go < 1 && !d.left) { d.left = 1; if (mine) a.toy('pop!', { semi: 9 - d.k * 2, vol: 0.4 }); }
      const f = (now - s.fell[d.w]) / 1000 - d.k * 0.1, own = !mine && d.k === s.few - 1 && !back && Math.floor(bt / 4) % 2 ? ((bt % 4) * 60) / g.S.bpm : -1, q = f > 0 && f < 1.15 ? f : own; let r = 0; if (q >= 0 && q < 1.15 && !back) { r = q < 0.18 ? (q / 0.18) ** 2 : q < 0.85 ? 1 - 0.12 * Math.abs(Math.sin((q - 0.18) * 14)) * Math.exp((0.18 - q) * 8) : 1 - cl((q - 0.85) / 0.2); if (h.calm) r = q < 0.85 ? 1 : 0; if (!d.down) { d.down = 1; if (mine) a.toy('plip', { semi: 7 - d.k * 3, vol: 0.8 }); } } else d.down = 0;
      const hop = h.calm || r ? 0 : Math.abs(Math.sin((bt % 1) * PI)) * d.px * 0.14, new_ = h.calm ? 0 : Math.exp((d.since - now) / 70) * 0.2, sway = h.calm ? 0 : back && stay ? 13 * Math.sin(beat * PI) : 5 * Math.sin(bt * PI + d.k); d.e.style.opacity = k > 0 ? 1 : 0; d.e.style.transform = `translate(${d.x}px,${(d.y - hop).toFixed(1)}px) rotate(${(r * 88 + sway).toFixed(1)}deg) scale(${(k * (1 + new_)).toFixed(3)},${(k * (1 - new_)).toFixed(3)})`;
    }
  },
  end(h) { h.s.gone = 1; h.s.box.remove(); h.s.dress?.dispose(); h.s.av?.dispose(); },
};

/** `trampoline` */
const HIGH = [0.12, 0.28, 0.42, 0.52], DEEP = 0.24;
export const low = (size) => 1 / Math.max(1, size) ** 4, tall = (a) => a.scale * (0.5 + 0.4 * a.big + 0.1 * a.len);
export const trampoline = {
  ready(h) { h.s.q = [1, 1]; h.s.up = [HIGH[1], HIGH[1]]; h.s.round = [0, 0]; h.s.fly = 0; h.s.beat = -1; h.s.own = 0; h.s.away = false; h.s.shy = [-1, -1]; },
  hear(h, m) { if (m.k !== 'g' || h.step !== 4) return; const w = me(h, m.who); h.s.q[w] = m.q; if (!h.s.fly && h.t > 1.5 && (m.q === 3 || (h.t > 4 && m.q)) && h.till - performance.now() > 5000) h.s.fly = Math.ceil(h.g.beat / 2 + 0.2) * 2; },
  draw(h, t, u, dt) {
    const { g, s, W } = h, a = h.app.audio, beat = g.beat, all = h.calm ? 0 : h.much(0.25), b2 = Math.floor(beat / 2), f = (beat / 2) % 1, hop = 4 * f * (1 - f), v = (s.v ||= W.camPos.clone());
    s.own += ((h.acts || (h.left && (g.puppet?.on || g.fall?.[1].on)) ? 1 : 0) - s.own) * (1 - Math.exp(-dt * 9)); if (h.acts && beat < s.fly) s.fly = 0; /* not now: he has a scene of his own */ if (b2 !== s.beat) { s.beat = b2; for (const i of [0, 1]) { s.up[i] = HIGH[s.q[i]] * (W.tall ? 1 : 1.25); s.round[i] = s.q[i] === 3 ? 1 + i : 0; s.q[i] = Math.min(s.q[i], 2); } if (all > 0.5) { a.toy('boing', { vol: 0.45, semi: s.q[0] * 3 }); if (s.fly === b2 * 2) a.toy('whistle', { vol: 0.8 }); if (s.fly && s.fly + 4 === b2 * 2) { a.toy('thump'); W.shake = Math.max(W.shake, 0.8); if (!g.fall) h.av[1].tumble(1, true); else if (!g.fall[1].on) g.fall[1].start('squash', 1); h.av[1].setFace('oops', 1.4); h.cloud(h.av[1].root.position, 0.2, 8, 0.5); s.up[1] = HIGH[0]; s.round[1] = 0; } } }
    if (h.calm && s.fly && h.step === 4 && !h.acts && beat >= s.fly && beat < s.fly + 4) h.loan.take(h.av[1].root).visible = false;
    const press = Math.exp(-f * 9) + Math.exp(-(1 - f) * 9); s.away = !!s.fly && beat >= s.fly && beat < s.fly + 4; for (const c of h.crowd || []) h.loan.take(c).position.y += all * (0.24 * hop - 0.05);
    for (const i of [0, 1]) {
      const much = i ? all * (1 - s.own) : all, r = h.loan.take(h.av[i].root), less = low(tall(h.av[i])), away = i && s.fly && beat >= s.fly && beat < s.fly + 4, own = 1 - cl(h.av[i].air / 0.4); /* a jump of his own counts, too: both together would lift the head out of the picture */ let y = s.up[i] * hop * less * own - DEEP * press; if (away) { const k = beat - s.fly; y = k < 2 ? 9 * (1 - (1 - k / 2) ** 2) : 9 * (1 - ((k - 2) / 2) ** 2); }
      const sy = 1 + much * (0.16 * hop * less - 0.3 * press); y *= much; r.position.y += y; r.scale.y *= sy; r.scale.x /= Math.sqrt(sy); r.scale.z /= Math.sqrt(sy); r.rotation.y += much * s.round[i] * 2 * PI * soft(cl((f - 0.08) / 0.72)); if (i) { r.rotation.z += much * 0.13 * hop * Math.sin(b2 * 2.4); if (h.left && !h.calm) r.position.y += h.left * (1 - s.own) * 0.16 * hop; }
      const p = h.loan.take(g.pads[i]), w = 1 + Math.max(much, i && !h.calm ? h.left * 0.6 : 0) * 0.3 * press; p.scale.set(p.scale.x * w, 1, p.scale.z * w); const tag = g.who[i]; if (!away && Math.abs(y) > 0.01) { const o = r.position, top = 2.1 * r.scale.y, n = W.project(v.set(o.x, top, o.z)), m = W.project(v.set(o.x, top - y, o.z)); const up = m[1] - n[1], room = tag.room ?? 1e3; tag.style.translate = `0 ${(-Math.min(up, room)).toFixed(1)}px`; if (up > room + 28) s.shy[i] = b2 + 1; /* under the bar there is no room for it: rather nothing than a word on a face */ } else tag.style.translate = ''; tag.style.visibility = s.shy[i] >= b2 && all ? 'hidden' : '';
    }
  },
  end(h) { for (const e of h.g.who || []) e.style.translate = e.style.visibility = ''; },
};
