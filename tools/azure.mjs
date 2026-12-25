// npm run azure: builds the game and puts it live on Azure App Service. Safe to run again; it updates the same site.
// npm run azure -- --pack   only makes the package in .azure-pack/, touches nothing online.
// npm run azure -- --back   puts the previous package back, if a new version misbehaves. It is kept in .azure-last/ of the folder that put it live; in another folder the update stops until you copy it there (or say --no-way-back).
// Match servers near the players (server/relay.js). Home must be live first; every one is a second small server that costs money each month.
//   npm run azure -- --relay us --region eastus2   makes or updates the match server "us", then tells home about it. The region is only needed the first time.
//   npm run azure -- --relays                      updates all of them. Do this after every new version of the game: home ignores match servers with other game rules.
//   npm run azure -- --relay us --remove           tells home to stop using it, then deletes that server and its plan.
//   add --dry-run to any of these to see every step without doing anything, or --pack to only make the package.
// AZ_HOST is the public address (for example fluffdown.com); other addresses are sent there.
// Settings: AZ_NAME (site name, must be unique worldwide), AZ_GROUP, AZ_REGION, AZ_SIZE.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { relayList, nameOk } from '../server/wire.js';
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
  let secret = DRY ? 'x' : setting(NAME, 'RELAY_SECRET'); const made = DRY || !secret; if (!secret) secret = randomBytes(36).toString('base64url');
  for (const r of todo) {
    const app = `${NAME}-${r}`, plan = `${PLAN}-${r}`, fresh = !has('webapp', 'show', '-g', GROUP, '-n', app), region = value('region');
    if (fresh) { if (!region) die(`Match server ${r} does not exist yet: say where it should be, for example --region eastus2`); if (!has('appservice', 'plan', 'show', '-g', GROUP, '-n', plan)) az('appservice', 'plan', 'create', '-g', GROUP, '-n', plan, '--is-linux', '--sku', 'B1', '-l', region, '--number-of-workers', '1'); az('webapp', 'create', '-g', GROUP, '-p', plan, '-n', app, '--runtime', 'NODE:24-lts'); } // one worker: both players must meet the same referee
    az('webapp', 'update', '-g', GROUP, '-n', app, '--https-only', 'true', '--client-affinity-enabled', 'false');
    az('webapp', 'config', 'set', '-g', GROUP, '-n', app, '--web-sockets-enabled', 'true', '--always-on', 'true', '--startup-file', 'node server/relay.js', '--min-tls-version', '1.2', '--ftps-state', 'Disabled', '--http20-enabled', 'true', '--generic-configurations', '{"healthCheckPath":"/healthz"}');
    az('webapp', 'log', 'config', '-g', GROUP, '-n', app, '--docker-container-logging', 'off', '--application-logging', 'off', '--web-server-logging', 'off'); // it keeps nothing, not even logs
    settings(app, { ROLE: 'relay', RELAY_ID: r, HOME_URL: `https://${home}`, RELAY_SECRET: secret, SCM_DO_BUILD_DURING_DEPLOYMENT: 'false', WEBSITES_ENABLE_APP_SERVICE_STORAGE: 'false' });
    az('webapp', 'deploy', '-g', GROUP, '-n', app, '--src-path', RZIP, '--type', 'zip', '--track-status', 'false');
    const url = `https://${DRY ? `${app}.azurewebsites.net` : ask('webapp', 'show', '-g', GROUP, '-n', app, '--query', 'defaultHostName')}`; let ok = DRY; if (DRY) console.log(`  (wait until ${url}/healthz answers)`); for (let i = 0; i < 40 && !ok; i++) { try { ok = (await (await fetch(`${url}/healthz`, { signal: AbortSignal.timeout(8000) })).json()).ok === true; } catch {} if (!ok) await new Promise((f) => setTimeout(f, 3000)); }
    if (!ok) { console.error(`${url} is not answering yet, so home was not told about it. Run the same command again in a few minutes.`); process.exitCode = 1; continue; }
    const i = now.findIndex((x) => x.id === r), same = i >= 0 && now[i].url === url && !made; if (i < 0) now.push({ id: r, url }); else now[i].url = url;
    if (!same) { console.log(`Telling home about ${r}. Home restarts for a moment; everyone's page reconnects by itself.`); settings(NAME, { RELAYS: now.map((x) => `${x.id}=${x.url}`).join(','), RELAY_SECRET: secret }); } // only when it is already answering
    if (!DRY) console.log(`Match server ${r}: ${url}`);
  }
  if (live) console.log('Home uses a match server only while both run the same game rules. After changing the game, update home and then run: npm run azure -- --relays');
}
/** First home stops sending people there, then it goes. */
function remove(id) {
  const app = `${NAME}-${id}`, plan = `${PLAN}-${id}`, now = DRY ? [{ id, url: '' }] : relayList(setting(NAME, 'RELAYS')), left = now.filter((r) => r.id !== id); if (DRY) console.log('Dry run: nothing is changed. These are the steps:');
  if (left.length < now.length) settings(NAME, { RELAYS: left.map((x) => `${x.id}=${x.url}`).join(',') });
  if (DRY || has('webapp', 'show', '-g', GROUP, '-n', app)) az('webapp', 'delete', '-g', GROUP, '-n', app, '--keep-empty-plan'); if (DRY || has('appservice', 'plan', 'show', '-g', GROUP, '-n', plan)) az('appservice', 'plan', 'delete', '-g', GROUP, '-n', plan, '--yes'); if (!DRY) console.log(`Match server ${id} is gone.`);
}

