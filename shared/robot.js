import { SONGS, END } from './songs.js';
import { robotSwing, robotMiss, robotLevel, TOSS } from './tennis.js';
/** The robot in the other seat. Lives beside the referee: on the server normally, in the page when offline. */
export class Robot {
  constructor(match) { this.m = match; this.T = new Set(); this.skill = 0.45; this.wait = 3500; this.full = 0; match.bot?.(1); match.setReady(1); } // the newer games play their own robots
  at(ms, fn) { const t = setTimeout(() => { this.T.delete(t); try { fn(); } catch (err) { console.error('robot step failed', err); } }, Math.max(0, ms)); this.T.add(t); }
  stop() { for (const t of this.T) clearTimeout(t); this.T.clear(); }
  hear(x) {
    const ev = (e) => this.m.event(1, e);
    if (x.t === 'start' && this.m.game === 'dance') {
      const s = SONGS[this.m.song], b = 60000 / s.bpm, t0 = x.at - this.m.now();
      s.chart.forEach(([bt], i) => this.at(t0 + bt * b + 160, () => { const r = Math.random(); ev({ k: 'g', i, q: r < 0.2 ? 3 : r < 0.55 ? 2 : r < 0.83 ? 1 : 0 }); if (this.m.p[1].charge < 1 || this.armed) return; this.armed = true; const wait = Math.max(1200, Math.min(8000, Math.max(this.wait, this.full && this.m.now() - this.full) * (0.8 + Math.random() * 0.4)));
        this.at(wait, () => { this.armed = false; if (this.m.now() - x.at < (END - 8) * b) ev({ k: 'super' }); }); })); // it keeps its super about as long as you keep yours, and never spoils the last moves with one
      for (let k = 112; k < 128; k++) this.at(t0 + (k + 1) * b, () => ev({ k: 'f', b: k, v: 0.35 + Math.random() * 0.5 }));
    }
    if (x.t === 'ev' && this.m.game === 'dance' && x.who === 0) { const t = this.m.now(); if (x.k === 'g' && x.charge >= 1) this.full ||= t; if (x.k === 'super' && this.full) { this.wait += (t - this.full - this.wait) * 0.6; this.full = 0; } }
    if (x.t === 'ev' && this.m.game === 'tennis') {
      // it plays about as well as you do: kind to a beginner, slow balls to the middle first, and harder as you get better
      const { p } = this.m, L = robotLevel(this.skill, p[0].score - p[1].score), kind = Math.max(0, 1 - L * 1.5 - (p[0].score + p[1].score) * 0.1), hit = (prev) => { this.m.slack = 1 + 0.28 * kind; if (L < 0.6) p[1].power = Math.min(0.9, p[1].power); ev({ k: 'hit', ...robotSwing(prev, p[1].power, Math.random, L), at: this.m.now() }); };
      if (x.k === 'shot' && x.by === 0 && !x.serve) this.skill += (x.q * (0.8 + 0.2 * x.f) - this.skill) * 0.16;
      if (x.k === 'serve' && x.who === 1) this.at(x.lead + TOSS.top + (Math.random() < 0.3 ? TOSS.every : 0) + (Math.random() - 0.4) * 160, () => hit(null));
      if (x.k === 'shot' && x.by === 0) { const left = x.at + x.T - this.m.now(); Math.random() < robotMiss(x, x.rally, L) ? this.at(left + 330, () => ev({ k: 'miss' })) : this.at(left + (x.el && L < 0.7 ? 150 + 50 * Math.random() : (Math.random() + Math.random() - 1) * (x.el ? 190 - 120 * L : 250 - 185 * L)), () => hit(x)); } // its timing is good, not perfect, and a gentle one gets a super back but never throws it back bigger
    }
  }
}
