// npm run azure: builds the game and puts it live on Azure App Service. Safe to run again; it updates the same site.
// npm run azure -- --pack   only makes the package in .azure-pack/, touches nothing online.
// npm run azure -- --back   puts the previous package back, if a new version misbehaves.
// AZ_HOST is the public address (for example fluffdown.com); other addresses are sent there.
// Settings: AZ_NAME (site name, must be unique worldwide), AZ_GROUP, AZ_REGION, AZ_SIZE.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const { AZ_NAME: NAME, AZ_GROUP: GROUP = 'rg-fluffdown', AZ_REGION: REGION = 'centralindia', AZ_SIZE: SIZE = 'B1', AZ_HOST: HOST = '' } = process.env, PLAN = 'plan-fluffdown', PACK = '.azure-pack', APP = path.join(PACK, 'app');
const run = (c, a, o = {}) => execFileSync(c, a, { stdio: 'inherit', ...o }), az = (...a) => run('az', [...a, '-o', 'none', '--only-show-errors']);
const has = (...a) => { try { execFileSync('az', [...a, '-o', 'none'], { stdio: 'ignore' }); return true; } catch { return false; } };

const back = process.argv.includes('--back'), ZIP = path.join(PACK, 'app.zip'), LAST = path.join('.azure-last', 'live.zip'), PREV = path.join('.azure-last', 'previous.zip');
if (back && !fs.existsSync(PREV)) { console.error('There is no previous package on this computer.'); process.exit(1); }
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

if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(NAME || '')) { console.error('Set AZ_NAME to the site name, for example: AZ_NAME=fluffdown npm run azure'); process.exit(1); }
if (!has('group', 'show', '-n', GROUP)) az('group', 'create', '-n', GROUP, '-l', REGION);
if (!has('appservice', 'plan', 'show', '-g', GROUP, '-n', PLAN)) az('appservice', 'plan', 'create', '-g', GROUP, '-n', PLAN, '--is-linux', '--sku', SIZE, '-l', REGION, '--number-of-workers', '1'); // one worker only: the lobby lives in memory
if (!has('webapp', 'show', '-g', GROUP, '-n', NAME)) az('webapp', 'create', '-g', GROUP, '-p', PLAN, '-n', NAME, '--runtime', 'NODE:24-lts');
az('webapp', 'update', '-g', GROUP, '-n', NAME, '--https-only', 'true', '--client-affinity-enabled', 'false'); // no cookies: there is only one server to go to
az('webapp', 'config', 'set', '-g', GROUP, '-n', NAME, '--web-sockets-enabled', 'true', '--always-on', 'true', '--startup-file', 'node server/index.js', '--min-tls-version', '1.2', '--ftps-state', 'Disabled', '--http20-enabled', 'true', '--generic-configurations', '{"healthCheckPath":"/healthz"}');
az('webapp', 'log', 'config', '-g', GROUP, '-n', NAME, '--docker-container-logging', 'filesystem');
az('webapp', 'config', 'appsettings', 'set', '-g', GROUP, '-n', NAME, '--settings', 'DATA_FILE=/home/data/moderation.json', 'SCM_DO_BUILD_DURING_DEPLOYMENT=false', 'WEBSITES_ENABLE_APP_SERVICE_STORAGE=true', ...(HOST ? [`PUBLIC_HOST=${HOST}`] : []));
az('webapp', 'deploy', '-g', GROUP, '-n', NAME, '--src-path', back ? PREV : ZIP, '--type', 'zip', '--track-status', 'false');
const host = HOST || execFileSync('az', ['webapp', 'show', '-g', GROUP, '-n', NAME, '--query', 'defaultHostName', '-o', 'tsv']).toString().trim(), url = `https://${host}`;
const page = back ? null : fs.readFileSync('dist/index.html', 'utf8'); // live means this very build is being served and the server behind it answers
let ok = false; for (let i = 0; i < 40 && !ok; i++) { try { const o = { signal: AbortSignal.timeout(8000), cache: 'no-store' }; const got = await (await fetch(url, o)).text(); ok = (page ? got === page : got.includes("Fluffdown")) && !!(await (await fetch(`${url}/ranks`, o)).json()).now; } catch {} if (!ok) await new Promise((r) => setTimeout(r, 3000)); }
console.log(ok ? `Live: ${url}` : `Deployed, but ${url} is not answering yet. Logs: az webapp log tail -g ${GROUP} -n ${NAME}`); if (!ok) process.exitCode = 1;
else if (!back) { fs.mkdirSync(path.dirname(LAST), { recursive: true }); if (fs.existsSync(LAST)) fs.renameSync(LAST, PREV); fs.copyFileSync(ZIP, LAST); }
