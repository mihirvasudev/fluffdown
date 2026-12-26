import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { lineNames } from './server/files.js';
const hash = (b) => createHash('sha256').update(b).digest('base64url').replace(/[-_]/g, 'x').slice(0, 10), read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
// Serve MediaPipe's wasm ourselves so tracking code never comes from a third party. Its address carries the version, so browsers and CDNs may keep it for good.
const pkg = path.resolve('node_modules/@mediapipe/tasks-vision'), src = path.join(pkg, 'wasm'), MP = `/mp/${JSON.parse(read(path.join(pkg, 'package.json'))).version}`;
const files = fs.readdirSync(src).filter((f) => f.startsWith('vision_wasm_module')); // the worker is a module, so it never asks for the other build

// ---------- sound ----------
// public/audio stays the source: one mp3 per sound. The page gets them as a few packs, one per game or group of games that share them, each under a name that changes only when its content does.
const USES = { menu: ['main', 'town', 'room', 'friends'], dance: ['dance', 'lane', 'guide', 'gags', 'gags/flump', 'gags/dozy', 'gags/pardon', 'gags/clonk', 'gags/blip', 'gags/copycat', 'hic', 'hic/heads', 'hic/dance'], tennis: ['tennis', 'tennisfx', '../shared/tennis', 'guide', 'gags', 'gags/flump', 'gags/dozy', 'gags/pardon', 'gags/clonk', 'gags/blip', 'gags/copycat', 'hic', 'hic/heads', 'hic/tennis'], arena: ['arena', 'arenafx', 'arenafolk', 'arenaview', 'arenahit', 'arenaboss', 'arenabig', 'arenamini', 'arenafoes', 'arenafeel', 'arenarun', 'arenaon', 'arenapick', 'arenabeat', 'arenatoys', 'arenalaw1', 'arenalaw2', 'arenalaws', 'fair', '../shared/arena', '../shared/fair', 'gags', 'gags/fair', 'hic', 'hic/fair'], fight: ['fight', 'fightfx', 'fightgags', '../shared/bout', '../shared/body', 'hic', 'hic/heads', 'hic/fight'] };
const ENDING = /^(v_)?(win|lose|tie|who|cheer|roll)[abc]?$/; // every game ends with these, and nothing before a game needs them
const ALIAS = { pop: 'tap', back: 'shut', emote: 'chat', hit: 'smash', count: 'go' };
/** Which sounds each game asks for, read from its own source: every quoted word that is the name of a sound, and names built like `round${n}`. */
export function usesOf(names, text) {
  const words = new Set(), heads = []; for (const m of text.matchAll(/(['"`])([a-z]\w*)\1/g)) { words.add(m[2]); if (ALIAS[m[2]]) words.add(ALIAS[m[2]]); } for (const m of text.matchAll(/`([a-z]{3,})\$\{/g)) heads.push(m[1]);
  return names.filter((k) => { const b = k.replace(/^v_/, ''), c = b.replace(/[abc]$/, ''); return words.has(b) || words.has(c) || (/\d[abc]?$/.test(b) && words.has(b.replace(/\d[abc]?$/, ''))) || heads.some((h) => b.startsWith(h)); });
}
export function plan(man) {
  const names = Object.keys(man.fx), need = {}, home = {};
  for (const [g, l] of Object.entries(USES)) { const t = l.map((f) => read(`src/${f}.js`)).join('\n'); need[g] = g === 'menu' ? usesOf(names, (t.match(/\.(fx|say)\([^;]*?\)/g) || []).join('\n')).filter((k) => !ENDING.test(k)) : [...new Set([...usesOf(names, t), ...names.filter((k) => ENDING.test(k))])]; } // the menus mention every game by name, so there only real calls count
  for (const k of names) { const g = Object.keys(need).filter((x) => need[x].includes(k)); home[k] = g.includes('menu') ? 'menu' : g.join('-') || 'more'; } return { need, home };
}
const sounds = () => { const dir = path.resolve('public/audio'), man = JSON.parse(read(path.join(dir, 'manifest.json'))); for (const l of [man.fx, man.songs]) for (const k in l) if (!fs.existsSync(path.join(dir, `${k}.mp3`))) delete l[k]; return { dir, man, ...plan(man) }; };
const sound = {
  name: 'sound-packs',
  configureServer(s) { s.middlewares.use('/audio/manifest.json', (q, r) => { const { man, need } = sounds(); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ ...man, need })); }); }, // while developing: single files, same loading order
  generateBundle() {
    const { dir, man, need, home } = sounds(), put = (name, ext, b) => { const f = `assets/audio/${name}-${hash(b)}.${ext}`; this.emitFile({ type: 'asset', fileName: f, source: b }); return `/${f}`; }, by = {}; man.need = need; man.packs = {};
    for (const [k, p] of Object.entries(home)) (by[p] ||= []).push(k);
    for (const [p, l] of Object.entries(by)) { let at = 0; const all = l.map((k) => { const b = fs.readFileSync(path.join(dir, `${k}.mp3`)); Object.assign(man.fx[k], { pack: p, at, len: b.length }); at += b.length; return b; }); man.packs[p] = put(p, 'bin', Buffer.concat(all)); }
    for (const k in man.songs) man.songs[k].file = put(k, 'mp3', fs.readFileSync(path.join(dir, `${k}.mp3`))); for (const l of [man.fx, man.songs]) for (const k in l) l[k].secs = Math.round(l[k].secs * 1e5) / 1e5; put('sounds', 'json', Buffer.from(JSON.stringify(man)));
  },
};

// ---------- the page ----------
/** Everything the first screen needs starts loading together, straight from the page, instead of one after the other as each file is discovered. The style sheet sits at the end of the body so the logo shows before it arrives. */
const early = { name: 'early', apply: 'build', transformIndexHtml: { order: 'post', handler(html, { bundle, chunk, filename }) {
  if (filename && !/index\.html$/.test(filename)) return html; // other pages bring what they need themselves
  const all = Object.values(bundle), main = all.find((c) => c.type === 'chunk' && /\/src\/main\.js$/.test(c.facadeModuleId || '')); if (!main) return html; const js = new Set([main.fileName]); for (const f of js) for (const i of bundle[f]?.imports || []) js.add(i); js.delete(chunk?.fileName);
  const css = [...new Set([main, ...[...js].map((f) => bundle[f])].flatMap((c) => [...(c?.viteMetadata?.importedCss || [])]))], font = all.filter((c) => /(shrikhand-latin-400-normal|familjen-grotesk-latin-wght-normal).*\.woff2$/.test(c.fileName)).map((c) => c.fileName), snd = all.find((c) => /audio\/sounds-/.test(c.fileName))?.fileName;
  const head = [...[...js].map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`), ...css.map((f) => `<link rel="preload" as="style" crossorigin href="/${f}">`), ...font.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${f}">`), ...(snd ? [`<meta name="sounds" content="/${snd}">`] : [])].join('\n');
  return html.replace('/line.js', `/line.js?${hash(read('public/line.js'))}`).replace(/<link rel="(?:modulepreload|stylesheet)"[^>]*>\s*/g, '').replace('</head>', `${head}\n</head>`).replace('</body>', `${css.map((f) => `<link rel="stylesheet" crossorigin href="/${f}">`).join('')}\n</body>`);
} } };

