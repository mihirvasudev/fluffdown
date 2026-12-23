import { SONGS } from './songs.js';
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
      const hit = () => ev({ k: 'hit', x: Math.random() * 2 - 1, style: [0, 0, 0, 1, 2][Math.floor(Math.random() * 5)], q: 0.3 + Math.random() * 0.7, at: this.m.now() });
      if (x.k === 'serve' && x.who === 1) this.at(1300, hit);
      if (x.k === 'shot' && x.by === 0) { const hard = 0.05 + (x.style === 1 ? 0.13 : 0) + Math.abs(x.tx - x.fx) * 0.03 + x.rally * 0.012 + x.q * 0.06; const wait = x.at + x.T - this.m.now(); Math.random() < hard ? this.at(wait + 330, () => ev({ k: 'miss' })) : this.at(wait, hit); }
    }
  }
}
