// The very first piece to run: it opens the line to the server while the game is still on its way.
// A plain file of its own on purpose. Inside src/boot.js it had to wait for a small helper file of the build, which stood in the queue behind the big ones: up to two seconds on a phone far away.
// src/net.js takes the line over. Home hangs up after ten silent seconds, so after nine we knock afresh, a few times: a very slow phone needs longer. Where the server is: the rule of src/line.js.
(function () { if (window.__app) return; try { var d = window.document, m = d && d.querySelector('meta[name=line]'), n = m ? m.content.split(' ')[0] : '', f = n.replace(/^[^.]*|:\d+$/g, ''), h = f && ('.' + location.hostname).slice(-f.length) === f ? n : location.host, k = 5; (function knock() { var ws = window.__early = new WebSocket((location.protocol === 'https:' ? 'wss' : 'ws') + '://' + h + '/play'); setTimeout(function () { if (window.__early !== ws) return; window.__early = null; ws.close(); if (--k) knock(); }, 9000); })(); } catch (e) {} })();
// Then the loading picture (index.html). Choosing a game works without this: here it is only confirmed. The cat reacts to the pointer.
(function (d) {
  if (!d || !window.matchMedia) return; let B, pet, n, T, H, held = 0, up = 0, slow; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, WITH = ['a duck', 'a bucket', 'a cake', 'a plunger', 'a cactus', 'himself', 'the F'];
  const say = () => { if (B.matches('.lost')) return; const g = B.dataset.g; B.querySelector('p').textContent = (slow ? 'Slow line. Still coming!' : g ? `${g[0].toUpperCase() + g.slice(1)}, coming up!` : 'Waking up the town…') + (B.dataset.n ? ` With ${WITH[n - 1]}.` : ''); };
  /** One movement after the other. */
  const act = (s, ms, then) => { clearTimeout(T); delete B.dataset.s; if (!s) return; void B.offsetWidth; B.dataset.s = s; T = setTimeout(then || act, ms); };
  const wear = () => { B.dataset.n = n = n % 7 + 1; say(); }, poke = () => { window.__poked = 1; if (calm) return wear(); act('flat', 560, () => { wear(); act('pop', 500); }); };
  const blow = () => { window.__poked = 1; held = performance.now(); act('puff', 3600, whizz); }, whizz = () => { if (!held) return; const ms = 1100 + Math.min(2600, performance.now() - held) * 0.5; held = 0; up = 1; B.style.setProperty('--d', `${ms}ms`); act('whizz', ms, () => act('dizzy', 1500)); };
  const look = (e) => { if (!B.isConnected || e.touches) return; /* listening to touchstart is what makes an iPhone show pressed buttons */ const r = pet.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, l = Math.max(Math.hypot(x, y), r.width / 2); B.style.setProperty('--x', x / l); B.style.setProperty('--y', y / l); };
  const pick = (g) => { B.dataset.g = g; for (const r of B.querySelectorAll('input')) r.parentNode.classList.toggle('on', r.value === g); say(); if (!calm) act('pop', 500); }; // .on: for browsers that do not know :has()
  const go = () => {
    B = d.querySelector('#boot'); pet = d.querySelector('#pet'); if (!pet) return; n = Math.random() * 7 | 0; if (/[?&]room=/.test(location.search)) B.classList.add('guest');
    let g = B.querySelector(':checked')?.value; try { g ||= sessionStorage.fd_pick; delete sessionStorage.fd_pick; } catch {} for (const r of B.querySelectorAll('input')) if (r.value === g) { r.checked = true; pick(g); } // src/boot.js remembers it when the page has to be fetched again
    B.addEventListener('change', (e) => pick(e.target.value)); B.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.type === 'radio') e.target.click(); }); // as on every other button
    for (const t of ['pointermove', 'pointerdown', 'touchstart']) d.addEventListener(t, look, { passive: true });
    pet.onpointerdown = () => { up = 0; if (!calm) H = setTimeout(blow, 260); }; pet.oncontextmenu = () => false; pet.onclick = () => { if (!up) poke(); up = 0; };
    for (const t of ['pointerup', 'pointercancel']) d.addEventListener(t, (e) => { clearTimeout(H); whizz(); if (t === 'pointerup' && !e.isPrimary && e.target.type === 'radio') e.target.click(); }); // two fingers at once make no click
    setTimeout(() => { if (!d.hidden && !B.matches('.q,.off')) { slow = 1; say(); } }, 10000);
  };
  /** As soon as the picture is there. The page itself calls itself finished two seconds later, because it waits for the styles of the game. */
  const at = () => { d.querySelector('#boot~*') || d.readyState !== 'loading' ? go() : setTimeout(at, 30); }; at();
})(window.document);
