import { SONGS } from './songs.js';
import { robotSwing, robotMiss, TOSS } from './tennis.js';
/** The robot in the other seat. Lives beside the referee: on the server normally, in the page when offline. */
export class Robot {
  constructor(match) { this.m = match; this.T = new Set(); match.bot?.(1); match.setReady(1); } // the newer games play their own robots
  at(ms, fn) { const t = setTimeout(() => { this.T.delete(t); try { fn(); } catch (err) { console.error('robot step failed', err); } }, Math.max(0, ms)); this.T.add(t); }
  stop() { for (const t of this.T) clearTimeout(t); this.T.clear(); }
  hear(x) {
    const ev = (e) => this.m.event(1, e);
    if (x.t === 'start' && this.m.game === 'dance') {
      const s = SONGS[this.m.song], b = 60000 / s.bpm, t0 = x.at - this.m.now();
      s.chart.forEach(([bt], i) => this.at(t0 + bt * b + 160, () => { const r = Math.random(); ev({ k: 'g', i, q: r < 0.2 ? 3 : r < 0.52 ? 2 : r < 0.82 ? 1 : 0 }); if (this.m.p[1].charge >= 1) this.at(900 + Math.random() * 2500, () => ev({ k: 'super' })); }));
      for (let k = 112; k < 128; k++) this.at(t0 + (k + 1) * b, () => ev({ k: 'f', b: k, v: 0.35 + Math.random() * 0.5 }));
    }
    if (x.t === 'ev' && this.m.game === 'tennis') {
      const hit = (prev) => ev({ k: 'hit', ...robotSwing(prev, this.m.p[1].power), at: this.m.now() });
      if (x.k === 'serve' && x.who === 1) this.at(x.lead + TOSS.top + (Math.random() < 0.3 ? TOSS.every : 0) + (Math.random() - 0.4) * 160, () => hit(null));
      if (x.k === 'shot' && x.by === 0) { const left = x.at + x.T - this.m.now(); Math.random() < robotMiss(x, x.rally) ? this.at(left + 330, () => ev({ k: 'miss' })) : this.at(left + (Math.random() + Math.random() - 1) * (x.el ? 170 : 190), () => hit(x)); } // its timing is good, not perfect
    }
  }
}
