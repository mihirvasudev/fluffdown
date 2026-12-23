// Country ranking. Only matches the server refereed count, and one player can only add so much a day.
export const DAILY_CAP = 40, NET_CAP = 200; // per player, and per home or office connection
const DAY = 864e5, week = (now) => { const d = Math.floor(now / DAY); return d - ((d + 3) % 7); }; // Monday, UTC
export class Board {
  constructor(data = {}) { this.d = { week: 0, now: {}, all: {}, ...data }; this.today = new Map(); this.day = 0; this.change = (fn) => fn(this.d); }
  roll(now) { const w = week(now), d = Math.floor(now / DAY); if (this.d.week !== w) { this.d.week = w; this.d.now = {}; } if (this.day !== d) { this.day = d; this.today.clear(); } }
  /** result: 'win' | 'tie' | 'lose'. Returns the points that really counted. */
  add(id, country, result, bot, now = Date.now(), net = null) {
    this.roll(now); const k = `net ${net}`, used = net ? this.today.get(k) || 0 : 0, want = bot ? (result === 'win' ? 1 : 0) : { win: 3, tie: 2, lose: 1 }[result], had = this.today.get(id) || 0, pts = Math.min(want, DAILY_CAP - had, NET_CAP - used); if (pts <= 0) return 0;
    this.today.set(id, had + pts); if (net) this.today.set(k, used + pts); const w = week(now); this.change((d) => { if (d.week !== w) { d.week = w; d.now = {}; } for (const t of [d.now, d.all]) t[country] = (t[country] || 0) + pts; }); return pts;
  }
  list(which = 'now', now = Date.now()) { this.roll(now); return Object.entries(this.d[which]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
  place(country) { return this.list().findIndex(([c]) => c === country) + 1; }
  ends(now = Date.now()) { return (week(now) + 7) * DAY; }
}
