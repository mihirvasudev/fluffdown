// npm run azure: builds the game and puts it live on Azure App Service. Safe to run again; it updates the same site.
// npm run azure -- --pack   only makes the package in .azure-pack/, touches nothing online.
// npm run azure -- --back   puts the previous package back, if a new version misbehaves. It is kept in .azure-last/ of the folder that put it live; in another folder the update stops until you copy it there (or say --no-way-back).
// Match servers near the players (server/relay.js). Home must be live first; every one is a second small server that costs money each month.
//   npm run azure -- --relay us --region eastus2   makes or updates the match server "us", then tells home about it. The region is only needed the first time.
//   npm run azure -- --relays                      updates all of them. Do this after every new version of the game: home ignores match servers with other game rules.
//   npm run azure -- --relay us --remove           tells home to stop using it, then deletes that server and its plan.
//   add --dry-run to any of these to see every step without doing anything, or --pack to only make the package.
// AZ_HOST is the public address (for example fluffdown.com); other addresses are sent there.
// THE LINE: if there is a name live.<AZ_HOST>, the page calls home by that name, and so the page itself may lie somewhere nearer to the visitors (tools/edge.mjs, npm run edge). Nobody has to say it, but that name must answer like the game, or nothing is done.
//   AZ_LINE="live.example.com other.example.net" says other names, and does not ask whether they answer. AZ_LINE=none does without.
// Settings: AZ_NAME (site name, must be unique worldwide), AZ_GROUP, AZ_REGION, AZ_SIZE. What went live is written down in .azure-last/live.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { relayList, nameOk } from '../server/wire.js';
import { entryOf, lineNames, lineOf, versionOf } from '../server/files.js';
import { exists, health, nap, page, ranks } from './net.mjs';
const { AZ_NAME: NAME, AZ_GROUP: GROUP = 'rg-fluffdown', AZ_REGION: REGION = 'centralindia', AZ_SIZE: SIZE = 'B1', AZ_HOST: HOST = '' } = process.env, PLAN = 'plan-fluffdown', PACK = '.azure-pack', APP = path.join(PACK, 'app');
const args = process.argv.slice(2), flag = (n) => args.includes(`--${n}`), value = (n) => { const i = args.indexOf(`--${n}`), v = i < 0 ? undefined : args[i + 1]; return v?.startsWith('--') ? undefined : v; }, DRY = flag('dry-run'), die = (m) => { console.error(m); process.exit(1); };
// Anything not understood stops here. Otherwise a typing mistake in "--relay us --dry-run" would quietly put the game itself live.
{ const takes = ['relay', 'region'], knows = ['pack', 'back', 'no-way-back', 'relays', 'remove', 'dry-run', ...takes]; args.forEach((a, i) => { if (!knows.some((k) => a === `--${k}`) && !(i && takes.some((k) => args[i - 1] === `--${k}`) && /^[a-z0-9-]+$/.test(a) && !a.startsWith('-'))) die(`I do not know "${a}". Nothing was done.`); }); if (flag('region') && !value('region')) die('Say which region, for example --region eastus2'); for (const k of ['region', 'remove']) if (flag(k) && !flag('relay')) die(`--${k} needs --relay <name>. Nothing was done.`); if (flag('back') && (flag('relay') || flag('relays') || flag('pack') || DRY)) die('--back goes alone. Nothing was done.'); if (flag('relay') && flag('relays')) die('Either --relay <name> or --relays, not both.'); }
const run = (c, a, o = {}) => execFileSync(c, a, { stdio: 'inherit', ...o }), show = (a) => console.log(`  az ${a.map((x) => (/[\s"{}]/.test(x) ? `'${x}'` : x)).join(' ')}`);
const az = (...a) => { if (DRY) return show(a); run('az', [...a, '-o', 'none', '--only-show-errors']); };
const has = (...a) => { if (DRY) return false; try { execFileSync('az', [...a, '-o', 'none'], { stdio: 'ignore' }); return true; } catch { return false; } };
/** Read one value. Captured, never shown: it may be a secret. If reading fails we stop, rather than mistake "could not look" for "nothing there". */
const ask = (...a) => { try { return execFileSync('az', [...a, '-o', 'tsv', '--only-show-errors'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().replace(/^None$/, ''); } catch { return die(`Could not read from Azure: az ${a.slice(0, 4).join(' ')}. Are you signed in? Nothing further was changed.`); } };
/** Settings go through a private file that is gone a moment later, so a secret is never on a command line, on the screen or in a log. */
function settings(app, o) {
  if (DRY) return console.log(`  az webapp config appsettings set -g ${GROUP} -n ${app} --settings @(private file: ${Object.entries(o).map(([k, v]) => `${k}=${['RELAY_SECRET', 'STATS_KEY'].includes(k) ? '(hidden)' : v}`).join(' ')})`);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-')), f = path.join(d, 's.json'); try { fs.writeFileSync(f, JSON.stringify(o), { mode: 0o600 }); az('webapp', 'config', 'appsettings', 'set', '-g', GROUP, '-n', app, '--settings', `@${f}`); } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
const setting = (app, k) => ask('webapp', 'config', 'appsettings', 'list', '-g', GROUP, '-n', app, '--query', `[?name=='${k}'].value | [0]`);
const LIVE = path.join('.azure-last', 'live.json'), last = (() => { try { return JSON.parse(fs.readFileSync(LIVE, 'utf8')); } catch { return {}; } })();
/** What is live now, for tools/edge.mjs: the page next door must allow the same line and the same match servers. */
const note = (o) => { fs.mkdirSync('.azure-last', { recursive: true }); fs.writeFileSync(LIVE, `${JSON.stringify({ ...last, ...o }, null, 1)}\n`); };
/** The names of the line, or none. Found and not told, so that nobody can forget it. A page with a name in it that leads nowhere would find nobody: then we stop, while nothing has been built or changed. own: also the app's own name, for the page's second knock. */
async function line(own) {
  const say = process.env.AZ_LINE?.trim().toLowerCase(), at = `live.${HOST}`; if (say === 'none' || !(say || HOST)) return [];
  if (say) { const l = lineNames(say); if (l.length !== new Set(say.split(/[\s,]+/)).size) die('AZ_LINE takes names such as live.example.com, or none. Nothing was changed.'); return l; }
  if (!(await exists(at).catch((e) => die(`Is there a line at ${at}? ${e.message}. Nothing was changed.`)))) return last.host === HOST && last.line?.length ? die(`The live version has its line at ${last.line[0]}, but the name ${at} is gone. Bring it back, or say AZ_LINE=none if the game shall do without. Nothing was changed.`) : [];
  let ok = false; for (let i = 0; i < 3 && !ok; i++) { if (i) await nap(3000); ok = (await health(at)).ok === true; }
  if (!ok) die(`There is a name ${at}, but the game does not answer there: https://${at}/healthz should say ok. A page that calls it would find nobody. Let the name lead to ${NAME || 'the app'}. If the game itself is down and this is to repair it, say the names yourself with AZ_LINE="${at} ${NAME || 'name'}.azurewebsites.net". If you want no second name (perhaps a star record in your DNS makes this one up), say AZ_LINE=none. Nothing was changed.`);
  return [...new Set([at, own && NAME && ask('webapp', 'show', '-g', GROUP, '-n', NAME, '--query', 'defaultHostName')])].filter(Boolean);
}
const goodName = () => { if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(NAME || '')) die('Set AZ_NAME to the site name, for example: AZ_NAME=fluffdown npm run azure'); };
if (flag('relay') || flag('relays')) { await relays(); process.exit(process.exitCode || 0); }
if (DRY) die('--dry-run is for the match servers: add --relay <name>. For the game itself use --pack.');

/** One small Linux server that only referees. The package has no pages, no pictures and nothing about anybody. */
async function relays() {
  const REL = path.join(PACK, 'relay'), DIR = path.join(REL, 'app'), RZIP = path.join(REL, 'app.zip'), id = value('relay'), gone = flag('remove'), live = !DRY && !flag('pack');
  if (flag('relay') && !(nameOk(id) && id !== 'home')) die('Give the match server a short name: npm run azure -- --relay us --region eastus2'); if (flag('relays') && gone) die('Remove match servers one at a time: --relay <name> --remove');
  if (gone) { goodName(); if (flag('pack')) die('--pack and --remove do not go together'); return remove(id); }
  fs.rmSync(REL, { recursive: true, force: true }); fs.mkdirSync(path.join(DIR, 'server'), { recursive: true }); fs.cpSync('shared', path.join(DIR, 'shared'), { recursive: true }); for (const f of ['relay.js', 'ticket.js', 'wire.js']) fs.copyFileSync(path.join('server', f), path.join(DIR, 'server', f));
  fs.writeFileSync(path.join(DIR, 'package.json'), JSON.stringify({ name: 'fluffdown-match', private: true, type: 'module', scripts: { start: 'node server/relay.js' }, dependencies: { ws: JSON.parse(fs.readFileSync('package.json')).dependencies.ws } })); run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund', '--silent'], { cwd: DIR }); run('zip', ['-qr', '../app.zip', '.'], { cwd: DIR }); console.log(`Match server package ready: ${(fs.statSync(RZIP).size / 1e6).toFixed(1)} MB`);
  if (flag('pack')) return; goodName(); if (DRY) console.log('Dry run: nothing is changed. These are the steps:');
  if (live && !has('webapp', 'show', '-g', GROUP, '-n', NAME)) die(`Home (${NAME}) was not found. Put the game live first, and check that you are signed in.`);
  const home = HOST || (DRY ? `${NAME}.azurewebsites.net` : ask('webapp', 'show', '-g', GROUP, '-n', NAME, '--query', 'defaultHostName')), now = DRY ? [] : relayList(setting(NAME, 'RELAYS')), todo = flag('relays') ? now.map((r) => r.id) : [id]; if (!todo.length) return console.log('Home has no match servers yet.');
  const [at = home] = await line(), tell = async () => { if (!last.v) return; note({ relays: now.map((x) => x.url) }); if ((await page(home)).next) console.log('The page next door must know it too: npm run edge'); }; // its policy names every match server
  let secret = DRY ? 'x' : setting(NAME, 'RELAY_SECRET'); const made = DRY || !secret; if (!secret) secret = randomBytes(36).toString('base64url');
  for (const r of todo) {
    const app = `${NAME}-${r}`, plan = `${PLAN}-${r}`, fresh = !has('webapp', 'show', '-g', GROUP, '-n', app), region = value('region');
    if (fresh) { if (!region) die(`Match server ${r} does not exist yet: say where it should be, for example --region eastus2`); if (!has('appservice', 'plan', 'show', '-g', GROUP, '-n', plan)) az('appservice', 'plan', 'create', '-g', GROUP, '-n', plan, '--is-linux', '--sku', 'B1', '-l', region, '--number-of-workers', '1'); az('webapp', 'create', '-g', GROUP, '-p', plan, '-n', app, '--runtime', 'NODE:24-lts'); } // one worker: both players must meet the same referee
    az('webapp', 'update', '-g', GROUP, '-n', app, '--https-only', 'true', '--client-affinity-enabled', 'false');
    az('webapp', 'config', 'set', '-g', GROUP, '-n', app, '--web-sockets-enabled', 'true', '--always-on', 'true', '--startup-file', 'node server/relay.js', '--min-tls-version', '1.2', '--ftps-state', 'Disabled', '--http20-enabled', 'true', '--generic-configurations', '{"healthCheckPath":"/healthz"}');
    az('webapp', 'log', 'config', '-g', GROUP, '-n', app, '--docker-container-logging', 'off', '--application-logging', 'off', '--web-server-logging', 'off'); // it keeps nothing, not even logs
    settings(app, { ROLE: 'relay', RELAY_ID: r, HOME_URL: `https://${home}`, LINE_URL: `https://${at}`, RELAY_SECRET: secret, SCM_DO_BUILD_DURING_DEPLOYMENT: 'false', WEBSITES_ENABLE_APP_SERVICE_STORAGE: 'false' });
    az('webapp', 'deploy', '-g', GROUP, '-n', app, '--src-path', RZIP, '--type', 'zip', '--track-status', 'false');
    const url = `https://${DRY ? `${app}.azurewebsites.net` : ask('webapp', 'show', '-g', GROUP, '-n', app, '--query', 'defaultHostName')}`; let ok = DRY; if (DRY) console.log(`  (wait until ${url}/healthz answers)`); for (let i = 0; i < 40 && !ok; i++) { ok = (await health(new URL(url).host)).ok === true; if (!ok) await nap(3000); }
    if (!ok) { console.error(`${url} is not answering yet, so home was not told about it. Run the same command again in a few minutes.`); process.exitCode = 1; continue; }
    const i = now.findIndex((x) => x.id === r), same = i >= 0 && now[i].url === url && !made; if (i < 0) now.push({ id: r, url }); else now[i].url = url;
    if (!same) { console.log(`Telling home about ${r}. Home restarts for a moment; everyone's page reconnects by itself.`); settings(NAME, { RELAYS: now.map((x) => `${x.id}=${x.url}`).join(','), RELAY_SECRET: secret }); if (!DRY) await tell(); } // only when it is already answering
    if (!DRY) console.log(`Match server ${r}: ${url}`);
  }
  if (live) console.log('Home uses a match server only while both run the same game rules. After changing the game, update home and then run: npm run azure -- --relays');
}
/** First home stops sending people there, then it goes. */
async function remove(id) {
  const app = `${NAME}-${id}`, plan = `${PLAN}-${id}`, now = DRY ? [{ id, url: '' }] : relayList(setting(NAME, 'RELAYS')), left = now.filter((r) => r.id !== id); if (DRY) console.log('Dry run: nothing is changed. These are the steps:');
  if (left.length < now.length) { settings(NAME, { RELAYS: left.map((x) => `${x.id}=${x.url}`).join(',') }); if (!DRY && last.v) note({ relays: left.map((x) => x.url) }); }
  if (DRY || has('webapp', 'show', '-g', GROUP, '-n', app)) az('webapp', 'delete', '-g', GROUP, '-n', app, '--keep-empty-plan'); if (DRY || has('appservice', 'plan', 'show', '-g', GROUP, '-n', plan)) az('appservice', 'plan', 'delete', '-g', GROUP, '-n', plan, '--yes'); if (!DRY) console.log(`Match server ${id} is gone.`);
}

const back = process.argv.includes('--back'), ZIP = path.join(PACK, 'app.zip'), LAST = path.join('.azure-last', 'live.zip'), PREV = path.join('.azure-last', 'previous.zip');
if (back && !fs.existsSync(PREV)) { console.error('There is no previous package on this computer.'); process.exit(1); }
// The way back is the package that is live now. If this folder does not have it, the update would be a road without return.
if (!back && !flag('pack')) { goodName(); if (!fs.existsSync(LAST) && !flag('no-way-back') && has('webapp', 'show', '-g', GROUP, '-n', NAME)) die(`${NAME} is live already, but this folder has no copy of that version (${LAST}), so --back could not bring it back. Copy .azure-last here from the folder that put it live, or add --no-way-back. Nothing was changed.`); }
/** The page inside a package. Its version is the version of the whole game, and it says which line it calls. */
const inside = (zip) => { try { return execFileSync('unzip', ['-p', zip, 'dist/index.html'], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }); } catch { console.error(`I cannot look into ${zip}. Is there no unzip?`); return null; } };
const OLD = back && inside(PREV), LINE = back ? lineOf(String(OLD || '')) : await line(true); // the way back never asks whether the line answers: perhaps that is why somebody goes back
// A page that lies at Cloudflare needs the line to find home. A home that does not know the line refuses it.
if (HOST && !flag('pack') && !LINE.length && (await page(HOST)).next) die(`The page at https://${HOST} comes from Cloudflare and calls the line, but ${back ? 'the previous package does not know the line yet' : 'this version is to have none'}: nobody could play. First give the page back to this server (npm run edge -- --off says how), then do this again. Nothing was changed.`);
if (!back) {
run('npx', ['vite', 'build', '--logLevel', 'warn'], { env: { ...process.env, LINE_HOST: LINE.join(' ') } });
fs.rmSync(PACK, { recursive: true, force: true }); fs.mkdirSync(APP, { recursive: true });
for (const d of ['dist', 'shared', 'server']) fs.cpSync(d, path.join(APP, d), { recursive: true });
if (lineOf(fs.readFileSync(path.join(APP, 'dist', 'index.html'), 'utf8')).join(' ') !== LINE.join(' ')) die(`The page that was built should call "${LINE.join(' ') || 'its own address'}", and it does not say so. Is vite.config.js older than this tool? Nothing online was changed.`);
if (LINE.length && !entryOf(fs.readFileSync(path.join(APP, 'dist', 'index.html'), 'utf8'))) die('I cannot find the first script of the page that was built (entryOf in server/files.js). Home could not tell the pages which one is new. Nothing online was changed.');
const pkg = JSON.parse(fs.readFileSync('package.json')); // the live server only needs ws; everything else is already built into dist
fs.writeFileSync(path.join(APP, 'package.json'), JSON.stringify({ name: pkg.name, private: true, type: 'module', scripts: { start: 'node server/index.js' }, dependencies: { ws: pkg.dependencies.ws } }));
run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund', '--silent'], { cwd: APP });
run('zip', ['-qr', '../app.zip', '.'], { cwd: APP });
console.log(`Package ready: ${(fs.statSync(path.join(PACK, 'app.zip')).size / 1e6).toFixed(1)} MB`);
}
if (process.argv.includes('--pack')) process.exit();

goodName();
// Whoever goes back, or has put this game live from here before, has nothing to create. If the app is not there, then this is the wrong subscription, and a new server would cost money.
if ((back || (!flag('no-way-back') && (last.v || fs.existsSync(LAST)))) && !has('webapp', 'show', '-g', GROUP, '-n', NAME)) die(`Azure does not show ${NAME} in ${GROUP}, although it is live. Are you signed in, and to the right subscription (az account show)?${back ? '' : ' If it is really gone and shall be made anew, add --no-way-back.'} Nothing online was changed.`);
if (!has('group', 'show', '-n', GROUP)) az('group', 'create', '-n', GROUP, '-l', REGION);
if (!has('appservice', 'plan', 'show', '-g', GROUP, '-n', PLAN)) az('appservice', 'plan', 'create', '-g', GROUP, '-n', PLAN, '--is-linux', '--sku', SIZE, '-l', REGION, '--number-of-workers', '1'); // one worker only: the lobby lives in memory
if (!has('webapp', 'show', '-g', GROUP, '-n', NAME)) az('webapp', 'create', '-g', GROUP, '-p', PLAN, '-n', NAME, '--runtime', 'NODE:24-lts');
az('webapp', 'update', '-g', GROUP, '-n', NAME, '--https-only', 'true', '--client-affinity-enabled', 'false'); // no cookies: there is only one server to go to
az('webapp', 'config', 'set', '-g', GROUP, '-n', NAME, '--web-sockets-enabled', 'true', '--always-on', 'true', '--startup-file', 'node server/index.js', '--min-tls-version', '1.2', '--ftps-state', 'Disabled', '--http20-enabled', 'true', '--generic-configurations', '{"healthCheckPath":"/healthz"}');
az('webapp', 'log', 'config', '-g', GROUP, '-n', NAME, '--docker-container-logging', 'filesystem');
az('webapp', 'config', 'appsettings', 'set', '-g', GROUP, '-n', NAME, '--settings', 'DATA_FILE=/home/data/moderation.json', 'SCM_DO_BUILD_DURING_DEPLOYMENT=false', 'WEBSITES_ENABLE_APP_SERVICE_STORAGE=true', 'WEBSITES_CONTAINER_STOP_TIME_LIMIT=30', 'UV_THREADPOOL_SIZE=16', ...(HOST ? [`PUBLIC_HOST=${HOST}`] : []), ...(LINE.length || last.line?.length || process.env.AZ_LINE ? [`LINE_HOST=${LINE.join(' ')}`] : []));
if (!setting(NAME, 'STATS_KEY')) settings(NAME, { STATS_KEY: randomBytes(36).toString('base64url') }); // opens the numbers page (npm run stats). Made once, never shown, and later deploys leave it alone
const far = relayList(setting(NAME, 'RELAYS')).map((r) => r.url);
az('webapp', 'deploy', '-g', GROUP, '-n', NAME, '--src-path', back ? PREV : ZIP, '--type', 'zip', '--track-status', 'false');
const host = HOST || execFileSync('az', ['webapp', 'show', '-g', GROUP, '-n', NAME, '--query', 'defaultHostName', '-o', 'tsv']).toString().trim(), url = `https://${host}`, at = LINE[0] || host, v = back ? OLD && versionOf(OLD) : versionOf(fs.readFileSync('dist/index.html'));
// Live means: the server answers and says this very version, and the page at the public address is this very build. If that page lies at Cloudflare, it is its turn only after this.
let ok = false, now, no; for (let i = 0; i < 40 && !ok; i++) {
  now = await page(host); const h = LINE.length ? await health(at) : { v }, seen = v ? now.v === v || (LINE.length > 0 && now.next) : now.html.includes('Fluffdown');
  no = h.v !== v ? `https://${at} is not answering with this version yet` : !(await ranks(at)).now ? `https://${at}/ranks is not answering yet` : seen ? '' : `${LINE.length ? `home runs this version (https://${at}/healthz says so), and only ` : ''}https://${host}/ does not show it: ${now.status === 200 ? 'another page is there' : now.why || now.status}`; ok = !no; if (!ok) await nap(3000);
}
console.log(ok ? `Live: ${url}${LINE.length ? ` (line: ${at}, version ${v})` : ''}` : `Deployed, but ${no}. When that is put right, the same command again finishes the job. Logs: az webapp log tail -g ${GROUP} -n ${NAME}`); if (!ok) process.exitCode = 1;
else {
  fs.mkdirSync(path.dirname(LAST), { recursive: true }); if (back) fs.copyFileSync(PREV, LAST); /* so that the next update does not take the broken version for the way back */ else { const was = fs.existsSync(LAST) && inside(LAST); if (was && versionOf(was) !== v) fs.renameSync(LAST, PREV); /* the same version once more: then the way back stays what it was */ fs.copyFileSync(ZIP, LAST); }
  note({ host, line: LINE, relays: far, v, when: new Date().toISOString() }); if (now.next && now.v !== v) console.log(back ? 'The page next door is still another version: npm run edge -- --back' : 'Now the page next door: npm run edge');
}
