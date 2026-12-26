// The world outside, as the release tools and the live check see it: is a name there, what does an address answer, which page lies there and who hands it out, and how long is a certificate still good.
// Every question goes over a line of its own. A line that stays open always ends at the same machine, and Cloudflare has very many: that one of them has the new files says little about the next one.
// For the tests of these tools: FLUFFDOWN_PRETEND="fluffdown.com=5610 live.fluffdown.com=5611:12" leads exactly these names to ports of this computer (and says that the second one's certificate ends in 12 days). No other name exists then, so a rehearsal cannot reach anything real.
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';
import zlib from 'node:zlib';
import { lookup } from 'node:dns/promises';
import { lineOf, versionOf } from '../server/files.js';
import { hosts } from '../src/line.js';
const MAP = process.env.FLUFFDOWN_PRETEND ? new Map(process.env.FLUFFDOWN_PRETEND.trim().split(/\s+/).map((x) => { const [, name, port, days] = /^([^=]+)=(\d+)(?::(-?\d+))?$/.exec(x); return [name, { port: +port, days: +(days ?? 90) }]; })) : null;
if (MAP) console.error('This is a rehearsal (FLUFFDOWN_PRETEND): every address leads to this computer.');
/** Wait. A rehearsal has no time. */
export const nap = (ms) => new Promise((f) => setTimeout(f, MAP ? ms / 50 : ms));
/** Where a line to this address really goes, for the few places that open one themselves: [address, headers]. */
export const real = (url) => { const u = new URL(url), p = MAP?.get(u.hostname); if (!MAP) return [url, {}]; return [`${u.protocol.replace('s:', ':')}//127.0.0.1:${p?.port || 1}${u.pathname}${u.search}`, { host: u.host, 'x-forwarded-proto': /s:$/.test(u.protocol) ? 'https' : 'http' }]; };
/** The tools call themselves a browser, so that they see what players get: Cloudflare puts its counting script only into pages for browsers. */
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 fluffdown-tools';
/** One question, one answer. It never throws and never goes on to another address by itself. If there was no answer, status is 0 and `why` says the reason. */
export const ask = (url, { method = 'GET', headers = {}, ms = 10000 } = {}) => new Promise((ok) => {
  const [to, h] = real(url), end = (status, x = {}) => ok({ status, headers: {}, body: Buffer.alloc(0), ...x });
  const q = (to.startsWith('https:') ? https : http).request(to, { method, agent: false, headers: { 'user-agent': BROWSER, accept: 'text/html,*/*', ...h, ...headers }, signal: AbortSignal.timeout(ms) }, (r) => { const l = []; r.on('data', (d) => l.push(d)); r.on('end', () => end(r.statusCode, { headers: r.headers, body: Buffer.concat(l) })); r.on('error', (e) => end(0, { why: e.message })); });
  q.on('error', (e) => end(0, { why: e.name === 'AbortError' || e.name === 'TimeoutError' ? `no answer in ${ms / 1000} s` : e.message })); q.end();
});
/** What came, unpacked as a browser would do it. Nothing, if it cannot be unpacked. */
export const open = (r) => { const f = { br: zlib.brotliDecompressSync, gzip: zlib.gunzipSync, zstd: zlib.zstdDecompressSync }[r.headers['content-encoding']]; try { return f ? f(r.body) : r.body; } catch { return Buffer.alloc(0); } };
const json = async (url) => { const r = await ask(url); try { return (r.status === 200 && JSON.parse(r.body)) || {}; } catch { return {}; } };
/** What home says about itself: { ok, homes, v }, and the ranking. An empty answer is {}. */
export const health = (host) => json(`https://${host}/healthz`), ranks = (host) => json(`https://${host}/ranks`);
/** The page at an address: html, its version v, and who hands it out. cloud: Cloudflare stands in between. next: it lies at Cloudflare itself, "next door", because our own server writes the version of a file into its etag, and Cloudflare knows nothing of that. (A page that was changed on its way counts as next door, too: then its version is one that nobody knows, and the tools stop.) */
export async function page(host) {
  const r = await ask(`https://${host}/`), v = versionOf(r.body), tag = r.headers.etag || '', cloud = !!r.headers['cf-ray'] || /cloudflare/i.test(r.headers.server || '');
  return { ...r, html: r.body.toString(), v, cloud, next: cloud && r.status === 200 && !tag.includes(v) };
}
/** Which address a page calls when it lies at `host`: the rule of the page itself (src/line.js). */
export const lineAt = (html, host) => hosts(lineOf(html).join(' '), { hostname: host.replace(/:\d+$/, ''), host })[0];
/** Is there such a name? "I cannot look" is not a no: then this throws. The second name is one that must be there whenever the network is. */
export async function exists(host) {
  if (MAP) return MAP.has(host); const find = (h) => lookup(h).then(() => true, (e) => { if (e.code === 'ENOTFOUND') return false; throw new Error(`could not look up ${h}: ${e.code}`); });
  if (await find(host)) return true; if (!(await find('login.microsoftonline.com'))) throw new Error('no name can be looked up right now'); return false;
}
/** How many more days the certificate is good that `host` shows when it is asked for `name`. Throws if there is none that a browser would accept. */
export const days = (host, name = host) => (MAP ? Promise.resolve(MAP.get(host)?.days ?? Promise.reject(new Error(`there is no ${host}`))) : new Promise((ok, no) => {
  const s = tls.connect({ host, port: 443, servername: name }, () => { const till = Date.parse(s.getPeerCertificate().valid_to); s.destroy(); ok((till - Date.now()) / 864e5); }); s.setTimeout(10000, () => s.destroy(new Error('no answer in 10 s'))); s.on('error', no);
}));
