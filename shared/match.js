// The referee. Runs on the server for online play and in the page for robot practice.
import { SONGS, END } from './songs.js';
import { DANCE } from './rivals.js';
import { WIN_POINTS, REACH, TOSS, num, cleanSwing, makeShot, gain, quality, win, need, leanTo, toss, kmh } from './tennis.js';
export { WIN_POINTS };

const PTS = [0, 100, 200, 300];
/** What a card is worth, on the page and here. A late one (never more than OK) keeps the streak going, but it does not make it longer and earns nothing extra for it. */
export function worth(q, beat, combo, late) { const l = !!late && q === 1, n = q ? combo + (l ? 0 : 1) : 0; return { combo: n, pts: Math.round(PTS[q] * (beat >= 128 ? 2 : 1) * (1 + (l ? 0 : Math.min(n, 20) * 0.05))) }; }
/** The first super: everybody has it full with their second card, however that one went, and it is the big head. If they do not use it, it goes off by itself at these beats, first the one on the left and then the other. */
export const GIFT = { card: 1, beat: [22.6, 23.6] };
export const SUPERS = ['bighead', 'noodle', 'balloon', 'tiny'];
/** A full super goes off by itself after so many ms, and with the last card at the latest: nobody ever takes one home. Decided here, so both pages see the same. */
export const SUPER_WAIT = 8000;
/** From the moment both are ready to the first ball or the first beat, in ms: long enough to see who is playing. FAST: the same two again, whom nobody has to introduce. */
export const LEAD = 3800, FAST = 2000;

