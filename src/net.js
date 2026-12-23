import { referee } from '../shared/games.js';
import { Robot } from '../shared/robot.js';
import { about } from './stats.js';
const perf = () => performance.now(), nap = (ms) => new Promise((r) => setTimeout(r, ms));
/**
 * The shared clock. Every ping gives one guess of the difference between the server's clock and ours, wrong by at most half its round trip.
 * The quick ones are the honest ones, so the answer is the middle of the best few. It is reached by drifting, never by jumping, so nothing in a match ever skips a beat.
 */
export class Clock {
  constructor(now = perf) { this.perf = now; this.reset(); }
  reset() { this.s = []; this.off = this.goal = 0; this.rtt = 999; this.n = 0; this.odd = 0; this.at = this.perf(); }
  /** sent and got are our own times, server is what the server's clock said in between. */
  add(sent, server, got = this.perf()) {
    const r = got - sent, o = server + r / 2 - got; if (!(r >= 0 && r < 20000) || !Number.isFinite(o)) return;
    // two answers in a row that cannot both be true with the clock we had: a computer that slept, or a server that set its watch. Start again.
    if (this.n > 2 && Math.abs(o - this.goal) > (r + this.rtt) / 2 + 40) { if (++this.odd < 2) return; this.s = []; this.n = 0; } this.odd = 0;
    this.s = this.s.filter((x) => got - x.at < 120000).slice(-31); this.s.push({ r, o, at: got }); this.n++;
    const best = [...this.s].sort((a, b) => a.r - b.r), low = best[0].r, l = best.filter((x, i) => i < 3 || (i < 9 && x.r < low * 1.15 + 6)).map((x) => x.o).sort((a, b) => a - b), m = l.length >> 1;
    this.rtt = low; this.goal = l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2; if (this.n < 6) { this.off = this.goal; this.at = got; } // still settling in: nothing depends on it yet
  }
  /** At most 15 thousandths faster or slower than real time (more if it is far out), and always forwards. */
  now(t = this.perf()) { const d = Math.max(0, t - this.at), e = this.goal - this.off, s = d * (Math.abs(e) > 120 ? 0.2 : 0.015); this.at = Math.max(this.at, t); this.off += Math.max(-s, Math.min(s, e)); return t + this.off; }
}
/** Open a line. On a bad network the very first knock can get lost, and the browser waits seconds before it knocks again: so knock twice and take whichever opens first. */
export function dial(url, { ms = 8000, first = null, again = 2200 } = {}) {
  return new Promise((ok, no) => {
    const all = []; let done = false, left = 0; const end = (ws) => { if (done) return; done = true; clearTimeout(a); clearTimeout(b); for (const x of all) if (x !== ws) { x.onopen = x.onclose = x.onerror = null; try { x.close(); } catch {} } if (ws) { ws.onopen = ws.onclose = ws.onerror = null; ok(ws); } else no(new Error('offline')); };
    const knock = (ws) => { try { ws ||= new WebSocket(url); } catch { return end(); } all.push(ws); left++; if (ws.readyState === 1) return end(ws); ws.onopen = () => end(ws); ws.onerror = () => {}; ws.onclose = () => { if (--left <= 0) end(); }; };
    const a = setTimeout(() => knock(), again), b = setTimeout(() => end(), ms); knock(first);
  });
}
/** One open line to a server: keeps its clock in step, notices when the line is dead, and never lets old news queue up in front of new. */
class Line {
  constructor(ws, { clock, hear, lost, calm = 4000 }) {
    Object.assign(this, { ws, clock, hear, lost, calm, quiet: 0, n: 0, heard: 0, wait: new Map() });
    ws.onmessage = ({ data }) => { let m; try { m = JSON.parse(data); } catch { return; } this.quiet = 0; this.heard = perf(); if (m.t === 'pong') return clock.add(m.c, m.s); this.hear(m); }; ws.onclose = (e) => this.end(e.code); this.ping();
  }
  /** A quick burst to find the clock, then lightly for as long as the line is open. Three unanswered in a row after that: the line looks open but is dead. */
  ping() { if (this.over) return; if (this.quiet++ > (this.n < 9 ? 12 : 2)) return this.end(); this.raw({ t: 'ping', c: perf() }); this.T = setTimeout(() => this.ping(), ++this.n < 7 ? 150 : this.n < 10 ? 900 : this.calm); }
  raw(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  /** Poses and footsteps only matter while they are fresh: if the line is backed up, keep just the newest of each until it clears. */
  send(m) { if ((m.t === 'pose' || m.t === 'walk') && this.ws.bufferedAmount > 600) { this.wait.set(m.t, m); this.F ||= setTimeout(() => this.flush(), 60); return; } if (this.wait.size) this.wait.delete(m.t); this.raw(m); }
  flush() { this.F = 0; if (this.over) return; if (this.ws.bufferedAmount > 600) { this.F = setTimeout(() => this.flush(), 60); return; } for (const m of this.wait.values()) this.raw(m); this.wait.clear(); }
  end(code) { if (this.over) return; this.over = true; clearTimeout(this.T); clearTimeout(this.F); const ws = this.ws; ws.onmessage = ws.onclose = null; try { ws.close(); } catch {} this.lost?.(code); }
  /** Is it still alive? Find out now, not in ten seconds. */
  poke(ms = 2500) { if (this.over) return; const t = perf(); this.raw({ t: 'ping', c: t }); setTimeout(() => { if (this.heard < t) this.end(); }, ms); }
}
const HOME = ['ready', 'ev', 'pose', 'emote', 'leave'];
/** Connection to the game server. `now()` is the shared clock. */
export class Net {
  constructor(onMsg) {
    this.onMsg = onMsg; this.clock = new Clock(); this.up = false; this.near = null;
    if (typeof addEventListener === 'function') { addEventListener('online', () => this.poke()); navigator.connection?.addEventListener?.('change', () => { this.poke(); this.near = null; this.scout(4000); }); } // from wifi to mobile: the old line is usually gone
  }
  get rtt() { return this.clock.rtt; } get off() { return this.clock.off; }
  token() { let t = this.tok; try { t ||= localStorage.fd_token; } catch {} if (!t) t = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); this.tok = t; try { localStorage.fd_token = t; } catch {} return t; } // private windows may refuse storage: then you are someone new next time
  connect(profile) {
    this.profile = profile; const hello = () => ({ t: 'hello', token: this.token(), profile: this.profile, ...about() }); if (this.up) { this.send(hello()); return Promise.resolve(); } if (this.p) return this.p;
    return (this.p = (async () => {
      const early = globalThis.__early; globalThis.__early = null; // the page opened a line before this code had even arrived
      try {
        const ws = await dial(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play`, { first: early && early.readyState < 2 ? early : null });
        await new Promise((ok, no) => {
          const to = setTimeout(() => L.end(), 7000); let known = false;
          const L = this.line = new Line(ws, { clock: this.clock, hear: (m) => { if (m.t === 'hello') { clearTimeout(to); known = true; if (m.relays) this.relays = m.relays; ok(); } if (m.t === 'home') { this.far?.back(); return; } this.onMsg(m); if (m.t === 'hello' && m.relays) this.scout(); }, lost: () => { clearTimeout(to); this.up = false; this.p = null; this.line = null; no(new Error('offline')); if (known) this.onMsg({ t: 'offline' }); } });
          this.up = true; L.send(hello());
        });
      } catch (e) { this.p = null; throw e; }
    })());
  }
  now() { return this.clock.now(); }
  /** Back from another app: is the line still alive? */
  poke() { this.line?.poke(); this.far?.line?.poke(); }
  send(m) { this.line?.send(m); }

  // ---------- match servers ----------
  /** How far is each match server? Measured quietly once, a moment after arriving, and told to home, which picks the best one for both players. */
  scout(wait = 1200) { clearTimeout(this.S); if (this.relays?.length) this.S = setTimeout(async () => { if (this.far) return this.scout(5000); if (!this.near) { const o = {}; await Promise.all(this.relays.map(async ({ id, url }) => { const v = await howFar(url); if (v !== null) o[id] = v; })); this.near = o; } if (Object.keys(this.near).length) this.send({ t: 'near', ms: this.near }); }, wait); }
  /**
   * The line for one match. Home may name a match server closer to both players (`at`); then only the match itself goes there.
   * If that server cannot be reached, or is lost, the match simply carries on at home. The game never needs to know.
   */
  matchLink(m) {
    this.far?.close(); const net = this, bot = !!m.rival?.bot, home = { bot, send: (x) => net.send(x), now: () => net.now(), close() {}, get where() { return 'home'; } }; if (!m.at?.url || !m.at.ticket) return home;
    let state = 'dialling', L = null, ready = false; const clock = new Clock(), held = [];
    const far = net.far = {
      get line() { return L; },
      /** Home referees from here on. It hears that we are ready once, whichever way it learned of the trouble. */
      back() { if (state === 'home' || state === 'shut') return; state = 'home'; clearTimeout(to); if (net.far === far) net.far = null; const l = L; L = null; l?.end(); if (ready) net.send({ t: 'ready' }); for (const x of held.splice(0)) if (x.t !== 'ready') net.send(x); },
      over() { state = 'home'; if (net.far === far) net.far = null; L = null; }, // the match is finished: rematch and goodbyes go through home
      close() { if (state === 'shut') return; const l = L; state = 'shut'; clearTimeout(to); if (net.far === far) net.far = null; L = null; l?.end(); },
    };
    const to = setTimeout(() => far.back(), 4500);
    dial(`${m.at.url.replace(/^http/, 'ws')}/match`, { ms: 4300, again: 1500 }).then((ws) => {
      if (state !== 'dialling') return ws.close(); ws.send(JSON.stringify({ t: 'ticket', ticket: m.at.ticket }));
      L = new Line(ws, { clock, calm: 2000, lost: (code) => (code === 4000 && state === 'in' ? far.over() : far.back()), hear: (x) => { if (state === 'shut') return; if (x.t === 'in') { state = 'in'; clearTimeout(to); for (const h of held.splice(0)) L.send(h); return; } if (state === 'in') net.onMsg(x); } });
    }, () => far.back());
    return {
      bot, get where() { return state; }, close: () => far.close(), now: () => (state === 'in' ? clock.now() : net.now()),
      send(x) { if (x.t === 'ready') ready = true; if (!HOME.includes(x.t) || state === 'home') return net.send(x); if (state === 'shut') return; if (x.t === 'leave') { if (state === 'in') L.send(x); net.send(x); return far.close(); } if (state === 'in') L.send(x); else held.push(x); },
    };
  }
}
/** The smallest of a few round trips on an open line, in ms, or null if it does not answer. */
async function howFar(url) {
  let ws; try { ws = await dial(`${url.replace(/^http/, 'ws')}/match`, { ms: 5000, again: 2500 }); } catch { return null; }
  return new Promise((ok) => { let best = null, n = 0; const end = () => { clearTimeout(to); ws.onmessage = ws.onclose = null; try { ws.close(); } catch {} ok(best === null ? null : Math.round(best * 10) / 10); }, to = setTimeout(end, 3500), ask = () => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'ping', c: perf() })); ws.onclose = end; ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.t !== 'pong') return; const r = perf() - m.c; best = best === null ? r : Math.min(best, r); if (++n >= 5) end(); else nap(60).then(ask); }; ask(); });
}
/** Same referee, running in the page, for when the server cannot be reached. Nothing here counts for the ranking. */
export class LocalLink {
  constructor(game, song, onMsg) {
    this.bot = this.local = true; this.m = referee({ game, song, now: () => this.now(), send: (i, x) => { const y = structuredClone(x); i ? this.r?.hear(y) : queueMicrotask(() => onMsg(y)); } }); this.r = new Robot(this.m);
  }
  now() { return performance.now(); }
  send(m) { if (m.t === 'ready') this.m.setReady(0); if (m.t === 'ev') this.m.event(0, m.e); if (m.t === 'leave') { this.m.stop(); this.r.stop(); } }
  close() { this.m.stop(); this.r.stop(); }
}
