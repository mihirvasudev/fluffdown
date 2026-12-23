// The referee. Runs on the server for online play and in the page for robot practice.
import { SONGS, END } from './songs.js';

const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
const PTS = [0, 100, 200, 300];
export const SUPERS = ['bighead', 'noodle', 'balloon', 'tiny'];
export const WIN_POINTS = 5;

export const shotTime = (style, q, rally, serve) => Math.max(820, (serve ? 1750 : 1550) / ([1, 1.35, 0.74][style] * (0.9 + 0.2 * q) * Math.min(1.5, 1 + rally * 0.028)));

export class Match {
  // send(i, msg) delivers to player i. now() is the shared clock in ms.
  constructor({ game, song = 0, send, now = Date.now, onEnd = () => {}, wait = 25000 }) {
    Object.assign(this, { game, song, send, now, onEnd });
    this.ready = [false, false]; this.timers = new Set(); this.over = false; this.started = false;
    this.p = [0, 1].map(() => ({ score: 0, combo: 0, charge: 0, last: -1, best: 0, perfect: 0, free: -1, supers: 0 }));
    this.after(wait, () => this.start());
  }
  after(ms, fn) { const t = setTimeout(() => { this.timers.delete(t); try { if (!this.over) fn(); } catch (err) { console.error('match step failed', err); this.stop(); } }, ms); this.timers.add(t); return t; }
  all(m) { this.send(0, m); this.send(1, m); }
  setReady(i) { this.ready[i] = true; if (this.ready[0] && this.ready[1]) this.start(); }
  start() {
    if (this.started) return; this.started = true;
    this.t0 = this.now() + 3800;
    this.all({ t: 'start', at: this.t0 });
    if (this.game === 'dance') {
      this.s = SONGS[this.song]; this.beatMs = 60000 / this.s.bpm;
      this.after(3800 + END * this.beatMs, () => this.end());
    } else { this.rally = 0; this.after(3800, () => this.serve(Math.random() < 0.5 ? 0 : 1)); }
  }
  event(i, e) {
    if (!this.started || this.over || !e) return;
    this.game === 'dance' ? this.dance(i, e) : this.tennis(i, e);
  }
  // ---- dance ----
  dance(i, e) {
    const me = this.p[i], beat = (this.now() - this.t0) / this.beatMs;
    if (e.k === 'g') {
      if (!Number.isInteger(e.i) || ![0, 1, 2, 3].includes(e.q)) return; const c = this.s.chart[e.i];
      if (!c || e.i <= me.last || Math.abs(beat - c[0]) > 4) return;
      me.last = e.i;
      me.combo = e.q ? me.combo + 1 : 0; me.best = Math.max(me.best, me.combo); if (e.q === 3) me.perfect++;
      const pts = Math.round(PTS[e.q] * (c[0] >= 128 ? 2 : 1) * (1 + Math.min(me.combo, 20) * 0.05));
      me.score += pts; me.charge = Math.min(1, me.charge + [0, 0.05, 0.09, 0.14][e.q]);
      this.all({ t: 'ev', k: 'g', who: i, q: e.q, pts, score: me.score, combo: me.combo, charge: me.charge });
    } else if (e.k === 'f') {
      const b = Math.floor(beat), from = i ? 112 : 96;
      if (e.b <= me.free || e.b < from || e.b >= from + 16 || Math.abs(b - e.b) > 4 || !Number.isInteger(e.b)) return;
      me.free = e.b; const pts = Math.round(num(e.v, 0, 1) * 200); me.score += pts;
      this.all({ t: 'ev', k: 'f', who: i, v: num(e.v, 0, 1), pts, score: me.score });
    } else if (e.k === 'super' && me.charge >= 1) {
      me.charge = 0; me.supers++; me.score += 500;
      this.all({ t: 'ev', k: 'super', who: i, fx: SUPERS[Math.floor(Math.random() * SUPERS.length)], score: me.score });
    }
  }
  // ---- tennis ---- a shot is fully described by one message, so both screens fly the same ball.
  serve(who) {
    this.turn = who; this.rally = 0; this.ball = null; this.serving = true;
    this.all({ t: 'ev', k: 'serve', who, at: this.now() });
    this.guard(9000, () => this.shot(who, { x: 0, style: 0, q: 0.5 }, 0)); // auto-serve if idle
  }
  guard(ms, fn) { clearTimeout(this.g); this.timers.delete(this.g); this.g = this.after(ms, fn); }
  tennis(i, e) {
    if (this.turn !== i) return;
    const now = this.now();
    if (e.k === 'hit') {
      if (!this.serving && (!this.ball || Math.abs(now - this.ball.at - this.ball.T) > 1200)) return;
      this.shot(i, { x: num(e.x, -1, 1), style: [0, 1, 2].includes(e.style) ? e.style : 0, q: num(e.q, 0, 1) }, num(now - e.at, 0, 450));
    } else if (e.k === 'miss' && this.ball) this.point(1 - i);
  }
  shot(i, e, ago) {
    const from = this.ball ? this.ball.tx : 0, wasServe = this.serving;
    this.serving = false; this.rally++; this.turn = 1 - i;
    this.p[i].best = Math.max(this.p[i].best, this.rally);
    this.ball = { by: i, at: this.now() - ago, T: shotTime(e.style, e.q, this.rally, wasServe), fx: from, tx: e.x * 3, style: e.style, q: e.q };
    this.all({ t: 'ev', k: 'shot', ...this.ball, rally: this.rally, serve: wasServe });
    this.guard(this.ball.T + 1500, () => this.point(i));
  }
  point(w) {
    if (this.over || !this.ball) return;
    this.guard(1e7, () => {});
    const gold = this.p[0].score === WIN_POINTS - 1 && this.p[1].score === WIN_POINTS - 1;
    this.ball = null; this.turn = -1; this.p[w].score++;
    this.all({ t: 'ev', k: 'point', who: w, scores: this.p.map((p) => p.score), rally: this.rally, gold });
    if (this.p[w].score >= WIN_POINTS) this.after(2600, () => this.end());
    else this.after(2800, () => this.serve(1 - w));
  }
  end() {
    if (this.over) return;
    const [a, b] = this.p;
    this.all({ t: 'end', scores: [a.score, b.score], winner: a.score === b.score ? -1 : a.score > b.score ? 0 : 1, stats: this.p.map(({ best, perfect, supers }) => ({ best, perfect, supers })) });
    this.stop(); this.onEnd();
  }
  stop() { this.over = true; for (const t of this.timers) clearTimeout(t); this.timers.clear(); }
}
