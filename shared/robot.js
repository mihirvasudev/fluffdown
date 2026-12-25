import { SONGS, END } from './songs.js';
import { robotSwing, robotMiss, robotLevel, quality, need, win, num, TOSS, WIN_POINTS } from './tennis.js';
import { PRIDE, DANCE, isPride, isRival, rivalProfile } from './rivals.js';
import { FAST } from './match.js';
/**
 * What a page says when it wants to play a robot, checked like everything a page says. who: which of the six (rivals.js). pride: his step, which means nothing without one of the six. fast: the same one again.
 * Whatever is missing or makes no sense is left out, and with nothing left it is what it always was: a stranger, and the old robot. bot: the robot somebody has tapped in town; then he is the one, whatever `who` says.
 */
export const wanted = (m, bot = isRival(m?.who) ? rivalProfile(m.who) : undefined) => ({ bot, pride: bot && isPride(m.pride) ? m.pride : null, lead: m?.fast === true ? FAST : undefined });

/** On the dance floor, in ms. SOON: no result comes earlier than this after the beat. AFTER: so long after you he follows. LATE: longer than this he does not wait for you. FEW: with fewer cards than this you have hardly danced at all. SHY: how much wilder than yours his solo can be, of 1. */
const SOON = 160, AFTER = 250, LATE = 700, FEW = 6, SHY = 0.2;
/** How much of something there is at v: nothing up to `from`, all of it `over` further on. */
const part = (v, from, over) => num((v - from) / over, 0, 1);

/** The robot in the other seat. Lives beside the referee: on the server normally, in the page when offline. */
export class Robot {
  /** pride: 0 to 5 for a rival. Without it he plays like the robot from before there were rivals, stroke for stroke: that is what a page gets that does not know them. */
  constructor(match, { pride = null } = {}) { this.m = match; this.pride = isPride(pride) ? pride : null; this.T = new Set(); this.skill = 0.45; this.wait = 3500; this.full = 0; match.bot?.(1, this.pride); match.setReady(1); } // the newer games play their own robots
  at(ms, fn) { const t = setTimeout(() => { this.T.delete(t); try { fn(); } catch (err) { console.error('robot step failed', err); } }, Math.max(0, ms)); this.T.add(t); }
  stop() { for (const t of this.T) clearTimeout(t); this.T.clear(); }
  /** The page shows what his flaw does, so it hears of it before it happens. Only you do, and only if he is one of the six. */
  gag(yes, more) { this.m.send(0, { t: 'ev', k: 'gag', who: 1, yes, ...more }); }
  hear(x) {
    if (this.m.game === 'dance') { if (x.t === 'start') this.music(x.at); if (x.t === 'ev' && x.who === 0) this.watch(x); }
    if (this.m.game === 'tennis' && x.t === 'ev') { if (x.k === 'shot' && x.by === 0 && this.pride !== null) this.dare(x); else this.play(x); }
  }

  // ---- dance ----
  music(t0) {
    const s = SONGS[this.m.song], b = 60000 / s.bpm, left = t0 - this.m.now(), proud = this.pride !== null; Object.assign(this, { t0, b, chart: s.chart, saw: [], solo: [], did: -1, till: 0 });
    s.chart.forEach(([bt], i) => (proud ? this.at(left + bt * b + LATE, () => this.follow(i)) : this.at(left + bt * b + SOON, () => { const r = Math.random(); this.step(i, r < 0.2 ? 3 : r < 0.55 ? 2 : r < 0.83 ? 1 : 0); })));
    for (let k = 112; k < 128; k++) this.at(left + (k + 1) * b, () => { const you = this.solo[k - 112] || 0, v = 0.35 + Math.random() * 0.5; this.m.event(1, { k: 'f', b: k, v: !proud ? v : this.saw.filter((q) => q).length < FEW ? Math.max(0, you - 0.0125) : Math.min(v, you + SHY) }); }); // next to somebody shy he is not much wilder than they were, and next to somebody who has hardly landed a move a hair smaller
  }
  /** His result for a card. It keeps its super about as long as you keep yours, and never spoils the last moves with one. */
  step(i, q) {
    const { m } = this; m.event(1, { k: 'g', i, q }); if (m.p[1].charge < 1 || this.armed) return; this.armed = true; const wait = Math.max(1200, Math.min(8000, Math.max(this.wait, this.full && m.now() - this.full) * (0.8 + Math.random() * 0.4)));
    this.at(wait, () => { this.armed = false; if (m.now() - this.t0 < (END - 8) * this.b) m.event(1, { k: 'super' }); });
  }
  /** What you do. How you use your super he learns from every match; the rest only matters to one of the six. */
  watch(x) {
    const { m } = this, t = m.now(); if (x.k === 'g' && x.charge >= 1) this.full ||= t; if (x.k === 'super' && this.full) { this.wait += (t - this.full - this.wait) * 0.6; this.full = 0; }
    if (x.k === 'f') this.solo.push(x.v); if (x.k !== 'g' || this.pride === null) return; const i = m.p[0].last; this.last = this.saw[i] = x.q; this.at(Math.max(AFTER, this.t0 + this.chart[i][0] * this.b + SOON - t), () => this.follow(i));
  }
  /** One of the six waits for your result and follows it (DANCE in rivals.js). The score decides how often he takes a scene of his own and how careful he is. */
  follow(i) {
    if (i <= this.did) return; this.did = i; const { p } = this.m, { after, mind } = DANCE[this.pride], you = this.saw[i] ?? this.last ?? 0; let q = 0;
    if (you && i >= this.till) { let r = Math.random() * 100; const w = after[you - 1]; while (q < 3 && (r -= w[q]) >= 0) q++; if (q && Math.random() < 0.9 * part(p[0].score - p[1].score, ...mind)) q = 3; }
    this.step(i, q); const n = i + 1, next = this.chart[n]?.[0], gap = next - this.chart[i][0]; if (n > this.till && gap <= 4) this.at(this.t0 + (next - 2) * this.b - this.m.now(), () => this.idea(n)); // never two scenes in a row, and none that begins in a solo
  }
  /** Does he take a scene of his own at card i? It costs him n cards, and with them his streak: what that is worth depends on how good you are, because he is never much better. */
  idea(i) {
    const { p } = this.m, D = DANCE[this.pride], beat = this.chart[i][0], c = Math.min(20, p[1].combo), pace = this.saw.reduce((s, q) => s + q, 0) / (3 * i), risk = 7.5 * c * c * pace * (beat < 128 ? 1 : 2);
    if (Math.random() >= 0.8 * part(p[1].score - p[0].score - D.care * risk, -D.show, 800)) return; if (p[1].charge >= 1) { if (beat < END - 8) this.m.event(1, { k: 'super' }); return; } /* first the super he is holding */ const end = beat + D.long - (Math.random() < 0.5 ? 2 : 0); let n = 1; while (this.chart[i + n]?.[0] < end) n++; this.till = i + n; this.gag('trip', { i, n });
  }

