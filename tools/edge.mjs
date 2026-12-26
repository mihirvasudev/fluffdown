// npm run edge: puts the page and all its files at Cloudflare, next door to the visitors. Home (the town, the matches, the ranking) stays where it is, and the page calls it by its second name, the line (tools/azure.mjs).
// Files cost nothing there, however many are asked for, as long as no script of ours runs. None does: there are only files, and one more file with rules for their headers.
// It takes .azure-pack/app/dist, the very files that home has, and only while home says that it runs this very version. So the order is: npm run azure (home), npm run azure -- --relays (match servers), npm run edge. The way back goes the other way round.
//   npm run edge -- --pack    only makes .edge/site and counts the rules. Touches nothing online.
//   npm run edge -- --try     puts it at try.<host> instead, as a Worker of its own that search engines are asked to leave alone.
//   npm run edge -- --check   looks whether the page next door is as it should be, and plays a match from there. (With --try: the one at try.<host>.)
//   npm run edge -- --back    shows the version before again. A matter of seconds, because all its files are still there.
//   npm run edge -- --off     tells how to give the page back to your own server. With --now it does so.
// Sign in once with: npx cf@1.3.0 auth login. Settings: EDGE_HOST (else AZ_HOST, else what went live last), EDGE_NAME (the Worker's name, else fluffdown), CF_BIN (where the program cf is, else npx fetches it), CLOUDFLARE_ACCOUNT_ID (only if you have several).
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { guard, keep, lineOf, PLAIN, versionOf } from '../server/files.js';
import { ask, days, health, lineAt, nap, open, page, real } from './net.mjs';

/** What Cloudflare takes, and how many versions we keep: pages that are still open ask for the pieces of their own version. */
export const MOST = { rules: 100, line: 2000, bytes: 25 * 2 ** 20, files: 20000, versions: 5 };
/** Paths that are not files but home itself. They need routes without a Worker, so that Cloudflare hands them on: for pages from before the move, and for match servers that still call the old address. */
export const HOME = ['/play', '/ranks', '/tally', '/healthz', '/relay', '/stats'];
const WEEK = 'public,max-age=604800,stale-while-revalidate=31536000', NAMED = ['js', 'css', 'woff2', 'woff', 'wasm'];

/** All files of a folder, by the address they will have. Our own squeezed copies stay here: Cloudflare squeezes by itself on the way. */
export const list = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap((e) => (e.name.startsWith('.') || e.name.endsWith('.br') ? [] : e.isDirectory() ? list(dir, `${at}/${e.name}`) : [`${at}/${e.name}`])).sort();

/**
 * The rules for the headers, made from the very same guard() and keep() that our own server uses.
 * The first rule counts for everything: the whole policy, and "ask again each time". The others only change how long a copy may be kept.
 * Cloudflare goes by the address that was asked for, so a rule with a star also counts for a file that is not there. "For good" would then mean: this browser remembers for a year that the file is missing. So "for good" is only said by name, and only to files without which the page is broken: code, styles, letters, and the big wasm.
 * Flags and sounds are too many to be named (there may be a hundred rules). They get a star and a week. If one of them is ever missing, one small picture or one song is missing, and a week later the browser asks again. After that week a copy that it has is still shown at once, while it looks for a new one.
 * Pictures with plain names have their hour anyway, so a star does no harm there. And the pieces of older versions have no rule at all: nobody needs them for long.
 */
