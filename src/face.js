// Faces are drawn, not modelled: a little ink drawing redrawn whenever the expression changes.
import { COLORS } from '../shared/catalog.js';
const INK = '#1a1220', S = 512, C = S / 2;
export function drawFace(g, look, ex, blink, lx, ly) {
  const telly = look.species === 6, snow = look.hat === 10, c1 = telly ? '#1f2c3a' : snow ? '#f6fbff' : COLORS[look.c1], c2 = COLORS[look.c2], line = telly ? '#d9fff2' : INK, k = telly;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c1; g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
  const E = (x, y, a, b, f, st, w = 11, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = w; g.stroke(); } };
  if (!telly) {
    g.fillStyle = c2; const m = snow ? 1 : look.pattern; if (snow) for (const s of [-1, 1]) E(C + s * 132, 318, 40, 27, '#ffb9c8'); // a snowman has cold cheeks and nothing else
    if (m === 0) { E(C - 62, 330, 112, 96, c2); E(C + 62, 330, 112, 96, c2); if (look.species !== 5) { g.beginPath(); g.moveTo(C - 30, 40); g.lineTo(C, 250); g.lineTo(C + 30, 40); g.fill(); } }
    if (m === 2) g.fillRect(C, 0, C, S);
    if (m === 3) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(C + s * 230, 190 + i * 62); g.lineTo(C + s * 128, 222 + i * 50); g.lineTo(C + s * 230, 228 + i * 62); g.fill(); }
    if (m === 4) E(C + 76, 226, 92, 100, c2); if (m === 5) for (const s of [-1, 1]) for (const [x, y] of [[96, 306], [124, 290], [118, 322]]) E(C + s * x, y, 8, 8, c2);
  } else { g.fillStyle = '#2b4152'; for (let y = 0; y < S; y += 26) g.fillRect(0, y, S, 9); }
  // ---- eyes ----
  const e = look.eyes, one = e === 5, eyes = one ? [0] : [-1, 1], wow = ex === 'wow', happy = ex === 'happy', oops = ex === 'oops';
  for (const s of eyes) {
    const x = C + s * 66, y = 226, a = one ? 96 : wow ? 62 : 56, b = (one ? 92 : wow ? 88 : 74);
    if (blink || (happy && e !== 5 && e !== 3)) { g.strokeStyle = line; g.lineWidth = 17; g.beginPath(); if (happy && !blink) { g.moveTo(x - 48, y + 26); g.quadraticCurveTo(x, y - 66, x + 48, y + 26); } else { g.moveTo(x - 46, y + 8); g.quadraticCurveTo(x, y + 26, x + 46, y + 8); } g.stroke(); continue; }
    if (e === 3) { E(x, y, wow ? 34 : 28, wow ? 50 : 42, line); E(x + 9, y - 16, 9, 12, telly ? '#1f2c3a' : '#fff'); continue; }
    g.save(); g.beginPath(); if (e === 2 && !wow) { g.moveTo(x - s * 58, y + 2); g.lineTo(x + s * 66, y - 62); g.quadraticCurveTo(x + s * 70, y + 62, x, y + 62); g.quadraticCurveTo(x - s * 52, y + 56, x - s * 58, y + 2); } else g.ellipse(x, y, a, b, 0, 0, 7); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.clip();
    const px = x + lx * (one ? 34 : 20) - (one ? 0 : s * 12), py = y + 12 + ly * 18;
    if (e === 4) { g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283 - 1.57, r = i % 2 ? 17 : 38; g.lineTo(px + Math.cos(q) * r, py + Math.sin(q) * r); } g.fill(); }
    else { const r = one ? 46 : wow ? 20 : 31; E(px, py, r, r * 1.28, INK); g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + r * 1.3, py - r * 1.7); g.lineTo(px + r * 0.15, py - r * 1.9); g.fill(); }
    if (e === 1 && !wow) { g.fillStyle = telly ? '#1f2c3a' : c1; g.fillRect(x - 80, y - 100, 160, 92); g.strokeStyle = line; g.lineWidth = 14; g.beginPath(); g.moveTo(x - 80, y - 6); g.lineTo(x + 80, y - 10); g.stroke(); }
    g.restore(); g.strokeStyle = line; g.lineWidth = 12; g.stroke();
  }
  // ---- brows carry the attitude ----
  if (!blink || ex !== 'smile') { g.strokeStyle = line; g.lineWidth = 19; for (const s of [-1, 1]) { const x = C + s * (one ? 62 : 70), y = one ? 104 : 128, up = wow ? -30 : 0, [i, o] = oops ? [-22, 20] : happy ? [-4, -4] : e === 2 ? [26, -22] : [s > 0 ? -10 : 12, s > 0 ? -16 : 2]; g.beginPath(); g.moveTo(x - s * 38, y + i + up); g.quadraticCurveTo(x + s * 6, y - 16 + up, x + s * 46, y + o + up); g.stroke(); } }
  // ---- nose + mouth ----
  if (![1, 5, 6, 4].includes(look.species) && !(look.hat > 8)) { /* antlers and the snowman bring their own nose */ g.fillStyle = k && !telly ? '#fff1d6' : INK; g.beginPath(); g.moveTo(C - 22, 296); g.quadraticCurveTo(C, 284, C + 22, 296); g.quadraticCurveTo(C + 6, 322, C, 322); g.quadraticCurveTo(C - 6, 322, C - 22, 296); g.fill(); }
  if (look.species === 5) return; const shark = look.species === 4, my = look.species === 1 ? 382 : 356; g.strokeStyle = k ? '#d9fff2' : INK; g.lineWidth = 13; const teeth = '#fffaf0';
  if (happy) { const w = shark ? 122 : 90; g.beginPath(); g.moveTo(C - w, my - 12); g.quadraticCurveTo(C, my + 14, C + w, my - 12); g.quadraticCurveTo(C + w * 0.8, my + 92, C, my + 92); g.quadraticCurveTo(C - w * 0.8, my + 92, C - w, my - 12); g.closePath(); g.save(); g.fillStyle = '#5a1024'; g.fill(); g.clip(); E(C + 8, my + 92, 54, 36, '#f4566a'); g.fillStyle = teeth; if (shark) for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(C + i * 24 - 13, my - 16); g.lineTo(C + i * 24, my + 30); g.lineTo(C + i * 24 + 13, my - 16); g.fill(); } else g.fillRect(C - w, my - 20, w * 2, 38); g.restore(); g.stroke(); }
  else if (wow) E(C, my + 22, 30, 42, '#5a1024', g.strokeStyle, 13);
  else if (oops) { g.beginPath(); g.rect(C - 62, my - 4, 124, 40); g.fillStyle = teeth; g.fill(); g.stroke(); g.lineWidth = 8; g.beginPath(); for (const x of [-31, 0, 31]) { g.moveTo(C + x, my - 4); g.lineTo(C + x + 5, my + 36); } g.moveTo(C - 62, my + 16); g.lineTo(C + 62, my + 16); g.stroke(); }
  else if (shark) { g.beginPath(); g.moveTo(C - 108, my - 6); for (let i = 0; i <= 9; i++) g.lineTo(C - 108 + i * 24, my + (i % 2 ? 26 : 2)); g.stroke(); }
  else if (snow) for (const [x, y, r] of [[-70, -8, 12], [-38, 14, 14], [0, 23, 15], [38, 14, 14], [70, -8, 12]]) E(C + x, my + y, r, r * 0.92, line); // coal
  else { g.beginPath(); g.moveTo(C - 46, my + 4); g.quadraticCurveTo(C + 8, my + 36, C + 66, my - 12); g.stroke(); g.beginPath(); g.moveTo(C + 56, my - 28); g.quadraticCurveTo(C + 76, my - 16, C + 76, my + 2); g.stroke(); }
}
