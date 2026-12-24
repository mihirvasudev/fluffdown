// Added to the page by tools/exam.mjs --real, on this computer only. It takes the place of the camera: the game asks for one and gets a film instead, and never the real one.
// The film runs through the page's own tracker, own worker and own models, in the mode of the game being examined. Every answer and every move goes back to the exam with the time of the picture it came from.
(() => {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), r4 = (v) => Math.round(v * 1e4) / 1e4, now = () => performance.now(), tell = (what, o) => fetch(`/__exam/${what}`, { method: 'POST', body: JSON.stringify(o) }).then((r) => (r.status === 200 ? r.json() : null)).catch(() => null);
  const errors = [], oops = (e) => { if (errors.length < 8) errors.push(String(e?.message || e).slice(0, 200)); }; addEventListener('error', (e) => oops(e.message)); addEventListener('unhandledrejection', (e) => oops(e.reason)); { const f = console.warn; console.warn = (...a) => { if (/camera|tracker/.test(a[0])) oops(a.join(' ')); f.apply(console, a); }; }

  // ---------- the camera that is a film ----------
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { alpha: false }), tracks = new Set(), md = navigator.mediaDevices;
  const push = () => { for (const t of tracks) if (t.readyState === 'live') t.requestFrame(); else tracks.delete(t); };
  if (md) { md.getUserMedia = async () => { const s = cv.captureStream(0); tracks.add(s.getVideoTracks()[0]); return s; }; md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'film', label: 'film', groupId: '' }]; }
  /** Every picture that was handed over: when (p, clock of the page) and what (m, seconds in the film). */
  let shown = [], clock = null, given = 0; const picture = (img, m) => { g.drawImage(img, 0, 0, cv.width, cv.height); shown.push({ p: now(), m }); if (shown.length > 240) shown.shift(); given++; push(); };
  /** Which picture was it? The newest one that had been handed over by then. Film seconds, or null before the film. */
  const which = (t) => { for (let i = shown.length - 1; i >= 0; i--) if (shown[i].p <= t + 1.5) return shown[i].m; return null; }, film = (t) => (clock ? clock.m + (t - clock.p) / 1000 : null);

  async function run(job) {
    const until = async (f, ms, what) => { const t = now(); while (!f()) { if (now() - t > ms) throw new Error(`${what} took longer than ${ms / 1000} s`); await wait(50); } };
    await until(() => window.__app?.tracker, 60000, 'The page'); const T = new window.__app.tracker.constructor(), mode = () => { if (job.game === 'fight') T.brawl(true); else if (job.game === 'zombies' || job.game === 'blast') T.play ? T.play(true) : T.hold(true); else T.hold(false); };
    const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.src = job.film; await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('The film cannot be played')); }); cv.width = v.videoWidth; cv.height = v.videoHeight;
    const moves = [], saw = [], held = [], light = [], lags = []; let cur = null, last = '', on = false, from = 0, answers = 0, up = [false, false];
    const move = (e, how) => { if (on && cur && cur.m !== null && cur.m >= from) moves.push({ how, m: e.m || 'swing', side: e.side, t: cur.m, heard: film(now()), v: e.v && r4(e.v), vx: e.vx && r4(e.vx), vy: e.vy && r4(e.vy), src: e.src, why: e.why, sure: e.sure && r4(e.sure), fix: e.fix || e.more || undefined }); };
    const state = () => { if (!on || !cur || cur.m === null || cur.m < from) return; const M = T.mover, H = T.hands, s = [M ? M.guard : T.body?.guard || (T.see === 'hand' && H?.guard), M ? M.charge : T.body?.charge || (T.see === 'hand' && H?.charge), H?.both, H?.aiming ?? (T.see === 'hand'), T.playing && T.head?.ok && Math.abs(T.head.turn) > 0.05, T.playing && T.head?.ok && Math.abs(T.head.lean) > 0.05].map((x) => (x ? 1 : 0)).join(''); if (s !== last) { last = s; held.push([cur.m, s]); } if (job.game === 'dance') for (const k of [0, 1]) { const a = T.act[k]; if (!up[k] && a > 1.1) { up[k] = true; move({ m: 'arm', side: k ? -1 : 1, v: a }, 'act'); } else if (up[k] && a < 0.5) up[k] = false; } };
    T.onMove = (e) => move(e, 'onMove'); T.onFix = (e) => move(e, 'onFix'); T.onHand = (e) => move(e, 'onHand'); T.onSwing = (e) => move(e, 'onSwing'); const { result, stir } = T;
    T.result = function (d) { answers++; const n = now(); cur = { m: which(d.t) }; if (on && cur.m !== null && cur.m >= from) { lags.push(n - d.t); const P = (l, z) => l && l.map((p) => (z ? [r4(p.x), r4(p.y), r4(p.z), r4(p.visibility ?? 1)] : [r4(p.x), r4(p.y), r4(p.z ?? 0)])); saw.push({ m: cur.m, heard: r4(film(n)), lm: d.lm === undefined ? undefined : P(d.lm, 1), wl: P(d.wl), hands: d.hands?.map((h) => ({ x: r4(h.x), y: r4(h.y), px: r4(h.px), py: r4(h.py), s: r4(h.s), open: r4(h.open) })), face: d.face === undefined ? undefined : P(d.face), only: d.only, play: d.play, more: d.more }); } const r = result.call(this, d); state(); return r; };
    if (stir) T.stir = function (o, t, n) { cur = { m: which(t) }; if (on && cur.m !== null && cur.m >= from && o?.light) light.push([cur.m, r4(o.light), o.box ? [o.box.x, o.box.y, o.box.w, o.box.h].map(r4) : 0]); const r = stir.call(this, o, t, n); state(); return r; };

    // The first picture stands still while everything loads. A real camera always trembles a little, so this one does too: otherwise the tracker takes it for a frozen camera
    v.currentTime = 0; await wait(200); let idle = setInterval(() => { g.drawImage(v, 0, 0, cv.width, cv.height); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},0.12)`; g.fillRect(Math.random() * cv.width, Math.random() * cv.height, 9, 9); } push(); }, 33);
    mode(); let bad = null; T.start().catch((e) => { bad = e; }); await until(() => T.state === 'on' || (bad && !T.wanted), 90000, 'The tracker'); if (bad && T.state !== 'on') throw bad; const a0 = answers; await until(() => answers > a0 + 25, 40000, 'The first answers'); await wait(2500);

    const U = job.uneven, dice = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; let n = 0, free = 0, late = [];
    for (const [a, b] of job.parts) {
      await tell('go', {}); clearInterval(idle); from = a; v.currentTime = Math.max(0, a - 1.5); await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 4000); }); if (!on) { mode(); on = true; } shown = []; let end; const done = new Promise((ok) => { end = ok; }), stopAt = Math.min(b, v.duration || 1e9); let id = 0;
      const frame = (p, meta) => { clock = { p: now(), m: meta.mediaTime }; if (meta.mediaTime >= stopAt || v.ended) return end(); id = v.requestVideoFrameCallback(frame); if (!U) return picture(v, meta.mediaTime); const k = n++; if (dice(k) < 0.35) return; const at = Math.max(free + 2, now() + 90 + dice(k + 0.5) * 160); free = at; const m = meta.mediaTime; createImageBitmap(v).then((img) => { late.push(setTimeout(() => { picture(img, m); img.close(); }, Math.max(0, at - now()))); }); };
      id = v.requestVideoFrameCallback(frame); v.onended = () => end(); await v.play(); const beat = setInterval(() => tell('beat', { at: v.currentTime, fps: Math.round(T.fps), health: T.health?.state, state: T.state }), 5000); await done; if (U) await wait(400); await wait(250); clearInterval(beat); v.pause(); v.cancelVideoFrameCallback(id);
      idle = setInterval(() => { g.drawImage(v, 0, 0, cv.width, cv.height); g.fillStyle = `rgba(128,128,128,${0.05 + Math.random() * 0.1})`; g.fillRect(Math.random() * cv.width, Math.random() * cv.height, 24, 24); push(); }, 33); from = 1e9; // between two parts nothing counts
    }
    clearInterval(idle); on = false; T.stop(); T.w?.terminate?.(); lags.sort((x, y) => x - y); return { moves, saw, held, light, given, answers: saw.length, lag: [lags[lags.length >> 1], lags[Math.floor(lags.length * 0.9)]].map((x) => Math.round(x || 0)), draw: Math.round(window.__app.fps || 0), how: T.cost?.how, errors };
  }
  addEventListener('load', async () => { let job = null; while (!(job = await tell('job', {}))) await wait(500); let r; try { r = await run(job); } catch (e) { r = { failed: String(e?.message || e), errors }; } await tell('done', { id: job.id, ...r }); location.reload(); });
})();