/** LINE_HOST="live.example.com example.azurewebsites.net": the page comes from a machine near the visitor, and the game's line goes straight to home under these names (src/line.js: who goes there, and what the second name is for). They are written into every page, before public/line.js, which knocks at once. Without LINE_HOST nothing is written, and everything stays at one address. */
export function lineMeta(html, text) {
  if (!text?.trim()) return html; const l = lineNames(text), given = new Set(text.toLowerCase().trim().split(/[\s,]+/)); // a typing mistake here would leave everybody without a line, so it stops the build
  if (l.length !== given.size || !/^[^.]+\.[^.]+\./.test(l[0]) || !html.includes('<meta charset="utf-8" />')) throw new Error(`LINE_HOST="${text}" cannot be used. It takes names with spaces between them, and the first one has to lie below the address of the page: live.example.com for a page at example.com`);
  return html.replace('<meta charset="utf-8" />', (m) => `${m}\n<meta name="line" content="${l.join(' ')}">`);
}
const line = { name: 'line', apply: 'build', transformIndexHtml: (html) => lineMeta(html, process.env.LINE_HOST) };

// ---------- squeezing ----------
/** The big files are squeezed once here, so phones download about a quarter of the size. Results are kept next to node_modules: a file that has not changed is not squeezed again. */
let out = 'dist'; const br = promisify(zlib.brotliCompress), KEEP = path.resolve(process.env.SQUEEZE_DIR || 'node_modules/.cache/squeeze');
const squeeze = { name: 'squeeze', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir); }, closeBundle: { sequential: true, order: 'post', async handler() {
  if (!fs.existsSync(out)) return; fs.rmSync(path.join(out, 'audio'), { recursive: true, force: true }); fs.mkdirSync(KEEP, { recursive: true }); // the single sounds are all in the packs
  fs.writeFileSync(path.join(out, 'room.html'), read(path.join(out, 'index.html')).replace('id="boot"', 'id="boot" class="guest"')); // a friend's link: the same page without the four games on its cover (server/files.js)
  await Promise.all(fs.readdirSync(out, { recursive: true }).filter((f) => /\.(js|css|svg|wasm|json|html)$/.test(f)).map(async (f) => {
    const p = path.join(out, f), b = fs.readFileSync(p); if (b.length < 1400) return; const q = b.length > 4e6 ? 10 : 11, k = path.join(KEEP, `${hash(b)}-${q}.br`); let z; try { z = fs.readFileSync(k); } catch { z = await br(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: q, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } }); fs.writeFileSync(`${k}.${process.pid}`, z); fs.renameSync(`${k}.${process.pid}`, k); }
    if (z.length < b.length * 0.9) fs.writeFileSync(`${p}.br`, z);
  }));
} } };

