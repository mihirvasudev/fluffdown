// What hangs in the world itself (a speech bubble, the sign over a portal, your friend's name, the arrows at the edge) keeps clear of what stands still on the glass: the buttons, the bar of a big one, your hearts.
const GAP = 6, WAIT = 0.3;
/** How far a box has to go in one direction (down, up, left, right) until it lies on nothing; null if there is no room for that within the picture. */
export function aside(b, list, way, W = 1e9, H = 1e9, top = -1e9) {
  let dx = 0, dy = 0;
  for (let n = 0; n <= list.length; n++) {
    const q = list.find((o) => b.left + dx < o.right + GAP && b.right + dx > o.left - GAP && b.top + dy < o.bottom + GAP && b.bottom + dy > o.top - GAP); if (!q) return [dx, dy];
    if (way === 'down') { dy = q.bottom + GAP - b.top; if (b.bottom + dy > H) return null; } else if (way === 'up') { dy = q.top - GAP - b.bottom; if (b.top + dy < top) return null; } else if (way === 'left') { dx = q.left - GAP - b.right; if (b.left + dx < 0) return null; } else { dx = q.right + GAP - b.left; if (b.right + dx > W) return null; }
  }
  return null;
}
const WAYS = ['down', 'left', 'right', 'up'], DOWNW = ['down'];
const FIXED = '.gbar .btn', OWN = '.ar-ready.on,.ar-boss.on,.ar-boss.on em,.ar-run,.ar-cash,.ar-hearts,.ar-fz.on,.ar-own svg,.ar-r', DOWN = '.ar-b,.ar-low button';
const PART = { bub: ['p', 0, 16], sgn: ['b,span', 42, 0], tag: ['.plate', 0, 0] }, SEES = { bub: ['sgn'], tag: ['sgn', 'bub'], sgn: [] };
export class Clear {
  constructor(g) { this.g = g; this.top = []; this.low = []; this.size = {}; this.at = {}; this.t = -9; }
  /** Where everything stands is looked up three times a second, not in every picture. */
  look() {
    const g = this.g, T = g.T; if (T < this.t + WAIT && T >= this.t) return; this.t = T; this.size = {}; const get = (root, q) => [...(root?.querySelectorAll?.(q) || [])].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 2);
    this.top = [...get(document, FIXED), ...get(g.root, OWN)]; this.low = [...get(document, FIXED), ...get(g.root, DOWN)];
  }
  /** x, y is the foot of the thing, in the middle. Signs and names go down; what somebody says takes the shortest way, and also leaves the circle and what hangs under it free. */
  foot(k, el, x, y, W, H) {
    this.look(); const [q, up, tail] = PART[k], g = this.g, z = this.size[k] ||= (() => { let w = 0, h = 0; for (const e of el.querySelectorAll(q)) { w = Math.max(w, e.offsetWidth || 0); h = Math.max(h, e.offsetHeight || 0); } if (k !== 'tag') return [w, h + up]; const e = el.querySelector?.('em'); /* the call for help stands above the name */ return e?.textContent ? [Math.max(w * 0.78, e.offsetWidth), 34 + e.offsetHeight] : [w * 0.78, h * 0.78]; })(); if (!z[0]) return [x, y];
    const b = { left: x - z[0] / 2, right: x + z[0] / 2, top: y - z[1], bottom: y + tail }, list = this.top.slice(); for (const n of SEES[k]) if (this.at[n]) list.push(this.at[n]); const most = list.slice(); if (k === 'bub' && g.cx_ > 0) list.push({ left: g.cx_ - 40, right: g.cx_ + 40, top: g.cy_ - 40, bottom: g.cy_ + 40 }, { left: g.cx_ - 94, right: g.cx_ + 22, top: g.cy_ + 40, bottom: g.cy_ + 88 });
    let to = [0, 0], best = 1e9; for (const l of [list, most]) { if (best < 1e9) break; /* no room at all: then at least off the buttons and the sign */ for (const way of k === 'bub' ? WAYS : DOWNW) { const d = aside(b, l, way, W, H * 0.8, 40); if (!d) continue; const far = Math.abs(d[0]) + Math.abs(d[1]) - (way === this.way ? 40 : 0); if (far < best) { best = far; to = d; if (k === 'bub') this.pick = way; } if (!d[0] && !d[1]) break; } } if (k === 'bub') this.way = to[0] || to[1] ? this.pick : '';
    this.at[k] = { left: b.left + to[0], right: b.right + to[0], top: b.top + to[1], bottom: b.bottom + to[1] }; return [x + to[0], y + to[1]];
  }
  gone(k) { this.at[k] = null; }
  /** A new sentence has a new size. */
  fresh(k) { this.size[k] = null; this.way = ''; }
  /** Arrows and faces at the edge: x, y from the middle of the picture, and half their size. */
  edge(x, y, w, h, W, H) { this.look(); const X = W / 2 + x, Y = H / 2 + y, l = this.low.slice(); for (const n of ['sgn', 'bub']) if (this.at[n]) l.push(this.at[n]); const d = aside({ left: X - w, right: X + w, top: Y - h, bottom: Y + h }, l, x > 0 ? 'left' : 'right', W); return d && Math.abs(d[0]) < Math.abs(x) ? x + d[0] : x; }
}