export class Match {
  // send(i, msg) delivers to player i. now() is the shared clock in ms. lead: see LEAD.
  constructor({ game, song = 0, send, now = Date.now, onEnd = () => {}, wait = 25000, lead = LEAD }) {
    Object.assign(this, { game, song, send, now, onEnd, lead: num(lead, 1000, 10000, LEAD) });
    this.ready = [false, false]; this.timers = new Set(); this.over = false; this.started = false;
    this.p = [0, 1].map(() => ({ score: 0, combo: 0, charge: 0, last: -1, best: 0, perfect: 0, free: -1, supers: 0, full: 0, power: 0, lag: 100, fast: 0, lean: null })); this.slack = 1;
    this.after(wait, () => this.start());
  }
  /** A robot sits here: in the dance it sets off its own supers. pride: its step, 0 to 5, if it is one of the six. */
  bot(i, pride = null) { this.p[i].bot = true; this.p[i].pull = DANCE[pride]?.pull ?? 1; }
  after(ms, fn) { const t = setTimeout(() => { this.timers.delete(t); try { if (!this.over) fn(); } catch (err) { console.error('match step failed', err); this.stop(); } }, ms); this.timers.add(t); return t; }
  all(m) { this.send(0, m); this.send(1, m); }
  setReady(i) { this.ready[i] = true; if (this.ready[0] && this.ready[1]) this.start(); }
  start() {
    if (this.started) return; this.started = true;
    this.t0 = this.now() + this.lead;
    this.all({ t: 'start', at: this.t0 });
    if (this.game === 'dance') {
      this.s = SONGS[this.song]; this.beatMs = 60000 / this.s.bpm;
      this.after(this.lead + END * this.beatMs, () => { this.p.forEach((_, i) => this.spare(i)); this.end(); });
    } else { this.rally = 0; this.after(this.lead, () => this.serve(Math.random() < 0.5 ? 0 : 1)); }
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
      const { combo, pts } = worth(e.q, c[0], me.combo, e.l); me.combo = combo; me.best = Math.max(me.best, me.combo); if (e.q === 3) me.perfect++;
      const was = me.charge, gift = !me.full && e.i >= GIFT.card; me.score += pts; me.charge = gift ? 1 : Math.min(1, was + [0, 0.05, 0.09, 0.14][e.q]);
      if (me.charge >= 1 && was < 1) { const n = ++me.full; me.fx = this.load(me); this.after(gift ? Math.max(1500, Math.min(SUPER_WAIT, (GIFT.beat[i] - beat) * this.beatMs)) : SUPER_WAIT, () => { if (n === me.full) gift ? this.boom(i) : this.spare(i); }); }
      this.all({ t: 'ev', k: 'g', who: i, q: e.q, pts, score: me.score, combo: me.combo, charge: me.charge, ...(me.charge >= 1 && { fx: me.fx }) }); if (e.i === this.s.chart.length - 1) this.after(250, () => this.spare(i));
    } else if (e.k === 'f') {
      const b = Math.floor(beat), from = i ? 112 : 96;
      if (e.b <= me.free || e.b < from || e.b >= from + 16 || Math.abs(b - e.b) > 4 || !Number.isInteger(e.b)) return;
      me.free = e.b; const v = me.cords ? this.tug(me, e.b) : num(e.v, 0, 1), pts = Math.round(v * 200); me.score += pts;
      this.all({ t: 'ev', k: 'f', who: i, v, pts, score: me.score });
    } else if (e.k === 'super') this.boom(i);
    else if (e.k === 'pull' && [0, 1, 2, 3, 4, 5].includes(e.m) && this.p[1 - i].bot && beat > (i ? 95 : 111) && beat < (i ? 112 : 128)) { const o = this.p[1 - i], b = Math.floor(beat); o.cords ||= {}; if (e.m < 4) o.cords[b] = (o.cords[b] || 0) + 1; if (e.m === 5) o.apart ??= b; }
  }
  /** In a robot's solo you hold the strings (src/strings.js), and its points come from that. The page says `pull` and m: which string, 0 to 3; 4: you have hold of them; 5: the solo is over early. How good beat b was then, 0 to 1: nothing if nobody pulled. A page that never says it leaves the points to the robot, as before. */
  tug(o, b) { const n = o.cords[b] || 0; return n && !(b >= o.apart) ? Math.min(o.pull > 1 ? 1 : 0.85, (0.3 + 0.14 * n) * (o.pull ?? 1)) : 0; }
  /** Which one it will be, so that the button can show it: first the big head, then the others out of a bag, and never the same twice running. */
  load(me) { if (!me.had) return (me.had = ['bighead'])[0]; let l = SUPERS.filter((x) => !me.had.includes(x)); if (!l.length) { l = SUPERS.filter((x) => x !== me.had.at(-1)); me.had = []; } const x = l[Math.floor(Math.random() * l.length)]; me.had.push(x); return x; }
  /** The one place a super comes from, asked for or by itself. */
  boom(i) { const me = this.p[i]; if (me.charge < 1) return; me.charge = 0; me.supers++; me.score += 500; this.all({ t: 'ev', k: 'super', who: i, fx: me.fx || this.load(me), score: me.score }); }
  spare(i) { if (!this.p[i].bot) this.boom(i); }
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
    const now = this.now(), at = now - num(now - e.at, 0, 500), me = this.p[i];
    if (e.k === 'hit') {
      // w: swung in front of a camera, so a wider window. d: this player's usual delay; it is only believed within limits and moves a little at a time. o: how far off they were themselves; it can only make things worse.
      const w = !!e.w, R = REACH[w ? 1 : 0], d = me.lean = leanTo(me.lean, e.d, w);
      if (this.serving) { const up = toss(at - d - this.serving.at, this.serving.lead).err, own = num(e.o, -650, 650); return this.shot(i, cleanSwing(e), at, Math.max(0.2, quality(Math.abs(own) > Math.abs(up) ? own : up, TOSS.win))); }
      const s = this.ball, end = s.at + s.T, own = num(e.o, -R.early, R.late), off = at - d - end, o = Math.abs(own) > Math.abs(off) ? own : off, q = quality(o, win(w));
      if (now < end - win(w) * 1000 - 80 || off > R.late || now > end + R.hang) return; // nobody can hit a ball that is not there
      q < need(s) ? this.point(1 - i, true) : this.shot(i, cleanSwing(e), at, q, o);
    } else if (e.k === 'miss' && this.ball) this.point(1 - i);
  }
  shot(i, sw, at, q, o = 0) {
    const me = this.p[i], ago = this.now() - at, prev = this.serving ? null : this.ball; me.lag += (Math.min(300, ago) - me.lag) * 0.5; this.serving = null; this.rally++; this.turn = 1 - i;
    const s = this.ball = { by: i, at, rally: this.rally, ...(this.p.some((p) => p.score === WIN_POINTS - 1) && { mp: 1 }), ...makeShot(sw, { prev, q, o, power: me.power, rally: this.rally, slow: i ? this.slack : 1, lag: Math.min(600, Math.round(ago + this.p[1 - i].lag)) }) };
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
