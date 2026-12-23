// Serves the built game. The list of files is read once at start, so an address can only ever name a file that is on the list.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', wasm: 'application/wasm', mp3: 'audio/mpeg', json: 'application/json', woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', jpg: 'image/jpeg', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
/** What the page may load: only our own files, plus the body-tracking models from Google. Nothing can be framed, and no inline scripts run. */
export const guard = (host) => ({
  'content-security-policy': `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'${host ? ` wss://${host}` : ''} https://storage.googleapis.com/mediapipe-models/; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-opener-policy': 'same-origin', 'permissions-policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()', ...(host ? { 'strict-transport-security': 'max-age=31536000' } : {}),
});
export function files(dist, host) {
  const list = new Map(), safe = guard(host), walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (!f.endsWith('.br')) add(f); } };
  const add = (f) => { const url = `/${path.relative(dist, f).split(path.sep).join('/')}`, tag = createHash('sha1').update(fs.readFileSync(f)).digest('base64url').slice(0, 20), br = fs.existsSync(`${f}.br`); list.set(url, { f, br, tag, size: fs.statSync(f).size, brSize: br && fs.statSync(`${f}.br`).size, type: TYPES[f.split('.').pop()] || 'application/octet-stream', cache: url.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : url.endsWith('.html') ? 'no-cache' : 'public,max-age=3600,stale-while-revalidate=604800' }); };
  if (fs.existsSync(path.join(dist, 'index.html'))) walk(dist);
  const send = (req, res, p) => {
    if (!list.size) return res.writeHead(503).end('Run "npm run build" first');
    const x = list.get(p === '/' ? '/index.html' : p) || list.get(`${p}.html`) || (/\.[a-z0-9]+$/i.test(p) ? null : list.get('/index.html')); if (!x) return res.writeHead(404, { ...safe, 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('Not found');
    const br = x.br && /\bbr\b/.test(req.headers['accept-encoding'] || ''), etag = `"${x.tag}${br ? '-br' : ''}"`, h = { ...safe, 'content-type': x.type, 'cache-control': x.cache, etag, ...(x.br ? { vary: 'accept-encoding' } : {}) };
    if ((req.headers['if-none-match'] || '').includes(etag)) return res.writeHead(304, h).end();
    res.writeHead(200, { ...h, 'content-length': br ? x.brSize : x.size, ...(br ? { 'content-encoding': 'br' } : {}) }); if (req.method === 'HEAD') return res.end(); pipeline(fs.createReadStream(br ? `${x.f}.br` : x.f), res, () => {});
  };
  send.version = list.get('/index.html')?.tag; return send;
}
