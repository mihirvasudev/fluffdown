// npm run playtest: play on this computer and record yourself, so the camera tracking can be tested with a real person.
//
// ONLY EVER ON THIS COMPUTER. This program stands in front of a normal local game and adds a record button to the page on its way through.
// The game itself knows nothing about it: no line of this is in src/, server/ or shared/, so the real site cannot record anybody.
// It listens on this computer only (127.0.0.1), and saves to .recordings/, which git ignores. Nothing is sent anywhere. Never any sound.
//   --port=5193   where to play      --game=5192   use a game that is already running there (otherwise it starts one itself)
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const PORT = +(arg('port') || 5193), GAME = +(arg('game') || PORT + 1000), DIR = path.resolve(arg('dir') || path.join(root, '.recordings')), SELF = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
if (!arg('game')) { const p = spawn(process.execPath, ['server/index.js'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PORT: GAME, DATA_FILE: path.join(DIR, '.game', 'moderation.json') } }); process.on('exit', () => p.kill()); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit()); }

const NAME = /^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d$/, FILE = /^(cam-\d+\.webm|game-\d+\.webm|log\.jsonl)$/, MAX = 1.5e9, safe = (name, file) => NAME.test(name) && (file === undefined || FILE.test(file)) && path.join(DIR, name, file || '');
const text = (res, code, body, type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(body); };
const list = () => fs.readdirSync(DIR).filter((n) => NAME.test(n)).sort().reverse().map((n) => ({ n, files: fs.readdirSync(path.join(DIR, n)).filter((f) => FILE.test(f)).map((f) => ({ f, mb: +(fs.statSync(path.join(DIR, n, f)).size / 1e6).toFixed(1) })) }));
const shelf = () => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Your recordings</title><style>body{font:17px system-ui;max-width:900px;margin:32px auto;padding:0 16px;background:#fff6e6;color:#26202f}section{background:#fff;border:3px solid #26202f;border-radius:18px;padding:16px;margin:18px 0}video{width:48%;border-radius:10px;background:#000}button{font:inherit;padding:8px 16px;border:3px solid #26202f;border-radius:12px;background:#ffd23f;cursor:pointer}h2{margin:0 0 10px}</style><h1>Your recordings</h1><p>They are only on this computer, in the folder .recordings. <a href="/">Back to the game</a></p>${list().map(({ n, files }) => `<section><h2>${n.replace('_', ' at ').replace(/-(\d\d)-(\d\d)$/, ':$1:$2')}</h2>${files.filter((x) => x.f.endsWith('.webm')).map((x) => `<video controls muted preload="metadata" src="/__rec/file/${n}/${x.f}" title="${x.f}"></video> `).join('')}<p>${files.map((x) => `${x.f} ${x.mb} MB`).join(', ')}</p><button data-n="${n}">Delete this recording</button></section>`).join('') || '<p>Nothing yet.</p>'}<script>document.onclick=async(e)=>{const n=e.target.dataset?.n;if(n&&confirm('Delete this recording for good?')){await fetch('/__rec/delete/'+n,{method:'POST',headers:{'x-playtest':'1'}});location.reload()}}</script>`;

/** Everything under /__rec. Another website open in the same browser must not be able to use it, so writing needs our own header and our own address. */
function rec(req, res, u) {
  const [, , what, name, file] = u.pathname.split('/');
  if (req.method === 'GET') {
    if (what === 'page.js') return text(res, 200, fs.readFileSync(path.join(here, 'playtest-page.js')), 'text/javascript; charset=utf-8'); if (!what) return text(res, 200, shelf(), 'text/html; charset=utf-8');
    const f = what === 'file' && file && safe(name, file); if (!f || !fs.existsSync(f)) return text(res, 404, 'Not here'); const size = fs.statSync(f).size, r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), a = r ? +r[1] : 0, b = r && r[2] ? Math.min(+r[2], size - 1) : size - 1; if (a > b) return text(res, 416, '');
    res.writeHead(r ? 206 : 200, { 'content-type': f.endsWith('.webm') ? 'video/webm' : 'text/plain', 'content-length': b - a + 1, 'accept-ranges': 'bytes', 'cache-control': 'no-store', ...(r ? { 'content-range': `bytes ${a}-${b}/${size}` } : {}) }); return fs.createReadStream(f, { start: a, end: b }).pipe(res);
  }
  let same = false; try { same = SELF.has(new URL(req.headers.origin).host); } catch {} if (req.method !== 'POST' || !same || req.headers['x-playtest'] !== '1') return text(res, 403, 'No');
  if (what === 'delete') { const d = safe(name); if (d) fs.rmSync(d, { recursive: true, force: true }); return text(res, 200, 'ok'); }
  const f = what === 'add' && file && safe(name, file); if (!f) return text(res, 400, 'No'); fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 }); if (fs.existsSync(f) && fs.statSync(f).size > MAX) return text(res, 413, 'Full');
  const parts = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > 6e7) return req.destroy(); parts.push(d); }); req.on('end', () => { fs.appendFileSync(f, Buffer.concat(parts), { mode: 0o600 }); text(res, 200, 'ok'); }); // one piece at a time, in order: the page waits for each answer
}

const server = http.createServer((req, res) => {
  if (!SELF.has(req.headers.host)) return text(res, 403, 'Only on this computer'); const u = new URL(req.url, `http://localhost:${PORT}`); if (u.pathname === '/__rec' || u.pathname.startsWith('/__rec/')) return rec(req, res, u);
  const page = req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html'), headers = { ...req.headers }; if (page) { delete headers['accept-encoding']; delete headers['if-none-match']; delete headers['if-modified-since']; }
  const out = http.request({ host: '127.0.0.1', port: GAME, method: req.method, path: req.url, headers }, (r) => {
    if (!page || r.statusCode !== 200) { res.writeHead(r.statusCode, r.headers); return r.pipe(res); }
    const parts = []; r.on('data', (d) => parts.push(d)); r.on('end', () => { const html = Buffer.concat(parts).toString().replace('<head>', '<head><script src="/__rec/page.js"></script>'), h = { ...r.headers, 'cache-control': 'no-store' }; delete h['content-length']; delete h.etag; delete h['transfer-encoding']; res.writeHead(200, h); res.end(html); }); // first of all scripts: it has to be there before the game asks for the camera
  });
  out.on('error', () => { if (!res.headersSent) text(res, 502, 'The game is still starting. Reload in a moment.'); else res.destroy(); }); req.pipe(out);
});
server.on('upgrade', (req, sock, head) => { sock.on('error', () => {}); if (!SELF.has(req.headers.host)) return sock.destroy(); const s = net.connect(GAME, '127.0.0.1', () => { s.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`); if (head.length) s.write(head); s.pipe(sock).pipe(s); }); s.on('error', () => sock.destroy()); sock.on('close', () => s.destroy()); });
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken. Try --port=5203` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => console.log(`Play and record: http://localhost:${PORT}\nWatch or delete: http://localhost:${PORT}/__rec\nSaved in: ${DIR}`));
