// Counting, for the owner: how many people come, what they play, and where it is slow. It only looks, never touches the game, and sends nothing but words from a short fixed list.
// No ids, no names, nothing from the camera except "it was on" and which way of playing was used. Whoever asks not to be tracked (Global Privacy Control, Do Not Track) sends nothing at all.
const nav = globalThis.navigator || {}, GAMES = ['dance', 'tennis', 'zombies', 'blast', 'fight'];
/** Which of five sizes: step(130, [50, 100, 200, 400]) is 2. */
export const step = (v, edges) => { const i = edges.findIndex((e) => v < e); return i < 0 ? edges.length : i; };
export const TOWN = [2, 4, 8, 15], SIZE = [0.3, 1, 2, 4], PING = [50, 100, 200, 400], FPS = [20, 30, 45, 55]; // seconds; megabytes; milliseconds; pictures a second
export const quiet = (n = nav) => n.globalPrivacyControl === true || n.doNotTrack === '1' || n.doNotTrack === 'yes' || globalThis.doNotTrack === '1' || n.webdriver === true;
const kind = () => (globalThis.matchMedia?.('(pointer:coarse)').matches ? 'phone' : 'desk');
/** Goes into the hello to the game server: "count me, I am on a phone", or 0 for "do not count me". */
export const about = () => ({ s: quiet() ? 0 : kind() });
/** Where someone came from, as one word. The address they came from is looked at here and goes no further. */
export function from(ref, search, host) {
  const q = new URLSearchParams(search), tag = q.get('from'); if (['trailer', 'x', 'reddit'].includes(tag)) return tag; if (tag === 'twitter') return 'x'; if (q.has('room')) return 'room';
  let h; try { h = new URL(ref).hostname; } catch { return 'direct'; } const is = (...l) => l.some((d) => h === d || h.endsWith(`.${d}`)); if (h === host) return 'direct';
  return is('t.co', 'x.com', 'twitter.com') || h === 'com.twitter.android' ? 'x' : is('reddit.com', 'redd.it') || h === 'com.reddit.frontpage' ? 'reddit' : /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|yandex|baidu|startpage|qwant)\.[a-z.]+$/.test(h) || h === 'search.brave.com' ? 'search' : 'other';
}
/** How long since the last visit, from a day number this browser keeps for itself. '' means they were already here today. */
export const back = (last, day) => { const d = day - last; return !Number.isInteger(last) || d < 0 ? 'new' : d === 0 ? '' : d === 1 ? 'next' : d <= 7 ? 'week' : d <= 30 ? 'month' : 'long'; };
/** Only these are ever sent. server/stats.js has the same list and drops everything else. */
export const ERR = ['TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'EvalError', 'URIError', 'AggregateError', 'NetworkError', 'NotAllowedError', 'InvalidStateError', 'AbortError', 'QuotaExceededError', 'NotSupportedError', 'SecurityError', 'Error'];
/** An error as [type, our file, line]. The message is never read: it could say anything. null if it did not happen in a file of ours. */
export function slip(err, file, line, origin) {
  let f = file, l = line; if (!f) { const m = /(https?:\/\/[^\s()]+?\.js)[^\s():]*:(\d+)/.exec(String(err?.stack || '')); f = m?.[1]; l = +m?.[2]; }
  let u; try { u = new URL(f); } catch { return null; } if (u.origin !== origin || !Number.isInteger(l)) return null; const n = /([^/]+)\.js$/.exec(u.pathname)?.[1]; return n ? [ERR.includes(err?.name) ? err.name : 'Error', `${n.replace(/-[\w-]{8}$/, '')}.js`, l] : null;
}
export class Stats {
  /** app: the game. It is looked at twice a second; nothing in the game has to know. */
  constructor(app) {
    if (quiet()) { try { delete localStorage.fd_day; } catch {} return; } this.app = app; this.q = new Set(); this.x = []; this.done = new Set(); this.slips = 0; this.match = null; this.ws = null; const safe = (f) => (...a) => { try { f(...a); } catch {} };
    const day = Math.floor(Date.now() / 864e5); try { const last = localStorage.fd_day, b = last === undefined ? (localStorage.fd_token ? '' : 'new') : back(+last, day); localStorage.fd_day = day; if (b) this.add(`back:${b}`); } catch {} // storage refused: then we do not know, and say nothing. The same for whoever was here before we began to count
    this.add('visit'); this.add(`from:${from(document.referrer, location.search, location.hostname)}`); this.link = new URLSearchParams(location.search).has('room') && performance.getEntriesByType?.('navigation')[0]?.type !== 'reload';
    this.hid = document.hidden; document.addEventListener('visibilitychange', safe(() => { if (document.hidden) { this.hid = true; this.send(); } })); addEventListener('pagehide', safe(() => { this.leave(); this.send(); })); // closed in the middle of a match: those are the ones we most need to hear about. Not when merely hidden, because people come back from another app
    addEventListener('pointerdown', safe((e) => { this.once('step:tap'); if (this.match && !e.target?.closest?.('.gbar,.menu,.modal')) this.match.used.add('touch'); }), true);
    addEventListener('keydown', safe((e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; this.once('step:tap'); if (this.match && !e.repeat && /^(Arrow\w+|.)$/.test(e.key)) this.match.used.add('keys'); }), true);
    addEventListener('error', safe((e) => this.slip(e.error, e.filename, e.lineno))); addEventListener('unhandledrejection', safe((e) => this.slip(e.reason)));
    const see = safe(() => { if ((!app.town && !app.room?.el) || document.querySelector('#boot:not(.off)')) return void requestAnimationFrame(see); // the loading picture is still in front
      requestAnimationFrame(safe(() => this.arrived())); }); see();
    setInterval(safe(() => this.look()), 500); setInterval(safe(() => this.send()), 30000);
  }
  /** The same word twice is two things that happened, so the first one goes off before the second waits. */
  add(k) { if (this.q.has(k)) this.send(); this.q.add(k); }
  once(k) { if (!this.done.has(k)) { this.done.add(k); this.add(k); } }
  slip(err, file, line) { if (this.slips >= 5) return; const s = slip(err, file, line, location.origin); if (s) { this.slips++; this.x.push(s); } }
  /** The first picture of the town (or of the room, for whoever followed a friend's link) is on the screen. */
  arrived() {
    this.once('step:town'); if (!this.hid) this.add(`town:${step(performance.now() / 1000, TOWN)}`); // a page that opened in a background tab says nothing about speed
    const all = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]; this.add(`size:${step(all.reduce((a, r) => a + (r.transferSize || 0), 0) / 1e6, SIZE)}`); setTimeout(() => this.send(), 6000);
  }
  look() {
    const { app } = this, { tracker: T, net } = app; if (app.seeking || app.guide || app.game) this.once('step:pick');
    // the camera: allowed, refused, missing, or allowed but the tracker did not load
    if (T.starting && T.starting !== this.cam) { this.cam = T.starting; T.starting.then(() => {}, (e) => { if (e?.name === 'NotAllowedError') this.once('cam:no'); else if (['NotFoundError', 'NotReadableError', 'OverconstrainedError', 'Insecure'].includes(e?.name)) this.once('cam:none'); else this.once('track'); }); }
    if (T.state === 'on') this.once('cam:yes'); if (T.health?.state === 'unable') this.once('track'); // choosing touch or keys is not a refusal: the browser never asked
    // the line: how far away the server is, and whether it was ever lost in this visit (once: on a bad connection it comes and goes)
    const ws = net?.line || null; if (ws && ws !== this.ws) { if (this.ws) this.once('drop'); this.ws = ws; this.wsAt = performance.now(); } if (ws && net.rtt < 900 && !this.done.has('ping') && performance.now() - this.wsAt > 4000) { this.done.add('ping'); this.add(`ping:${step(net.rtt, PING)}`); }
    // the ring: floated and flapped after the sneeze, or touched one of the sleepers. The town notes it in `did`. Plants and who saw a waking are counted by the server
    for (const k of ['flap', 'tickle']) if (app.town?.did?.has(k)) this.once(k);
    // the guide
    if (app.guide && app.guide !== this.guide) { const G = this.guide = app.guide; G.running?.then(() => { if (!app.wait) this.add(`guide:${G.game}:${G.L?.skipped ? 'skip' : 'done'}`); }); } // pushed aside by a match that started: neither
    if (this.link && app.room?.pal?.here) { this.link = false; this.once('invite'); }
    // the match
    const g = app.game === app.guide ? null : app.game; if (g !== this.game) { this.leave(); this.game = g; if (g && GAMES.includes(app.last)) { this.match = { game: app.last, used: new Set(), see: {}, fps: 0, n: 0, at: performance.now(), local: !!app.link?.local }; if (this.done.has('step:start')) this.once('step:again'); this.once('step:start'); if (this.match.local) this.add(`off:${app.last}`); } }
    const m = this.match; if (!m) { if (app.town && !document.hidden && performance.now() > 12000 && !this.done.has('fps')) { this.done.add('fps'); this.add(`fps:town:${step(app.fps, FPS)}`); } return; }
    if (app.lastEnd) { this.once('step:end'); if (app.lastEnd.winner === -2 && app.lastEnd.wave > 0) this.add(`wave:${Math.min(30, app.lastEnd.wave)}`); return this.leave(); }
    if (!document.hidden && performance.now() - m.at > 3000) { m.fps += app.fps; m.n++; } if (T.state === 'on' && T.see && (m.see[T.see] = (m.see[T.see] || 0) + 1) === 4) m.used.add(T.see); // seen for two seconds, not a flicker
  }
  /** A match is over or was left: which ways of playing were used, and how smooth it was. */
  leave() { const m = this.match; this.match = null; if (!m) return; this.add(`play:${m.game}`); for (const u of m.used) if (['body', 'arm', 'hand', 'touch', 'keys'].includes(u)) this.add(`ctl:${m.game}:${u}`); if (m.n > 6) this.add(`fps:${m.game}:${step(m.fps / m.n, FPS)}`); }
  /** A beacon, because it also gets through when the page is closed or never reached the game server, and it never waits in line with the moves of a match. */
  send() { if (quiet()) { this.q.clear(); this.x = []; return; } if (!this.q.size && !this.x.length) return; const e = [...this.q].slice(0, 40), body = JSON.stringify({ c: this.app.profile.country, d: kind(), e, ...(this.x.length ? { x: this.x.splice(0, 5) } : {}) }); for (const k of e) this.q.delete(k); if (!nav.sendBeacon?.('/tally', body)) fetch('/tally', { method: 'POST', body, keepalive: true, credentials: 'omit' }).catch(() => {}); }
}
/** Start looking. If even that fails, the game does not notice. */
export const watch = (app) => { try { return new Stats(app); } catch { return null; } };