export function headers(names, { host, relays = [], lines = [], hidden = false }) {
  const page = keep('/index.html'), rules = new Map([['/*', { ...guard(host, relays, lines), ...PLAIN, 'cache-control': `${page}, no-transform`, ...(hidden ? { 'x-robots-tag': 'noindex' } : {}) }]]);
  for (const n of names) {
    const k = keep(n), dir = path.posix.dirname(n), ext = n.split('.').pop(), ever = /immutable/.test(k), named = ever ? NAMED.includes(ext) : dir === '/'; if (k === page) continue;
    if (!/^[\w./-]+$/.test(n)) throw new Error(`"${n}" has letters in its name that mean something in a rule. Give the file a plain name.`); rules.set(named ? n : `${dir}/*.${ext}`, { 'cache-control': ever && !named ? WEEK : k });
  }
  const text = [...rules].map(([at, h]) => `${at}\n${Object.entries(h).map(([k, v]) => `${at === '/*' ? '' : `  ! ${k}\n`}  ${k}: ${v}\n`).join('')}`).join('');
  if (rules.size > MOST.rules) throw new Error(`These files need ${rules.size} rules, and Cloudflare takes ${MOST.rules}. The code has come into too many pieces, or something new lies in public/. See headers() in tools/edge.mjs.`);
  if (text.split('\n').some((l) => l.length > MOST.line)) throw new Error(`A line of the rules is longer than ${MOST.line} letters, and Cloudflare would leave it out. Are there that many match servers?`); return { text, rules };
}
/** The files to send: all of the version that is shown, and of the others whatever that one does not have. Their pages stay out, because an old page that is still open only asks for its pieces. [[address, file on this computer]] */
export function union(shown, others = []) { const all = new Map(); for (const [i, d] of [shown, ...others].entries()) for (const n of list(d)) if (!all.has(n) && (!i || !n.endsWith('.html'))) all.set(n, path.join(d, n)); return all; }
/** Where --back leads: the newest version before this one that was really shown there, and that nobody has gone back from. */
export const before = (versions, v) => { const i = versions.findIndex((x) => x.v === v); return versions.slice(i + 1).find((x) => x.v !== v && x.sent && !x.left); };
const bare = (text) => text.replace(/\u001b\[[\d;]*m/g, '').trim(), why = (text) => { try { return JSON.parse(bare(text).split('\n').pop()).error; } catch { return null; } }; // cf is asked without a terminal, and then the reason of a failure is one line of JSON at the end
/** What cf says, without what is nobody's business: account numbers, keys, mail addresses. */
export function plain(text) { const e = why(text), t = e ? [e.message, ...(e.errors || []).map((x) => x.message), e.hint].filter(Boolean).join('\n') : bare(text); return [...new Set(t.split('\n').map((l) => l.trim()).filter(Boolean))].join('\n  ').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '(address)').replace(/\b[0-9a-f]{32}\b/gi, '(number)').replace(/[\w-]{40,}/g, '(hidden)').slice(0, 1500); }

const EDGE = '.edge', SITE = path.join(EDGE, 'site'), DIST = path.join('.azure-pack', 'app', 'dist'), OLD = '.edge-keep', NOTE = path.join(OLD, 'list.json');
const die = (m) => { console.error(m); process.exit(1); }, read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }, page0 = (dir) => fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to, fs.constants.COPYFILE_FICLONE); }; // on a Mac's disk such a copy takes no room

