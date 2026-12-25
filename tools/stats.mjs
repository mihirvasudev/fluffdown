// npm run stats: opens the numbers of the live game in your browser. Nobody types or sees a key: it is read from the app settings with your own `az login`, kept in this program's memory, and never shown.
// npm run stats -- --local          the numbers a game on this computer has counted (data/moderation-stats.json, or --file=...)
// npm run stats -- --demo           invented numbers, to see what the page looks like
// --port=5230 picks the port, --no-open does not open the browser. Settings: AZ_NAME, AZ_GROUP, AZ_HOST, as for npm run azure.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Stats, page } from '../server/stats.js';
import { lineNames } from '../server/files.js';
import { GAMES } from '../shared/games.js';
import { SONGS } from '../shared/songs.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3), has = (n) => process.argv.includes(`--${n}`), stop = (m) => { console.error(m); process.exit(1); };
const { AZ_NAME: NAME = 'fluffdown', AZ_GROUP: GROUP = 'rg-fluffdown', AZ_HOST: HOST = 'fluffdown.com' } = process.env;

/** Sixty invented days: a quiet start, then a busy one when a trailer is posted. The same every time. */
export function demo(now = Date.now()) {
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), st = new Stats({ wait: 1e9 }), G = Object.keys(GAMES), part = (n, w) => { const all = w.reduce((a, b) => a + b, 0); return w.map((x) => Math.floor(n * x / all * (0.88 + rnd() * 0.24) + rnd())); };
  const fill = (n, far, phone, late) => { // late: from the day on when we also counted when a page was closed
    const t = {}, put = (p, keys, v) => keys.forEach((k, i) => { if (v[i]) t[`${p}${k}`] = v[i]; }), five = [0, 1, 2, 3, 4], play = Math.round(n * 0.86); t.visit = n; t.people = Math.round(n * 0.83); t.players = Math.round(n * 0.6);
    put('step:', ['town', 'tap', 'pick', 'start', 'end', 'again'], [0.93, 0.84, 0.71, 0.64, 0.5, 0.31].map((x) => Math.round(n * x))); put('back:', ['new', 'next', 'week', 'month', 'long'], part(n * 0.9, [66, 14, 12, 6, 2])); put('from:', ['direct', 'x', 'trailer', 'reddit', 'search', 'room', 'other'], part(n, [38, 19, 14, 6, 5, 14, 4]));
    put('town:', five, part(n * 0.9, far ? [8, 25, 37, 21, 9] : [34, 41, 18, 5, 2])); put('size:', five, part(n * 0.9, [30, 8, 34, 24, 4])); put('ping:', five, part(n * 0.85, far ? [2, 5, 18, 58, 17] : [46, 33, 15, 5, 1])); put('cam:', ['yes', 'no', 'none'], part(n * 0.66, [72, 24, 4])); t.err = Math.round(n * 0.02); t.drop = Math.round(n * 0.05); t.track = Math.round(n * 0.015); t.room = Math.round(n * 0.12); t.friend = Math.round(n * 0.07); t.invite = Math.round(n * 0.08); put('world:', ['hide:open', 'hide:end', 'turn:open', 'turn:end'], [0.24, 0.13, 0.17, 0.08].map((x) => Math.round(n * x)));
    part(play, [30, 26, 20, 9, 15]).forEach((m, i) => {
      const g = G[i], bot = Math.round(m * 0.68), duo = m - bot, eb = Math.round(bot * 0.79), ed = Math.round(duo * 0.86); if (!m) return; put(`start:${g}:`, ['bot', 'duo'], [bot, duo]); put(`end:${g}:`, ['bot', 'duo'], [eb, ed]); t[`secs:${g}`] = (eb + ed) * [98, 134, 312, 171, 142][i]; put(`quit:${g}:`, [0, 1, 2, 3, 'lost'], part(m - eb - ed, [[34, 28, 14, 8, 16], [40, 24, 15, 9, 12], [18, 20, 22, 28, 12], [25, 27, 20, 14, 14], [30, 30, 16, 10, 14]][i]));
      if (GAMES[g].team) put(`res:${g}:`, ['win', 'lose'], part(eb + ed, [55, 45])); else { put(`res:${g}:`, ['win', 'lose', 'tie'], part(eb, [58, 40, 2])); put(`res:${g}:`, ['duo', 'draw'], part(ed, [97, 3])); [0.4, 0.22, 0.15, 0.11, 0.07, 0.05].forEach((x, j) => { const k = Math.round(eb * x), w = Math.floor(k * [0.97, 0.87, 0.62, 0.64, 0.69, 0.72][j] + (eb * 7 + j * 3) % 10 / 10); put(`pride:${g}:${j}:`, ['win', 'lose'], [w, k - w]); }); }
      const who = m + duo; t[`play:${g}`] = who; put(`ctl:${g}:`, ['body', 'arm', 'hand', 'touch', 'keys'], [[0.48, 0.17, 0, 0.36, 0.14], [0.3, 0.33, 0, 0.35, 0.12], [0, 0, 0.55, 0.38, 0.21], [0, 0, 0.51, 0.4, 0.23], [0.35, 0, 0.4, 0.28, 0.12]][i].map((x) => Math.round(who * x))); put(`fps:${g}:`, five, part(who, phone ? [3, 9, 22, 30, 36] : [1, 3, 9, 17, 70])); put(`first:${g}:`, [0, 1, 2, 3, 'none'], [[0.61, 0.22, 0.05, 0.01, 0.11], [0.34, 0.33, 0.09, 0.03, 0.21], [0.22, 0.51, 0.12, 0.04, 0.11], [0.19, 0.38, 0.15, 0.05, 0.23], [0.58, 0.27, 0.04, 0.01, 0.1]][i].map((x) => Math.round(who * x))); if (late) { const l = t[`quit:${g}:lost`] || 0, a = Math.round(l * 0.5), b = Math.round(l * 0.3); put(`gone:${g}:`, [0, 1, 2], [a, b, l - a - b]); }
      if (i < 2) put(`guide:${g}:`, ['done', 'skip'], part(m * 0.4, [70, 30])); if (!i) part(m, SONGS.map((_, j) => 20 - j + rnd() * 9)).forEach((x, j) => { if (x) t[`song:${SONGS[j].id}`] = x; }); if (g === 'zombies') part(ed * 2 + eb, Array.from({ length: 14 }, (_, j) => [4, 9, 14, 16, 18, 12, 9, 6, 4, 4, 2, 1, 1, 1][j])).forEach((x, j) => { if (x) t[`wave:${j + 1}`] = x; });
    }); return t;
  };
  st.live = () => ({ people: 23, playing: 9 }); for (let i = 59; i >= 0; i--) {
    const k = new Date(now - i * 864e5).toISOString().slice(0, 10), wd = new Date(now - i * 864e5).getUTCDay(), base = (46 + (59 - i) * 1.9) * (wd % 6 ? 1 : 1.35) * (0.85 + rnd() * 0.3) + (i < 13 ? 420 * Math.exp(-(12 - i) / 3.2) : 0), n = Math.round(base * (i ? 1 : 0.6)), d = { t: {}, d: {}, c: {}, k: {}, e: {}, peak: Math.round(n / 14) }, add = (o, x) => { for (const y in x) o[y] = (o[y] || 0) + x[y]; };
    for (const [c, w, far] of [['in', 0.31], ['us', 0.27, 1], ['gb', 0.09, 1], ['earth', 0.13], ['br', 0.07, 1], ['de', 0.05, 1], ['jp', 0.04], ['other', 0.04]]) { const v = Math.max(1, Math.round(n * w)), a = fill(v, far, 1, i < 4); d.c[c] = a; d.k[`c:${c}`] = a.people; add(d.t, a); } for (const [c, w] of [['phone', 0.71], ['desk', 0.29]]) { d.d[c] = fill(Math.round(n * w), 0, c === 'phone', i < 4); d.k[`d:${c}`] = d.d[c].people; }
    if (n > 300) d.t.full = 1; const er = d.t.err || 0; if (er) d.e = i < 4 ? { 'TypeError main-BqadbED6.js 44:18213': Math.ceil(er * 0.6), ...(er > 2 ? { 'NotSupportedError main.js 41:20486': Math.floor(er * 0.4) } : {}) } : { 'TypeError main.js 44': er }; if (i) d.shut = 1; st.days[k] = d;
  } return st;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let ask; // (question) => [status, text]
  if (has('demo')) { const s = demo(); ask = (q) => [200, JSON.stringify({ ...s.view(q.days, q.who), demo: true })]; }
  else if (has('local')) { const file = path.resolve(arg('file') || path.join(root, 'data', 'moderation-stats.json')); if (!fs.existsSync(file)) stop(`Nothing counted yet: ${file} does not exist.`); ask = (q) => { const s = new Stats({ wait: 1e9 }); s.live = () => ({}); s.days = s.shape(JSON.parse(fs.readFileSync(file, 'utf8'))); clearInterval(s.T); clearInterval(s.H); return [200, JSON.stringify({ ...s.view(q.days, q.who), local: true })]; }; } // read only: the game itself writes this file
  else {
    let key, at; try { ({ STATS_KEY: key, LINE_HOST: at } = Object.fromEntries(JSON.parse(execFileSync('az', ['webapp', 'config', 'appsettings', 'list', '-g', GROUP, '-n', NAME, '--query', "[?name=='STATS_KEY' || name=='LINE_HOST'].{name:name, value:value}", '-o', 'json', '--only-show-errors'], { stdio: ['ignore', 'pipe', 'ignore'] })).map((x) => [x.name, x.value]))); } catch { stop('Could not read the app settings. Run `az login` first, then try again.'); } if (!key) stop('The live game has no STATS_KEY yet. The next `npm run azure` makes one.');
    at = lineNames(at)[0] || HOST; // the numbers live at home, and the page may lie somewhere else (tools/edge.mjs): so the key only ever goes to home
    ask = async (q) => { const r = await fetch(`https://${at}/stats`, { method: 'POST', redirect: 'error', cache: 'no-store', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify({ days: q.days, who: q.who }), signal: AbortSignal.timeout(15000) }); return [r.ok ? 200 : 502, r.ok ? await r.text() : '{}']; };
  }
  const html = page({ title: '/title.woff2', body: '/body.woff2' }, true), font = { '/title.woff2': 'node_modules/@fontsource/shrikhand/files/shrikhand-latin-400-normal.woff2', '/body.woff2': 'node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2' };
  const srv = http.createServer((req, res) => {
    const end = (c, h, b) => res.writeHead(c, { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h }).end(b), port = srv.address().port, own = [`127.0.0.1:${port}`, `localhost:${port}`]; // only this page on this computer may ask: other websites open in the same browser may not
    if (!own.includes(req.headers.host) || (req.headers.origin && !own.some((o) => req.headers.origin === `http://${o}`)) || !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'])) return end(403, {}, 'No');
    if (req.method === 'GET' && req.url === '/') return end(200, html.head, html.body); if (req.method === 'GET' && Object.hasOwn(font, req.url)) { try { return end(200, { 'content-type': 'font/woff2' }, fs.readFileSync(path.join(root, font[req.url]))); } catch { return end(404); } }
    if (req.method !== 'POST' || req.url !== '/stats' || !req.headers.origin) return end(404, {}, 'Not found'); let b = ''; req.on('data', (d) => { if ((b += d).length > 1000) req.destroy(); }); req.on('end', async () => { try { const q = JSON.parse(b || '{}') || {}, [c, t] = await ask({ days: q.days, who: String(q.who || '') }); end(c, { 'content-type': 'application/json' }, t); } catch { end(502, { 'content-type': 'application/json' }, '{}'); } });
  });
  srv.on('error', (e) => stop(e.code === 'EADDRINUSE' ? 'That port is taken. Choose another with --port=.' : e.message)); srv.listen(+arg('port') || 0, '127.0.0.1', () => { const url = `http://127.0.0.1:${srv.address().port}/`; console.log(`${has('demo') ? 'Demo numbers' : has('local') ? 'Numbers from this computer' : 'Your numbers'}: ${url}\nLeave this running while you look. Ctrl+C stops it.`); if (!has('no-open')) execFile(...(process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]]), () => {}); });
}