/** The second of the new zombie worlds may be missing: the public copy of the game comes without it for a while. Then its page is not built and it has no card in the menu (src/monsters.js), and everything else is as always. */
const HIDE = fs.existsSync(path.resolve('nobody-home.html'));
/** The same for the hiccup of the zombie games (src/hic.js): without its file there is none in these games. */
const FAIR = fs.existsSync(path.resolve('src/hic/fair.js'));

export default defineConfig({
  ...(process.env.VITE_CACHE ? { cacheDir: process.env.VITE_CACHE } : {}),
  worker: { format: 'es' }, define: { __MP__: JSON.stringify(MP), __HIDE__: JSON.stringify(HIDE), __FAIR__: JSON.stringify(FAIR) },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500, modulePreload: { polyfill: false }, rolldownOptions: { input: { index: path.resolve('index.html'), turn: path.resolve('your-turn.html'), ...(HIDE ? { hide: path.resolve('nobody-home.html') } : {}) }, output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 9 }] } } } }, // three.js hardly ever changes, so it keeps its own long-lived file
  optimizeDeps: { include: ['@mediapipe/tasks-vision', 'three'] },
  plugins: [sound, early, line, squeeze, {
    name: 'mediapipe-wasm',
    configureServer(s) {
      s.middlewares.use(MP, (req, res, next) => {
        const f = files.find((x) => `/${x}` === req.url.split('?')[0]); if (!f) return next();
        res.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'application/wasm'); fs.createReadStream(path.join(src, f)).pipe(res);
      });
    },
    generateBundle() { for (const f of files) this.emitFile({ type: 'asset', fileName: `${MP.slice(1)}/${f}`, source: fs.readFileSync(path.join(src, f)) }); },
  }],
});
