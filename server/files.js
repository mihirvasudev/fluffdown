// Serves the built game. The list of files is read once at start, so an address can only ever name a file that is on the list.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', wasm: 'application/wasm', mp3: 'audio/mpeg', json: 'application/json', woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
/** What the page may load: only our own files, our own match servers, plus the body-tracking models from Google. Nothing can be framed, and no inline scripts run. */
export const guard = (host, relays = []) => ({
  'content-security-policy': `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'${host ? ` wss://${host}` : ''}${relays.map((u) => ` ${u}`).join('')} https://storage.googleapis.com/mediapipe-models/; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-opener-policy': 'same-origin', 'permissions-policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()', ...(host ? { 'strict-transport-security': 'max-age=31536000' } : {}),
});
/**
 * How long a copy may be kept, by the browser and by a CDN in front of us. Names under /assets/ and /mp/ carry their content or version, so those never change: keep them for good.
 * Pictures and icons have plain names: an hour in the browser, a day in the CDN, and an old copy may be shown while a new one is fetched. The page itself is always checked, so a new version is live at once.
 */
const keep = (url) => (/^\/(assets|mp\/\d[\w.-]*)\//.test(url) ? 'public,max-age=31536000,immutable' : url.endsWith('.html') ? 'no-cache' : 'public,max-age=3600,s-maxage=86400,stale-while-revalidate=604800');
/** The match servers as the policy wants them: sockets only, so nothing else can be fetched from there. */
const sockets = (l) => [...new Set(l.map((r) => { try { const u = new URL(r); return /^(http|ws)s?:$/.test(u.protocol) ? `${u.protocol.replace('http', 'ws')}//${u.host}` : ''; } catch { return ''; } }).filter(Boolean))];
export function files(dist, host, relays = []) {
  const list = new Map(), safe = guard(host, sockets(relays)), plain = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin' }, walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (!f.endsWith('.br')) add(f); } };
  const add = (f) => { const url = `/${path.relative(dist, f).split(path.sep).join('/')}`, body = fs.readFileSync(f), tag = createHash('sha1').update(body).digest('base64url').slice(0, 20), br = fs.existsSync(`${f}.br`), ext = f.split('.').pop(), small = body.length < 65536; list.set(url, { f, br, tag, size: body.length, brSize: br && fs.statSync(`${f}.br`).size, type: TYPES[ext] || 'application/octet-stream', cache: keep(url), head: ext === 'html' || ext === 'js' || ext === 'svg' ? safe : plain, raw: small ? body : null, sq: br && small ? fs.readFileSync(`${f}.br`) : null }); }; // scripts carry the policy too, because a worker obeys its own
  if (fs.existsSync(path.join(dist, 'index.html'))) walk(dist);
  const send = (req, res, p) => {
    if (!list.size) return res.writeHead(503).end('Run "npm run build" first');
    const x = list.get(p !== '/' ? p : /[?&]room=/.test(req.url) && list.has('/room.html') ? '/room.html' : '/index.html') || list.get(`${p}.html`) || (/\.[a-z0-9]+$/i.test(p) ? null : list.get('/index.html')); if (!x) return res.writeHead(404, { ...safe, 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('Not found');
    const br = x.br && /\bbr\b(?!\s*;\s*q=0(\.0*)?\s*(,|$))/.test(req.headers['accept-encoding'] || ''), etag = `"${x.tag}${br ? '-br' : ''}"`, h = { ...x.head, 'content-type': x.type, 'cache-control': x.cache, etag, ...(x.br ? { vary: 'accept-encoding' } : {}) };
    if ((req.headers['if-none-match'] || '').includes(x.tag)) return res.writeHead(304, h).end(); // a CDN may have repacked its copy; same content is same content
    res.writeHead(200, { ...h, 'content-length': br ? x.brSize : x.size, ...(br ? { 'content-encoding': 'br' } : {}) }); if (req.method === 'HEAD') return res.end(); const b = br ? x.sq : x.raw; if (b) return res.end(b); pipeline(fs.createReadStream(br ? `${x.f}.br` : x.f), res, () => {});
  };
  send.version = list.get('/index.html')?.tag; return send;
}
