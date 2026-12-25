// The very first piece to run: it opens the line to the server while the game itself is still on its way.
// A plain file of its own on purpose. Inside src/boot.js it had to wait for a small helper file of the build, which stood in the queue behind the big ones: up to two seconds on a phone far away.
// src/net.js takes the line over. If nobody does, it goes after nine seconds.
(function () { if (window.__app) return; try { var ws = window.__early = new WebSocket((location.protocol === 'https:' ? 'wss' : 'ws') + '://' + location.host + '/play'); setTimeout(function () { if (window.__early === ws) { window.__early = null; ws.close(); } }, 9000); } catch (e) {} })();
