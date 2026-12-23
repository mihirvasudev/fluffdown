// The referee. Runs on the server for online play and in the page for robot practice.
import { SONGS, END } from './songs.js';
import { WIN_POINTS, WIN, TOSS, num, cleanSwing, makeShot, gain, quality, blow, toss, kmh } from './tennis.js';
export { WIN_POINTS };

const PTS = [0, 100, 200, 300];
export const SUPERS = ['bighead', 'noodle', 'balloon', 'tiny'];

export class Match {
  // send(i, msg) delivers to player i. now() is the shared clock in ms.
  constructor({ game, song = 0, send, now = Date.now, onEnd = () => {}, wait = 25000 }) {
    Object.assign(this, { game, song, send, now, onEnd });
    this.ready = [false, false]; this.timers = new Set(); this.over = false; this.started = false;
    this.p = [0, 1].map(() => ({ score: 0, combo: 0, charge: 0, last: -1, best: 0, perfect: 0, free: -1, supers: 0, power: 0, lag: 100, fast: 0 }));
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
  // ---- tennis ---- a shot is fully described by one message, so both screens fly the same ball. The page only says how and when it swung; what comes of it is worked out here (shared/tennis.js).
  serve(who) {
    const [a, b] = this.p.map((p) => p.score), mood = a === WIN_POINTS - 1 && b === a ? 'deuce' : Math.max(a, b) === WIN_POINTS - 1 ? 'match' : '', lead = mood && a + b ? 2500 : TOSS.lead;
    this.turn = who; this.rally = 0; this.ball = null; this.serving = { at: this.now(), lead };
    this.all({ t: 'ev', k: 'serve', who, at: this.serving.at, lead, mood });
    this.guard(lead + 9000, () => this.shot(who, cleanSwing({ f: 0.3 }), this.now(), 0.4)); // auto-serve if idle
  }
  guard(ms, fn) { clearTimeout(this.g); this.timers.delete(this.g); this.g = this.after(ms, fn); }
  tennis(i, e) {
    if (this.turn !== i) return;
    const now = this.now(), at = now - num(now - e.at, 0, 500);
    if (e.k === 'hit') {
      if (this.serving) return this.shot(i, cleanSwing(e), at, Math.max(0.2, quality(toss(at - this.serving.at, this.serving.lead).err, TOSS.win)));
      const off = at - this.ball.at - this.ball.T, q = quality(off); if (Math.abs(off) > WIN * 1000 + 70) return; // nobody can hit a ball that is not there
      this.ball.el && q < blow(this.ball) ? this.point(1 - i, true) : this.shot(i, cleanSwing(e), at, q);
    } else if (e.k === 'miss' && this.ball) this.point(1 - i);
  }
  shot(i, sw, at, q) {
    const me = this.p[i], ago = this.now() - at, prev = this.serving ? null : this.ball; me.lag += (Math.min(300, ago) - me.lag) * 0.5; this.serving = null; this.rally++; this.turn = 1 - i;
    const s = this.ball = { by: i, at, rally: this.rally, ...makeShot(sw, { prev, q, power: me.power, rally: this.rally, lag: Math.min(600, Math.round(ago + this.p[1 - i].lag)) }) };
    me.best = Math.max(me.best, this.rally); if (q > 0.72) me.perfect++; if (s.el) me.supers++; me.fast = Math.max(me.fast, kmh(s)); me.power = s.el && s.lv < 2 ? 0 : Math.min(1, me.power + gain(s));
    this.all({ t: 'ev', k: 'shot', ...s, pw: this.p.map((p) => p.power) });
    this.guard(s.T - ago + 1500, () => this.point(i));
  }
  point(w, blown = false) {
    if (this.over || !this.ball) return;
    this.guard(1e7, () => {});
    const gold = this.p[0].score === WIN_POINTS - 1 && this.p[1].score === WIN_POINTS - 1, el = this.ball.el, lose = this.p[1 - w];
    this.ball = null; this.turn = -1; this.p[w].score++; lose.power = Math.min(1, lose.power + 0.12); // a little something for the one who lost it
    this.all({ t: 'ev', k: 'point', who: w, scores: this.p.map((p) => p.score), rally: this.rally, gold, el, blown, pw: this.p.map((p) => p.power) });
    const show = el ? 900 : 0; // time to watch somebody being blown across the court
    if (this.p[w].score >= WIN_POINTS) this.after(2600 + show, () => this.end());
    else this.after(2800 + show, () => this.serve(1 - w));
  }
  end() {
    if (this.over) return;
    const [a, b] = this.p;
    this.all({ t: 'end', scores: [a.score, b.score], winner: a.score === b.score ? -1 : a.score > b.score ? 0 : 1, stats: this.p.map(({ best, perfect, supers, fast }) => ({ best, perfect, supers, fast })) });
    this.stop(); this.onEnd();
  }
  stop() { this.over = true; for (const t of this.timers) clearTimeout(t); this.timers.clear(); }
}
