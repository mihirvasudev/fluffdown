// What the practice draws on the glass: a finger, a key, a mouse, and the mirror that shows what the camera understands of you. Dots, a few lines and one arrow, never the video.
const INK = '#1a1220', PAPER = '#fff6e4', L = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`, svg = (s, v = '0 0 120 120') => `<svg viewBox="${v}" aria-hidden="true">${s}</svg>`;
export const FINGER = svg(`<path d="M44 118C28 108 22 95 23 85c5-6 13-2 18 5V26c0-12 18-12 18 0v28c5-4 13-3 15 3 6-3 13 0 14 6 6 0 10 5 9 12-1 14-7 21-10 43Z" fill="${PAPER}" ${L}/><path d="M59 54v16M74 58v14M88 64v11" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`);
export const CHEVRON = svg(`<path d="M30 10 80 60 30 110" fill="none" stroke="${INK}" stroke-width="40" stroke-linejoin="round" stroke-linecap="round"/><path d="M30 10 80 60 30 110" fill="none" stroke="currentColor" stroke-width="24" stroke-linejoin="round" stroke-linecap="round"/>`);
const cap = (label, w, hue) => `<rect x="${60 - w / 2}" y="32" width="${w}" height="78" rx="15" fill="${INK}"/><g class="tr-cap"><rect x="${60 - w / 2 + 2}" y="14" width="${w - 4}" height="74" rx="14" fill="${hue}" ${L}/><text x="60" y="${label.length > 1 ? 61 : 67}" text-anchor="middle" font-size="${label.length > 1 ? 27 : 46}">${label}</text></g>`;
const MOUSE = `<g class="tr-mouse"><rect x="32" y="18" width="56" height="86" rx="28" fill="${PAPER}" ${L}/><path class="tr-click" d="M34 52V46a26 26 0 0 1 24-26v32Z" fill="#ff5a3c" ${L}/><path d="M60 20v32M34 53h52" ${L}/></g>`;
/** Which key or button does it. */
export const KEY = { look: (d) => cap(d > 0 ? '→' : '←', 82, '#ffd21f'), hand: () => MOUSE, walk: () => cap('W', 82, '#ffd21f'), punch: () => cap('F', 82, '#ff8a5c'), magic: () => cap('G', 82, '#c79bff'), box: () => cap('J', 82, '#ff8a5c'), block: () => cap('Space', 118, '#7fc8ff'), dodge: () => cap('←', 82, '#ff9be0'), kick: () => cap('K', 82, '#a5f07a'), blast: (d, k) => (k ? cap('Enter', 118, '#ffd21f') : cap('E', 82, '#ffd21f')) };
export const keyPic = (id, d, k) => svg(KEY[id](d, k));

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), GO = '#3dff9a', SUN = '#ffd21f', HOT = '#ff6f59';
/** The mirror. Everything in it is made of numbers: where a face, hands or joints are. x runs to the player's right, y up, both in picture heights. */
export class Mirror {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.w = this.h = 0; }
  fit() { const r = Math.min(2, devicePixelRatio || 1), w = Math.round(this.cv.clientWidth * r), h = Math.round(this.cv.clientHeight * r); if (w && (w !== this.w || h !== this.h)) { this.w = this.cv.width = w; this.h = this.cv.height = h; } }
  dot(x, y, r, c) { const g = this.g; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fillStyle = c; g.fill(); }
  line(pts, w, c) { const g = this.g; g.lineCap = g.lineJoin = 'round'; for (const [k, s] of [[w * 1.6, INK], [w, c]]) { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.lineWidth = k; g.strokeStyle = s; g.stroke(); } }
  /** A fat arrow from here, that way. */
  arrow(x, y, dx, dy, c = GO, s = 1) { const g = this.g, a = Math.atan2(dy, dx), l = Math.hypot(dx, dy), t = this.h * 0.05 * s; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -t); g.lineTo(l - t * 2.4, -t); g.lineTo(l - t * 2.4, -t * 2.5); g.lineTo(l, 0); g.lineTo(l - t * 2.4, t * 2.5); g.lineTo(l - t * 2.4, t); g.lineTo(0, t); g.closePath(); g.lineJoin = 'round'; g.lineWidth = t * 1.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = c; g.fill(); g.restore(); }
  /** A dashed ring: put your hand here. */
  ring(x, y, r, on, t) { const g = this.g; g.save(); g.lineWidth = this.h * 0.03; g.strokeStyle = on ? GO : '#fff6e4'; g.setLineDash([r * 0.5, r * 0.35]); g.lineDashOffset = -t * r; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.restore(); }
  /**
   * s: { a: width of the picture for its height, face: { x, y, s (one cm), turn, nod } or null, hands: [{ x, y, fist }], body: 33 points or null, want: { hands: [[x, y]] in cm from the face, dx, near }, ok, t }
   */
  draw(s) {
    this.fit(); const { g, w, h } = this; if (!w) return; g.fillStyle = s.ok ? '#1f6b4c' : '#2f2440'; g.fillRect(0, 0, w, h); const { t } = s;
    // The picture is wide and the mirror is not: follow the face so that nobody is cut off.
    const z = h * 1.02, f = s.face, cx = f ? f.x : s.hands[0]?.x ?? s.a / 2; this.cx = this.cx === undefined ? cx : this.cx + (cl(cx, 0, s.a) - this.cx) * 0.2; const X = (x) => w / 2 + (x - this.cx) * z, Y = (y) => h - y * z * 0.98;
    if (s.body) { const P = s.body, on = (i) => P[i].v > 0.45, p = (i) => [X(P[i].x), Y(P[i].y)], b = h * 0.045; for (const [c, ...k] of [['#fff6e4', 24, 26, 28], ['#fff6e4', 23, 25, 27], [SUN, 11, 12, 24, 23, 11], [HOT, 12, 14, 16], ['#2fd6c3', 11, 13, 15]]) { const l = k.filter(on).map(p); if (l.length > 1) this.line(l, b, c); } for (const i of [15, 16]) if (on(i)) this.dot(...p(i), h * 0.06, GO); if (on(0)) this.face(...p(0), h * 0.085, 0, 0); }
    else if (f) {
      const u = f.s * z, r = Math.max(h * 0.1, u * 12), x = X(f.x), y = Y(f.y); // a head and shoulders, so it is clear that this is you
      g.beginPath(); g.ellipse(x, y + r * 3.1, r * 2.05, r * 1.7, 0, Math.PI, 0); g.lineTo(x + r * 2.05, h + 9); g.lineTo(x - r * 2.05, h + 9); g.closePath(); g.fillStyle = '#5b4a7a'; g.fill(); this.face(x, y, r, f.turn, f.nod);
      for (const q of s.want?.hands || []) this.ring(cl(x + q[0] * u, h * 0.13, w - h * 0.13), cl(y - q[1] * u, h * 0.13, h * 0.87), h * 0.11, s.ok, t);
      const bob = Math.sin(t * 7) * h * 0.02; if (s.want?.dx) { const d = s.want.dx; this.arrow(x + d * (r * 1.15 + bob), y, d * h * 0.28, 0); } if (s.want?.near) for (const d of [-1, 1]) this.arrow(x + d * (r * 1.12), y - r * 0.2, d * (h * 0.2 + bob), -h * 0.12 - bob * 0.6, GO, 0.8);
    } else if (!s.hands.length) { g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 4); this.face(w / 2, h * 0.5, h * 0.2, Math.sin(t * 1.5), 0, '#a99bc4'); g.globalAlpha = 1; }
    if (!s.body && s.big) { // only a hand in view (super fight): big enough to see whether it is open or a fist, with the way it should go
      const q = s.hands[0], W = s.want || {}; if (q) { const x = cl(X(q.x), h * 0.3, w - h * 0.3), y = cl(Y(q.y), h * 0.42, h * 0.72), b = Math.sin(t * 7) * h * 0.02; if (W.swipe) for (const d of [-1, 1]) this.arrow(x + d * (h * 0.22 + b), y, d * h * 0.24, 0); if (W.near) for (const d of [-1, 1]) this.arrow(x + d * h * 0.21, y - h * 0.1, d * (h * 0.17 + b), -h * 0.14 - b, GO, 0.8); if (W.grip) this.ring(x, y, h * (0.27 + b * 0.002), s.ok, t); this.hand(x, y, h * 0.17, q.fist); } return; }
    for (const q of s.body ? [] : s.hands) { const x = cl(X(q.x), h * 0.06, w - h * 0.06), y = cl(Y(q.y), h * 0.06, h * 0.94); this.hand(x, y, h * 0.1, q.fist); }
  }
  hand(x, y, r, fist) { const g = this.g; if (!fist) for (let i = 0; i < 4; i++) this.line([[x, y], [x + (i - 1.5) * r * 0.5, y - r * (1.35 - Math.abs(i - 1.4) * 0.12)]], r * 0.36, GO); this.dot(x, y, r * 0.95, fist ? HOT : GO); g.globalAlpha = 1; }
  /** A round face whose nose shows where it looks. */
  face(x, y, r, turn, nod, c = SUN) { const g = this.g, k = cl(turn, -1, 1) * r * 0.5, v = -cl(nod, -1, 1) * r * 0.35; this.dot(x, y, r * 1.12, c); g.fillStyle = INK; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x + k + e * r * 0.32, y - r * 0.12 + v, r * 0.11, r * 0.17, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(x + k * 1.7, y + r * 0.16 + v, r * 0.17, 0, 7); g.fillStyle = HOT; g.fill(); g.lineWidth = r * 0.09; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(x + k, y + r * 0.3 + v, r * 0.3, 0.5, 2.64); g.stroke(); }
}
