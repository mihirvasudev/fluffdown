// The very first piece to run: it opens the line to the server while the game itself is still on its way.
// A plain file of its own on purpose. Inside src/boot.js it had to wait for a small helper file of the build, which stood in the queue behind the big ones: up to two seconds on a phone far away.
// src/net.js takes the line over. If nobody does, it goes after nine seconds.
(function () { if (window.__app) return; try { var ws = window.__early = new WebSocket((location.protocol === 'https:' ? 'wss' : 'ws') + '://' + location.host + '/play'); setTimeout(function () { if (window.__early === ws) { window.__early = null; ws.close(); } }, 9000); } catch (e) {} })();
// Then the loading picture (index.html) comes to life. Choosing a game works without this: here he only says so. The cat is a toy: his eyes follow you, a poke makes him flat, holding him blows him up.
(function (d) {
  if (!d || !window.matchMedia) return; let B, pet, n, T, H, held = 0, up = 0; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, WITH = ['a duck', 'a bucket', 'a cake', 'a plunger', 'a cactus', 'himself', 'the F'];
  const say = () => { const g = B.dataset.g; B.querySelector('p').textContent = (g ? `${g[0].toUpperCase() + g.slice(1)}, coming up!` : 'Waking up the town…') + (B.dataset.n ? ` With ${WITH[n - 1]}.` : ''); };
  /** One movement after the other. */
  const act = (s, ms, then) => { clearTimeout(T); delete B.dataset.s; if (!s) return; void B.offsetWidth; B.dataset.s = s; T = setTimeout(then || act, ms); };
  const wear = () => { B.dataset.n = n = n % 7 + 1; say(); }, poke = () => { window.__poked = 1; if (calm) return wear(); act('flat', 560, () => { wear(); act('pop', 500); }); };
  const blow = () => { window.__poked = 1; held = performance.now(); act('puff', 3600, whizz); }, whizz = () => { if (!held) return; const ms = 1100 + Math.min(2600, performance.now() - held) * 0.5; held = 0; up = 1; B.style.setProperty('--d', `${ms}ms`); act('whizz', ms, () => act('dizzy', 1500)); };
  const look = (e) => { if (!B.isConnected || e.touches) return; /* listening to touchstart is what makes an iPhone show pressed buttons */ const r = pet.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, l = Math.max(Math.hypot(x, y), r.width / 2); B.style.setProperty('--x', x / l); B.style.setProperty('--y', y / l); };
  const pick = (g) => { B.dataset.g = g; for (const r of B.querySelectorAll('input')) r.parentNode.classList.toggle('on', r.value === g); say(); if (!calm) act('pop', 500); }; // .on: for browsers that do not know :has()
  const go = () => {
    B = d.querySelector('#boot'); pet = d.querySelector('#pet'); if (!pet) return; n = Math.random() * 7 | 0; if (/[?&]room=/.test(location.search)) B.classList.add('room');
    let g = B.querySelector(':checked')?.value; try { g ||= sessionStorage.fd_pick; delete sessionStorage.fd_pick; } catch {} for (const r of B.querySelectorAll('input')) if (r.value === g) { r.checked = true; pick(g); } // src/boot.js remembers it when the page has to be fetched again
    B.addEventListener('change', (e) => pick(e.target.value)); B.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.type === 'radio') e.target.click(); }); // as on every other button
    for (const t of ['pointermove', 'pointerdown', 'touchstart']) d.addEventListener(t, look, { passive: true });
    pet.onpointerdown = () => { up = 0; if (!calm) H = setTimeout(blow, 260); }; pet.oncontextmenu = () => false; pet.onclick = () => { if (!up) poke(); up = 0; };
    for (const t of ['pointerup', 'pointercancel']) d.addEventListener(t, () => { clearTimeout(H); whizz(); });
  };
  /** As soon as the picture is there. The page itself calls itself finished two seconds later, because it waits for the styles of the game. */
  const at = () => { d.querySelector('#boot~*') || d.readyState !== 'loading' ? go() : setTimeout(at, 30); }; at();
})(window.document);