async function main(args) {
  const flag = (n) => args.includes(`--${n}`), known = ['pack', 'try', 'check', 'back', 'off', 'now', 'no-way-back']; for (const a of args) if (!known.some((k) => a === `--${k}`)) die(`I do not know "${a}". Nothing was done.`);
  if (['pack', 'back', 'off', 'check'].filter(flag).length > 1 || (flag('try') && (flag('back') || flag('off') || flag('pack'))) || (flag('now') && !flag('off'))) die('These do not go together. Nothing was done.');
  const { EDGE_NAME = 'fluffdown', EDGE_HOST, AZ_HOST, CF_BIN } = process.env, live = read(path.join('.azure-last', 'live.json')) || {}, host = EDGE_HOST || AZ_HOST || live.host, trying = flag('try'), at = trying ? `try.${host}` : host, name = trying ? `${EDGE_NAME}-try` : EDGE_NAME;
  if (!host) die('Which address? For example: EDGE_HOST=fluffdown.com npm run edge'); if (live.host && live.host !== host) die(`.azure-last/live.json speaks of ${live.host}, and you of ${host}. Nothing was done.`);

  // ---------- talking to Cloudflare ----------
  /** The program cf. What it says is caught, because there are account numbers and mail addresses in it. It is never told a zone: the address of the page says which one it is. */
  const cf = (...a) => {
    const env = { ...process.env, DO_NOT_TRACK: '1', CF_SEND_TELEMETRY: 'false', NO_COLOR: '1' }, [bin, ...pre] = CF_BIN ? [CF_BIN.includes('/') ? path.resolve(CF_BIN) : CF_BIN] : ['npx', '--yes', 'cf@1.3.0']; delete env.CLOUDFLARE_ZONE_ID; fs.mkdirSync(EDGE, { recursive: true });
    const r = spawnSync(bin, [...pre, ...a], { cwd: EDGE, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1e8, timeout: 20 * 60000 }); let json = null; try { json = JSON.parse(r.stdout); } catch {} return { ok: r.status === 0, json, none: !!why(r.stderr || '')?.errors?.some((e) => e.code === 10007 || e.code === 10090), says: r.error ? r.error.message : plain(r.stderr || r.stdout || '') }; // none: there is no such Worker
  };
  /** Is somebody signed in, and are the Worker and the name ours to change? cf would write over others of the same name without a word. What was free when we looked is ours from then on, and we write that down. */
  const mayI = async () => {
    const mine = (x) => { note.ours.push(x); save(); }, who = cf('auth', 'whoami'); if (!who.json) die(`The program cf does not answer:\n  ${who.says}\nNothing was changed.`); if (who.json.authenticated !== true) die('Nobody is signed in at Cloudflare on this computer. Do this once: npx cf@1.3.0 auth login. Nothing was changed.');
    if (!note.ours.includes(name)) { // made from another folder? Then one of its versions carries our message
      const said = (what) => { const r = cf('workers', what, 'list', '--worker', name); return { ...r, ours: /"workers\/message":"page /.test(JSON.stringify(r.json)) }; }, r = said('deployments'); if (!r.ok && !r.none) die(`Cloudflare does not say whether there is a Worker called ${name}:\n  ${r.says}\nNothing was changed.`);
      if (r.ok && !r.ours && !said('versions').ours) die(`There is a Worker called ${name} already, and it was not made by this tool. Choose another name with EDGE_NAME. Nothing was changed.`); mine(name);
    }
    if (!trying || note.ours.includes(at)) return;
    // Ask Cloudflare, and not the internet, whether the name is taken: a name that was asked for before it exists stays unknown to this computer for half an hour.
    for (let z = host; z.includes('.'); z = z.slice(z.indexOf('.') + 1)) {
      const l = cf('dns', 'records', 'list', '--zone', z, '--name', at); if (!l.ok && /zone not found/i.test(l.says)) continue; if (!Array.isArray(l.json)) die(`Cloudflare does not say whether ${at} is taken:\n  ${l.says}\nNothing was changed.`);
      if (l.json.length) { const p = await page(at); if (!(p.next && p.headers['x-robots-tag'] === 'noindex' && p.html.includes('<title>Fluffdown'))) die(`There is a name ${at} already, and it was not made by this tool. Nothing was changed.`); } return mine(at);
    }
    die(`Cloudflare does not know the zone of ${host}. Nothing was changed.`);
  };
  /** Send .edge/site. --force: this Worker belongs to this tool alone, so what somebody changed there by hand is no reason to stop. If it breaks off, nothing has changed for anybody: Cloudflare shows a version only when all of it has arrived. */
  const send = (v, route = `${host}/*`) => {
    fs.mkdirSync(EDGE, { recursive: true }); fs.writeFileSync(path.join(EDGE, 'package.json'), '{ "private": true, "type": "module" }\n');
    fs.writeFileSync(path.join(EDGE, 'cloudflare.config.ts'), `// Made by tools/edge.mjs. There is no script, there are only files. And there is one address, ours: none at workers.dev, none for previews.\nexport default ${JSON.stringify({ worker: { name, compatibilityDate: '2026-12-01', workersDev: false, previewUrls: false, ...(trying ? { domains: [at] } : { triggers: [{ type: 'fetch', pattern: route }] }), assets: { htmlHandling: 'auto-trailing-slash', notFoundHandling: '404-page' } } }, null, 1)};\n`);
    return cf('deploy', 'site', `--message=page ${v}`, '--force');
  };

  // ---------- versions on this computer ----------
  const note = { versions: [], ours: [], ...read(NOTE) }, save = () => { fs.mkdirSync(OLD, { recursive: true }); fs.writeFileSync(NOTE, `${JSON.stringify(note, null, 1)}\n`); }, dirOf = (v) => path.join(OLD, v), kept = () => note.versions.filter((x) => fs.existsSync(path.join(dirOf(x.v), 'index.html')));
  /** Keep a copy of a version. */
  const hold = (v, dir, when = new Date()) => { if (!fs.existsSync(path.join(dirOf(v), 'index.html'))) { const t = `${dirOf(v)}.part`; for (const d of [t, dirOf(v)]) fs.rmSync(d, { recursive: true, force: true }); for (const n of list(dir)) copy(path.join(dir, n), path.join(t, n)); fs.renameSync(t, dirOf(v)); } if (!note.versions.some((x) => x.v === v)) note.versions.unshift({ v, when: when.toISOString(), sent: false }); save(); };
  /** Out of the packages of tools/azure.mjs, the versions that were live before this folder knew this tool: pages of those are still open somewhere, and ask for their pieces. */
  const fill = (but) => {
    for (const zip of ['previous.zip', 'live.zip'].map((f) => path.join('.azure-last', f)).filter((f) => fs.existsSync(f))) {
      const t = path.join(OLD, 'unpack'); try { const v = versionOf(execFileSync('unzip', ['-p', zip, 'dist/index.html'], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 })); if (v === but || note.versions.some((x) => x.v === v)) continue; fs.rmSync(t, { recursive: true, force: true }); fs.mkdirSync(t, { recursive: true }); execFileSync('unzip', ['-q', zip, 'dist/*', '-x', '*.br', '-d', t], { stdio: 'ignore' }); hold(v, path.join(t, 'dist'), fs.statSync(zip).mtime); }
      catch { console.error(`I could not take the older files out of ${zip}. Whoever has that version open may have to load the page again.`); } finally { fs.rmSync(t, { recursive: true, force: true }); }
    }
  };
  const others = (...but) => kept().filter((x) => !but.includes(x.v)).map((x) => dirOf(x.v));
  const rulesOf = (dir) => headers(list(dir), { host, relays: live.relays, lines: [...new Set([...(live.line || []), ...lineOf(page0(dir))])], hidden: trying });
  /** Make .edge/site: this version is shown, and the pieces of the others lie beside it. */
  const lay = (dir, others) => {
    const all = union(dir, others), { text, rules } = rulesOf(dir), big = [...all].filter(([, f]) => fs.statSync(f).size > MOST.bytes).map(([n]) => n), odd = [...all.keys()].filter((n) => n.startsWith('/_') || n === '/404.html');
    if (big.length) throw new Error(`Cloudflare takes files of 25 MB at most, and these are bigger: ${big.join(', ')}.`); if (odd.length) throw new Error(`These names mean something at Cloudflare: ${odd.join(', ')}. The files need other ones.`); if (all.size >= MOST.files) throw new Error(`These are ${all.size} files, and Cloudflare takes ${MOST.files}.`);
    fs.rmSync(SITE, { recursive: true, force: true }); for (const [n, f] of all) copy(f, path.join(SITE, n)); copy(path.join(dir, 'index.html'), path.join(SITE, '404.html')); /* so that a mistyped address still opens the town */ fs.writeFileSync(path.join(SITE, '_headers'), text);
    return `${all.size} files (${all.size - list(dir).length} of older versions), ${([...all.values()].reduce((a, f) => a + fs.statSync(f).size, 0) / 1e6).toFixed(1)} MB, ${rules.size} of ${MOST.rules} rules`;
  };

  // ---------- looking at it from outside ----------
  /** Ask for every one of these files three times, over three lines, the first time to the last byte. Gives back those that did not come. */
  const arrived = async (files) => {
    const till = Date.now() + 5 * 60000; let left = files.map(([n, f]) => ({ n, v: versionOf(fs.readFileSync(f)), good: 0 }));
    for (let round = 1; ; round++) { const more = []; let i = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < left.length) { const x = left[i++], r = await ask(`https://${at}${x.n}`, { method: x.good ? 'HEAD' : 'GET', ms: 30000 }); x.good = r.status === 200 && (x.good || versionOf(r.body) === x.v) ? x.good + 1 : 0; if (x.good < 3) more.push(x); } })); left = more; if (!left.length || round >= 120 || Date.now() > till) return left.map((x) => x.n); if (left.some((x) => !x.good)) await nap(2000); }
  };
  /** Ask for the page until it is this one, five times in a row over five lines. next: does it have to come from Cloudflare, or from home? */
  const turned = async (v, next = true) => { let good = 0; for (let i = 0; i < 120 && good < 5; i++) { const p = await page(at); good = p.status === 200 && p.next === next && (!v || p.v === v) ? good + 1 : 0; if (good < 5) await nap(good ? 400 : 2000); } return good >= 5; };
  /** Can somebody with an old page still open a line at the page's own address? */
  const knock = () => new Promise((ok) => { const [to, h] = real(`wss://${at}/play`), w = new WebSocket(to, { headers: h, origin: `https://${at}`, handshakeTimeout: 10000 }); w.on('open', () => { w.close(); ok(true); }); w.on('error', () => ok(false)); });
  /** What is wrong with it? An empty list is what we want. */
  const look = async (v, dir) => {
    const bad = [], no = (x, m) => { if (x) bad.push(m); }, url = (p) => `https://${at}${p}`, p = await page(at), long = /immutable|max-age=[1-9]/, got = [p], get = async (...a) => { const r = await ask(...a); got.push(r); return r; }; if (!p.next) return [`${url('/')} does not come from Cloudflare${p.status === 200 ? '' : ` (${p.why || p.status})`}.`];
    no(p.v !== v, 'The page is not the one that was sent, to the last letter. If something was put into it on the way: Web Analytics, Rocket Loader and Email Obfuscation have to be off.'); for (const [k, x] of Object.entries(rulesOf(dir).rules.get('/*'))) no(p.headers[k] !== x, `The page says "${k}: ${p.headers[k] || ''}", and it should be "${x}".`); no(!trying && /noindex/.test(p.headers['x-robots-tag']), 'Search engines are told to stay away.'); no(p.headers.nel, 'Browsers are told to report failures to Cloudflare. Switch off Network Error Logging.'); no(p.headers['speculation-rules'], 'Browsers are told to fetch pages in advance. Switch off Speed Brain.');
    const early = await get(url('/line.js')); no(fs.existsSync(path.join(dir, 'line.js')) && early.headers['cache-control']?.replace(/, ?no-transform/, '') !== keep('/line.js'), `/line.js says "${early.headers['cache-control'] || ''}", and it should be asked for each time. Browser Cache TTL has to be "Respect Existing Headers".`);
    const hole = await get(url(`/assets/nothing-${randomBytes(4).toString('hex')}.js`)); no(hole.status !== 404, `A file that does not exist answers ${hole.status}, not 404.`); no(long.test(hole.headers['cache-control']), 'A browser would remember that a file is missing.');
    const js = /src="(\/assets\/[^"]+\.js)"/.exec(page0(dir))?.[1], code = await get(url(js), { headers: { 'accept-encoding': 'br, gzip' } }), h = code.headers; no(code.status !== 200 || !/immutable/.test(h['cache-control']) || !/javascript/.test(h['content-type']) || h['x-content-type-options'] !== 'nosniff', `${js}: ${code.status}, ${h['content-type']}, ${h['cache-control']}.`); no(!h['content-encoding'], `${js} is not squeezed on its way.`); no(versionOf(open(code)) !== versionOf(fs.readFileSync(path.join(dir, js))), `${js} is not the file that was sent.`);
    const other = list(dir).find((n) => n.endsWith('.html') && n !== '/index.html'); if (other) { const r = await get(url(`${other}?a=1`)), to = r.headers.location && new URL(r.headers.location, url('/')); no(!(r.status > 300 && r.status < 309 && to?.host === at && to.pathname === other.slice(0, -5) && to.search === '?a=1' && (await get(to.href)).status === 200), `${other} does not lead to ${other.slice(0, -5)}.`); }
    const bare = await get(`http://${at}/`); no(!(bare.status > 300 && bare.status < 309 && /^https:/.test(bare.headers.location)), `http://${at}/ is not sent on to https, and without that there is no camera and no line. Switch on "Always Use HTTPS".`); no(got.some((r) => r.headers['set-cookie']), 'Somebody sets a cookie.');
    if (!trying) { const lost = []; for (const x of HOME) { const r = await get(url(x)); if (!r.status || r.status > 499 || (r.status === 404 && versionOf(r.body) === p.v)) lost.push(x); } if (!lost.includes('/play') && !(await knock())) lost.push('/play'); no(lost.length, `These do not reach home at ${at}: ${lost.join(', ')}. They need routes without a Worker: ${lost.map((x) => `${host}${x}*`).join(', ')}.`); }
    return bad;
  };
  const ways = () => [...(!trying && before(note.versions, note.now) ? ['  The version before:       npm run edge -- --back'] : []), ...(trying ? ['  Nobody is there but you: put it right and try again.'] : ['  Back to your own server:  npm run edge -- --off'])].join('\n');
  /** Look at it, then really play from there (tools/check.mjs). any: page and home are different versions for the moment, and we know it. */
  const finish = async (v, dir, any) => {
    const again = async (n, f) => { for (let i = 1; ; i++) { const r = await f(); if (r || i === n) return; if (i === 1) console.log('Not everything is as it should be yet. I look again for a minute ...'); await nap(10000); } }; let bad, code; // Cloudflare's machines do not all turn at the same moment, and one that is late is no reason to go back
    await again(7, async () => { bad = await look(v, dir); return !bad.length; }); if (bad.length) console.error(`Something is wrong with https://${at}/:\n${bad.map((m) => `  - ${m}`).join('\n')}`);
    await again(bad.length ? 1 : 3, () => (code = spawnSync(process.execPath, [fileURLToPath(new URL('./check.mjs', import.meta.url)), `https://${at}`, ...(any ? ['--any-version'] : [])], { stdio: 'inherit' }).status) !== 1); const played = code === 0; // 2: it has waited long enough by itself
    if (bad.length || !played) { console.error(`What you can do:\n${ways()}`); process.exitCode = 1; } else if (!process.exitCode) console.log(`All well: https://${at}/ comes from Cloudflare, version ${v}.`);
  };

  // ---------- giving it back ----------
  if (flag('off')) {
    const how = `Fastest, from here:      npm run edge -- --off --now\nOr at dash.cloudflare.com: Workers Routes of the zone, and delete the route ${host}/* (only this one).\nEither way Cloudflare then hands everything on to your own server within seconds, and that has the very same page.\nIf Cloudflare shall go altogether: DNS, and the record ${host} from "Proxied" to "DNS only". Your server needs that, too, to renew its own certificate.\nThe next npm run edge brings the page back next door.`; if (!flag('now')) return console.log(how);
    const x = kept().find((y) => y.v === note.now); if (!x) die(`This folder has not sent anything there. By hand, then:\n${how.split('\n').slice(1).join('\n')}`); lay(dirOf(x.v), others(x.v)); await mayI(); console.log(`Giving https://${host}/ back to your own server ...`); const r = send(x.v, `${host}/.nobody-asks-for-this`); if (!r.ok) console.error(`cf says:\n  ${r.says}`); // the Worker stays, and has a route that leads nowhere instead of the one for everything
    if (r.ok ? await turned('', false) : (await page(at)).next === false) return console.log(`Done: https://${host}/ comes from your own server again.`); die(`That did not work. By hand, then:\n${how.split('\n').slice(1).join('\n')}`);
  }
  if (flag('check')) { const x = trying ? { v: note.tried } : note.versions.find((y) => y.v === note.now); if (!x?.v) die(`This folder has not sent anything to ${at} yet.`); return finish(x.v, dirOf(x.v)); }

  // ---------- going back ----------
  /** This version is the one that is shown now. The five newest stay here, the others go. */
  const shows = (x) => { note.now = x.v; x.sent = true; delete x.left; const gone = note.versions.slice(MOST.versions).filter((y) => y !== x); note.versions = note.versions.filter((y) => !gone.includes(y)); save(); for (const y of gone) fs.rmSync(dirOf(y.v), { recursive: true, force: true }); };
  if (flag('back')) {
    const shown = await page(at); if (!shown.next) die(`https://${at}/ does not come from Cloudflare${shown.status ? '' : ` (${shown.why})`}, so there is nothing to take back here.`);
    // The version that is left is marked before anything is sent. If we broke off after that, or Cloudflare was slow, the step may have arrived all the same: then it is only finished now. Otherwise the same command a second time would go back two versions.
    const last = note.versions.find((x) => x.v === note.now), step = last?.left && before(kept(), last.v), there = step?.v === shown.v, to = there ? step : before(kept(), shown.v); if (!to) die(`This folder has no version from before this one.\n${ways()}\nCloudflare keeps its versions, too: dash.cloudflare.com, Workers, ${name}, Deployments.`);
    let r = { ok: true }; const left = there ? null : note.versions.find((x) => x.v === shown.v); if (there) console.log(`Version ${to.v} is there already: finishing the last --back.`); else { lay(dirOf(to.v), others(to.v)); await mayI(); if (left) { left.left = true; save(); } console.log(`Back to version ${to.v} ...`); r = send(to.v); if (!r.ok) console.error(`cf says:\n  ${r.says}`); }
    if (!(r.ok ? await turned(to.v) : (await page(at)).v === to.v)) { if (!r.ok && left) { delete left.left; save(); } die(`The page at https://${at}/ has not changed. Try again, or go back altogether:\n${ways()}`); } shows(to);
    await finish(to.v, dirOf(to.v), true); const h = await health(lineAt(page0(dirOf(to.v)), at)); if (h.v !== to.v) console.log('Home still has another version. If that shall go back, too: npm run azure -- --back'); return;
  }

  // ---------- a new version ----------
  if (!fs.existsSync(path.join(DIST, 'index.html'))) die('There is no package here (.azure-pack). First: npm run azure'); const html = page0(DIST), v = versionOf(html), home = lineAt(html, at); if (home === at) die(`The page in this package does not know any line for ${at}. Next door it would look for home at its own address and find nobody. It needs a name such as live.${host} (tools/azure.mjs). Nothing was done.`);
  if (live.v && live.v !== v) die(`The package here is version ${v}, but ${live.v} went live last. They must be the same: npm run azure. Nothing was done.`); if (!live.v && !flag('pack')) die('There is no .azure-last/live.json, so nobody knows which match servers the page may call. First: npm run azure'); if (!live.v) console.error('There is no .azure-last/live.json: these rules allow no match servers.');
  if (!trying) fill(v); console.log(`Version ${v}: ${lay(DIST, others(v))}`); if (flag('pack')) return console.log(`It lies in ${SITE}. Nothing was sent.`);
  const h = await health(home); if (h.v !== v) die(h.ok ? `Home runs ${h.v ? `version ${h.v}` : 'a version that does not say its name'}, and this is ${v}. Page and home must come from one build: npm run azure. Nothing was changed.` : `Home does not answer at https://${home}/healthz. Nothing was changed.`);
  const shown = trying ? {} : await page(at); if (!trying && shown.status !== 200) die(`https://${at}/ does not answer as it should (${shown.why || shown.status}), so I cannot see which page is there now. Nothing was changed.`);
  await mayI(); hold(v, DIST); const x = note.versions.find((y) => y.v === v), was = shown.next && kept().find((y) => y.v === shown.v), again = `${shown.next ? `The page is still version ${shown.v}` : 'The page still comes from your own server'}, and nobody has noticed anything. What has arrived already stays there: the same command goes on from here.`;
  if (trying) {
    console.log(`Sending it to https://${at}/ ...`); const r = send(v); if (!r.ok) die(`cf says:\n  ${r.says}\nNothing has changed for anybody. The same command goes on from here.`); note.tried = v; save(); await nap(20000); // the name is only being made: whoever asks too early is told for half an hour that there is none
    if (!(await turned(v))) die(`https://${at}/ does not show it yet. A new name and its certificate can take some minutes: npm run edge -- --try --check`); return finish(v, DIST);
  }
  if (shown.next && !was && !flag('no-way-back')) die(`The page at https://${at}/ is version ${shown.v}, and this folder does not know it. Whoever has it open now would lose its pieces. Copy .edge-keep here from the folder that sent it, or add --no-way-back. (Or does something change the page on its way? npm run edge -- --check.) Nothing was changed.`);
  if (was && was.v !== v) {
    const had = new Set(list(dirOf(was.v))), news = list(DIST).filter((n) => !had.has(n) && !n.endsWith('.html')); if (news.length) {
      console.log(`1 of 2: the page stays as it is, and ${news.length} new files go there ...`); lay(dirOf(was.v), [DIST, ...others(v, was.v)]); const r = send(was.v); if (!r.ok) die(`cf says:\n  ${r.says}\n${again}`);
      const left = await arrived(news.map((n) => [n, path.join(DIST, n)])); if (left.length) die(`${left.length} files have not arrived everywhere yet, for example ${left[0]}. ${again}`); await nap(20000); // we have only asked the machine that is nearest to us: the others get a moment more
    }
  }
  console.log(`${was && was.v !== v ? '2 of 2: now the page' : 'Sending the page and its files'} ...`); lay(DIST, others(v)); const r = send(v), now = await page(at); if (!r.ok) { console.error(`cf says:\n  ${r.says}`); if (!(now.next && now.v === v)) die(again); console.error('But the new page is there.'); process.exitCode = 1; } note.versions = [x, ...note.versions.filter((y) => y !== x)]; shows(x);
  const cert = now.cloud || !note.ours.includes(`try.${host}`) ? 1 : await days(`try.${host}`, host).catch(() => 0);
  if (!now.cloud) return console.log(`The page and its files are at Cloudflare. But https://${at}/ still comes from your own server, because the name does not lead through Cloudflare yet. This is left, once, at dash.cloudflare.com (README, "The page next door"):
  1. Workers Routes: six routes without a Worker, so that these are handed on to your server: ${HOME.map((p) => `${host}${p}*`).join(' ')}
  2. SSL/TLS: "Full (strict)", and "Always Use HTTPS" on. Browser Cache TTL: "Respect Existing Headers". Off: Web Analytics, Rocket Loader, Email Obfuscation, Bot Fight Mode, Browser Integrity Check, Speed Brain, Network Error Logging.
  3. SSL/TLS, Edge Certificates: there must be an active one for ${host}.${cert ? '' : ' CLOUDFLARE DOES NOT SHOW ONE YET. Wait for it, or nobody can open the page.'}
  4. DNS: the record ${host} from "DNS only" to "Proxied".
  5. Five minutes later: npm run edge -- --check`);
  if (!(await turned(v))) { console.error(`It was sent, but https://${at}/ does not show it.\nWhat you can do:\n${ways()}`); process.exitCode = 1; return; } await finish(v, dirOf(v));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2)).catch((e) => die(`${e.message} Nothing further was done.`));
