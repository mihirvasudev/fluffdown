import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { fit, loopOf, measure } from '../tools/sound.mjs';
let has = true; try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { has = false; }
test('a song that comes back at the wrong tempo is fitted to the beat', { skip: !has }, () => {
  const SR = 44100, real = 117.6, off = 0.21, n = SR * 60, x = new Float32Array(n * 2), kick = (t, v) => { const s = Math.round(t * SR); for (let i = 0; i < 9000 && s + i < n; i++) { const e = v * Math.exp(-i / 2500) * Math.sin(6.283 * 58 * i / SR); x[(s + i) * 2] += e; x[(s + i) * 2 + 1] += e; } };
  for (let b = 0; off + b * 60 / real < 60; b++) { kick(off + b * 60 / real, 0.6); if (b % 4 === 1) kick(off + (b + 0.75) * 60 / real, 0.25); } for (let i = 0; i < x.length; i++) x[i] += (Math.random() - 0.5) * 0.12;
  const f = path.join(os.tmpdir(), `beat-${process.pid}.wav`); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', '44100', '-i', '-', f], { input: Buffer.from(x.buffer) });
  const r = fit(f, 116), m = measure(r.x, 116), beat = 60 / 116, late = Math.min(m.first, beat - m.first); fs.rmSync(f);
  assert.ok(Math.abs(r.m.bpm - real) < 0.05, `measured ${r.m.bpm}`); assert.ok(Math.abs(m.bpm - 116) < 0.05, `fitted ${m.bpm}`);
  // compare with the true strike times, not just the detector's own opinion
  let worst = 0; for (const b of [8, 40, 100]) { const c = Math.round(b * beat * SR); let pk = 0, at = 0; for (let i = c - 5000; i < c + 5000; i++) { const v = Math.abs(r.x[i * 2]); if (v > 0.3 && !pk) { pk = v; at = (i - c) / SR; } } worst = Math.max(worst, Math.abs(at)); } assert.ok(worst < 0.03, `strike ${worst}s from the beat, detector says ${late}`);
  assert.equal(loopOf(r.x, 116, 32).length, Math.round(32 * beat * SR) * 2);
});
