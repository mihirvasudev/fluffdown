import { MOVES, movePose } from '../shared/pose.js';
const cache = {};
/** Same art as a shared picture, so eighty cards cost twenty drawings. */
export function glyphImg(key, right) { const i = new Image(); i.src = cache[key + right] ||= glyph(key, 420, right, right).toDataURL(); i.alt = ''; return i; }
/** Move card art: an ink dancer. Screen-right arm in the accent colour, screen-left in paper. */
export function glyph(key, size = 240, right = '#f4402c', left = '#fff1d6') {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), p = movePose(key), e = MOVES[key][5] || {}, s = size / 2.55, INK = '#1a1220'; g.translate(size / 2, size * 0.95); g.scale(s, -s); g.lineCap = g.lineJoin = 'round';
  const dy = (e.y || 0) * 0.7, dx = (e.x || 0) * 0.35, st = Math.abs(dy) * 0.4; g.strokeStyle = INK; g.fillStyle = INK;
  for (const q of [-1, 1]) { const fx = q * (0.27 + st) + dx * 0.3, hx = dx + q * 0.09, hy = 0.8 + dy; g.lineWidth = 0.2; g.beginPath(); g.moveTo(hx, hy); g.lineTo((hx + fx) / 2 + q * (0.07 + st * 0.7), hy / 2 + 0.06); g.lineTo(fx, 0.12); g.stroke(); g.beginPath(); g.ellipse(fx + q * 0.07, 0.07, 0.17, 0.08, 0, 0, 7); g.fill(); }
  g.save(); g.translate(dx, 0.8 + dy); g.rotate(-(e.lean || 0)); g.beginPath(); g.moveTo(-0.15, -0.05); g.lineTo(0.15, -0.05); g.lineTo(0.25, 0.46); g.quadraticCurveTo(0, 0.62, -0.25, 0.46); g.fill();
  g.save(); g.translate(0.01, 0.86); g.rotate(-(e.tilt || 0) - 0.06); g.beginPath(); g.ellipse(0, 0, 0.27, 0.25, 0, 0, 7); g.fill(); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 0.25, 0.08); g.lineTo(q * 0.25, 0.42); g.lineTo(q * 0.04, 0.22); g.fill(); } g.fillStyle = '#fff1d6'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 0.04, 0); g.lineTo(q * 0.19, 0.07); g.quadraticCurveTo(q * 0.17, -0.09, q * 0.04, -0.06); g.fill(); } g.restore();
  for (const o of [6, 0]) { const q = o ? -1 : 1, L = 0.41, sx = q * 0.21, sy = 0.44, ex = sx + p[o] * L, ey = sy + p[o + 1] * L, m = Math.hypot(p[o + 3], p[o + 4]) || 1, hx = ex + p[o + 3] / m * L, hy = ey + p[o + 4] / m * L; for (const [col, w, r] of [[INK, 0.245, 0.17], [o ? left : right, 0.135, 0.115]]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke(); g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fill(); } }
  g.restore(); return c;
}
