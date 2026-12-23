// Country ranking. Only matches the server refereed count, and one player can only add so much a day.
export const DAILY_CAP = 40;
const DAY = 864e5, week = (now) => { const d = Math.floor(now / DAY); return d - ((d + 3) % 7); }; // Monday, UTC
export class Board {
  constructor(data = {}) { this.d = { week: 0, now: {}, all: {}, ...data }; this.today = new Map(); this.day = 0; }
  roll(now) { const w = week(now), d = Math.floor(now / DAY); if (this.d.week !== w) { this.d.week = w; this.d.now = {}; } if (this.day !== d) { this.day = d; this.today.clear(); } }
  /** result: 'win' | 'tie' | 'lose'. Returns the points that really counted. */
  add(id, country, result, bot, now = Date.now()) {
    this.roll(now); const want = bot ? (result === 'win' ? 1 : 0) : { win: 3, tie: 2, lose: 1 }[result], had = this.today.get(id) || 0, pts = Math.min(want, DAILY_CAP - had); if (pts <= 0) return 0;
    this.today.set(id, had + pts); for (const t of [this.d.now, this.d.all]) t[country] = (t[country] || 0) + pts; return pts;
  }
  list(which = 'now', now = Date.now()) { this.roll(now); return Object.entries(this.d[which]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
  place(country) { return this.list().findIndex(([c]) => c === country) + 1; }
  ends(now = Date.now()) { return (week(now) + 7) * DAY; }
}