const back = process.argv.includes('--back'), ZIP = path.join(PACK, 'app.zip'), LAST = path.join('.azure-last', 'live.zip'), PREV = path.join('.azure-last', 'previous.zip');
if (back && !fs.existsSync(PREV)) { console.error('There is no previous package on this computer.'); process.exit(1); }
// The way back is the package that is live now. If this folder does not have it, the update would be a road without return.
if (!back && !flag('pack')) { goodName(); if (!fs.existsSync(LAST) && !flag('no-way-back') && has('webapp', 'show', '-g', GROUP, '-n', NAME)) die(`${NAME} is live already, but this folder has no copy of that version (${LAST}), so --back could not bring it back. Copy .azure-last here from the folder that put it live, or add --no-way-back. Nothing was changed.`); }
if (!back) {
run('npx', ['vite', 'build', '--logLevel', 'warn']);
fs.rmSync(PACK, { recursive: true, force: true }); fs.mkdirSync(APP, { recursive: true });
for (const d of ['dist', 'shared', 'server']) fs.cpSync(d, path.join(APP, d), { recursive: true });
const pkg = JSON.parse(fs.readFileSync('package.json')); // the live server only needs ws; everything else is already built into dist
fs.writeFileSync(path.join(APP, 'package.json'), JSON.stringify({ name: pkg.name, private: true, type: 'module', scripts: { start: 'node server/index.js' }, dependencies: { ws: pkg.dependencies.ws } }));
run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund', '--silent'], { cwd: APP });
run('zip', ['-qr', '../app.zip', '.'], { cwd: APP });
console.log(`Package ready: ${(fs.statSync(path.join(PACK, 'app.zip')).size / 1e6).toFixed(1)} MB`);
}
if (process.argv.includes('--pack')) process.exit();

goodName();
if (!has('group', 'show', '-n', GROUP)) az('group', 'create', '-n', GROUP, '-l', REGION);
if (!has('appservice', 'plan', 'show', '-g', GROUP, '-n', PLAN)) az('appservice', 'plan', 'create', '-g', GROUP, '-n', PLAN, '--is-linux', '--sku', SIZE, '-l', REGION, '--number-of-workers', '1'); // one worker only: the lobby lives in memory
if (!has('webapp', 'show', '-g', GROUP, '-n', NAME)) az('webapp', 'create', '-g', GROUP, '-p', PLAN, '-n', NAME, '--runtime', 'NODE:24-lts');
az('webapp', 'update', '-g', GROUP, '-n', NAME, '--https-only', 'true', '--client-affinity-enabled', 'false'); // no cookies: there is only one server to go to
az('webapp', 'config', 'set', '-g', GROUP, '-n', NAME, '--web-sockets-enabled', 'true', '--always-on', 'true', '--startup-file', 'node server/index.js', '--min-tls-version', '1.2', '--ftps-state', 'Disabled', '--http20-enabled', 'true', '--generic-configurations', '{"healthCheckPath":"/healthz"}');
az('webapp', 'log', 'config', '-g', GROUP, '-n', NAME, '--docker-container-logging', 'filesystem');
az('webapp', 'config', 'appsettings', 'set', '-g', GROUP, '-n', NAME, '--settings', 'DATA_FILE=/home/data/moderation.json', 'SCM_DO_BUILD_DURING_DEPLOYMENT=false', 'WEBSITES_ENABLE_APP_SERVICE_STORAGE=true', 'WEBSITES_CONTAINER_STOP_TIME_LIMIT=30', 'UV_THREADPOOL_SIZE=16', ...(HOST ? [`PUBLIC_HOST=${HOST}`] : []));
if (!setting(NAME, 'STATS_KEY')) settings(NAME, { STATS_KEY: randomBytes(36).toString('base64url') }); // opens the numbers page (npm run stats). Made once, never shown, and later deploys leave it alone
az('webapp', 'deploy', '-g', GROUP, '-n', NAME, '--src-path', back ? PREV : ZIP, '--type', 'zip', '--track-status', 'false');
const host = HOST || execFileSync('az', ['webapp', 'show', '-g', GROUP, '-n', NAME, '--query', 'defaultHostName', '-o', 'tsv']).toString().trim(), url = `https://${host}`;
const page = back ? null : fs.readFileSync('dist/index.html', 'utf8'); // live means this very build is being served and the server behind it answers
let ok = false; for (let i = 0; i < 40 && !ok; i++) { try { const o = { signal: AbortSignal.timeout(8000), cache: 'no-store' }; const got = await (await fetch(url, o)).text(); ok = (page ? got === page : got.includes("Fluffdown")) && !!(await (await fetch(`${url}/ranks`, o)).json()).now; } catch {} if (!ok) await new Promise((r) => setTimeout(r, 3000)); }
console.log(ok ? `Live: ${url}` : `Deployed, but ${url} is not answering yet. Logs: az webapp log tail -g ${GROUP} -n ${NAME}`); if (!ok) process.exitCode = 1;
else if (!back) { fs.mkdirSync(path.dirname(LAST), { recursive: true }); if (fs.existsSync(LAST)) fs.renameSync(LAST, PREV); fs.copyFileSync(ZIP, LAST); }