  // ---- tennis ----
  /** It plays about as well as you do: kind to a beginner, slow balls to the middle first, and harder as you get better. */
  play(x) {
    const { m } = this, { p } = m, L = robotLevel(this.skill, p[0].score - p[1].score), kind = this.kind(L);
    if (x.k === 'shot' && x.by === 0 && !x.serve) this.learn(x);
    if (x.k === 'serve' && x.who === 1) this.at(x.lead + TOSS.top + (Math.random() < 0.3 ? TOSS.every : 0) + (Math.random() - 0.4) * 160, () => this.hit(null, L, kind, { at: m.now() }));
    if (x.k === 'shot' && x.by === 0) { const left = x.at + x.T - m.now(); Math.random() < robotMiss(x, x.rally, L) ? this.at(left + 330, () => m.event(1, { k: 'miss' })) : this.at(left + this.off(x, L), () => this.hit(x, L, kind, { at: m.now() })); }
  }
  kind(L) { const { p } = this.m; return Math.max(0, 1 - L * 1.5 - (p[0].score + p[1].score) * 0.1); }
  learn(x) { this.skill += (x.q * (0.8 + 0.2 * x.f) - this.skill) * 0.16; }
  /** Its timing is good, not perfect, and a gentle one gets a super back but never throws it back bigger. */
  off(x, L) { return x.el && L < 0.7 ? 150 + 50 * Math.random() : (Math.random() + Math.random() - 1) * (x.el ? 190 - 120 * L : 250 - 185 * L); }
  hit(x, L, kind, how) { const { m } = this, me = m.p[1]; m.slack = 1 + 0.28 * kind; if (L < 0.6) me.power = Math.min(0.9, me.power); m.event(1, { k: 'hit', ...robotSwing(x, me.power, Math.random, L), ...how }); }
  /**
   * One of the six at your ball (PRIDE in rivals.js). It is decided at your stroke whether his flaw costs him the ball or saves it, and you hear of it right behind the shot; `at` is when the ball arrives.
   * A ball he does not get, for whatever reason, is a trip: the point is yours 330 ms after `at`. A save is struck exactly at `at`, and then the ball does come back.
   */
  dare(x) {
    const { m } = this, { p } = m, lead = p[1].score - p[0].score, D = PRIDE[this.pride], at = x.at + x.T, left = at - m.now(); if (!x.serve) this.learn(x); const L = Math.max(D.floor, robotLevel(this.skill, -lead)), kind = this.kind(L); let o = this.off(x, L), clean = quality(o, win(0)) >= need(x);
    let trip = Math.random() < D.trip[lead < 0 ? 0 : lead && p[1].score === WIN_POINTS - 1 ? 5 : Math.min(4, lead + 1)], save = false; if (!trip && Math.random() < robotMiss(x, x.rally, L)) { save = Math.random() < D.save[Math.min(2, Math.max(0, -lead))]; trip = !save; }
    const must = this.must?.(); if (must === 'trip' || must === 'save') { trip = must === 'trip'; save = !trip; if (save) { o = 0; clean = true; } } // only for looking at the gags on one's own computer (main.js): no server ever sets it
    if (trip || !clean) { this.gag('trip', { at }); return this.at(left + 330, () => m.event(1, { k: 'miss' })); }
    if (save) this.gag('save', { at }); this.at(save ? left : left + o, () => this.hit(x, L, kind, save ? { at, o } : { at: m.now() })); // o: how clean it is does not change because he is exactly on time
  }
}
