// The pictures for shared/arenafeel.js, and what makes the hands feel heard: a press a blink too early counts, the bar of a boss shows what your last hits took, and whoever got you down is named.
import './arenafeel.css';
import { SWEET } from '../shared/arena.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Seconds that a press may come too early. slap: the same for the green moment of a reload. */
export const EARLY = { press: 0.22, slap: 0.1 };
/** The bar: it waits so long after the last hit, or at most so long after the first, then it follows (of the whole bar in a second). */
export const LAG = { wait: 0.5, most: 1.5, v: 70 };
const F = (g) => g.feel_ ||= { early: null, bar: { id: 0, v: 100, hp: 100, t: 0, t0: 0 } };
/** Keeps the last press that came too early, and does it as soon as it can. */
function wait(g, secs, f) { F(g).early = { at: g.T + secs, f }; }
export function listen(g) {
  const { fist, swap, magic, slap } = g;
  g.fist = (m, side) => { const d = (g.rest || 0) - g.T; if (d > 0 && d <= EARLY.press && !g.me.state && !g.over) { g.slap(true); return wait(g, d, () => fist.call(g, m, side)); } return fist.call(g, m, side); };
  g.swap = () => { if (g.reT > 0 && g.reT <= EARLY.press && g.me.guns.length > 1) return wait(g, g.reT, () => swap.call(g)); return swap.call(g); };
  g.magic = (i) => { const d = ((g.cd || 0) - performance.now()) / 1000; if (d > 0 && d <= EARLY.press && !g.me.state) return wait(g, d, () => magic.call(g, i)); return magic.call(g, i); };
  g.slap = (kind) => { if (!kind && g.reT > 0 && !g.tried && !g.over) { const d = g.reT - g.reN * (1 - SWEET[0]); if (d > 0 && d <= EARLY.slap) { wait(g, d + 0.005, () => slap.call(g)); return true; } } return slap.call(g, kind); };
}

/** The time has come for a press that was too early. */
export function due(g) { const f = F(g), q = f.early; if (!q || g.T < q.at) return; f.early = null; if (!g.over && !g.me.state && g.T < q.at + 0.3) q.f(); }

/** What the last hits took stays light for a moment. Only numbers, so that it can be checked. */
export function drain(b, id, hp, T, dt) { if (id !== b.id) Object.assign(b, { id, v: hp, hp, t: T, t0: T }); if (hp < b.hp) { if (b.v <= b.hp + 0.01) b.t0 = T; b.t = T; } b.hp = hp; if (b.v < hp) b.v = hp; else if (b.v > hp && (T - b.t > LAG.wait || T - b.t0 > LAG.most)) b.v = Math.max(hp, b.v - LAG.v * dt); return b.v; }

export const hooks = {
  open(g) {
    listen(g); const f = F(g), s = document.createElement('u'); s.className = 'lag'; g.$.boss.querySelector('i').append(s); f.lag = s;
    const e = f.by = document.createElement('div'); e.className = 'ar-by'; e.innerHTML = '<i></i><em></em><b></b>'; g.root.append(e);
  },
  did_lead(g, m) { g.lead_ = m.i < 0 ? undefined : m.i; if (m.i < 0) return; g.av[1].hop(4.4); g.app.audio.toy?.('yip', { vol: 0.8 }); F(g).hop = g.T + 1.4; },
  did_down(g, m) { const e = F(g).by; if (g.who(m.who) || !m.by) return; const o = g.mon.get(m.by.id), c = e.children[1]; c.textContent = ''; if (m.by.kind !== undefined) g.face_(o?.as ?? m.by.kind, c); e.classList.toggle('no', m.by.kind === undefined); e.children[2].textContent = o?.name || 'Got you!'; F(g).from = { ...m.by, id: m.by.id, t: g.T + 4 }; e.classList.add('on'); },
  did_stand(g, m) { if (!g.who(m.who)) hide(g); },
  did_die(g, m) { if (m.heal && !g.who(m.who)) { g.small?.(`+${m.heal}`, 'heal'); g.snd('coin'); } },
  screen(g, dt) {
    const f = F(g), T = g.T; due(g);
    const o = g.bossO; if (o && f.lag) { const v = drain(f.bar, o.id, Math.max(0, o.hp), T, dt); g.put('blag', Math.round(v * 4), () => { f.lag.style.transform = `scaleX(${Math.max(0.1, v / 100)})`; }); }
    if (f.from) { if (T > f.from.t || !g.me.state || g.over) hide(g); else { const m = g.mon.get(f.from.id), x = m ? m.vx : f.from.x, z = m ? m.vz : f.from.z, a = wrap(Math.atan2(-(x - g.me.x), -(z - g.me.z)) - g.me.yaw); g.put('byA', Math.round(a * 20), () => { f.by.firstChild.style.rotate = `${(-a).toFixed(2)}rad`; }); } }
    if (g.lead_ !== undefined && !g.over && T > (f.hop || 0) && !g.W.calm) { f.hop = T + 1.4; g.av[1].hop(3); }
  },
  did_wave(g) { g.lead_ = undefined; },
};
function hide(g) { const f = F(g); f.from = null; f.by?.classList.remove('on'); }
