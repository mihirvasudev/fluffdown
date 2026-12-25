import { referee } from '../shared/games.js';
import { Robot, wanted } from '../shared/robot.js';
import { about } from './stats.js';
import { lines } from './line.js';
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
/** Open a line. On a bad network the very first knock can get lost, and the browser waits seconds before it knocks again: so knock twice and take whichever opens first.
    other: another name of the same server, for the second knock. If the first name leads nowhere at all, that comes at once. */
export function dial(url, { ms = 8000, first = null, again = 2200, other = url } = {}) {
  return new Promise((ok, no) => {
    const all = []; let done = false, left = 0, more = other !== url; const end = (ws) => { if (done) return; done = true; clearTimeout(a); clearTimeout(b); for (const x of all) if (x !== ws) { x.onopen = x.onclose = x.onerror = null; try { x.close(); } catch {} } if (ws) { ws.onopen = ws.onclose = ws.onerror = null; ok(ws); } else no(new Error('offline')); };
    const knock = (to, ws) => { try { ws ||= new WebSocket(to); } catch { return end(); } all.push(ws); left++; if (ws.readyState === 1) return end(ws); ws.onopen = () => end(ws); ws.onerror = () => {}; ws.onclose = () => { if (--left > 0) return; if (more) second(); else end(); }; }, second = () => { clearTimeout(a); more = false; knock(other); };
    const a = setTimeout(second, again), b = setTimeout(() => end(), ms); knock(url, first);
  });
}
const CALM = 4000, BRISK = 1500, KEEP = 10000, AWAY = 4010; // how often we ask whether the line is alive, normally and in a match; how long a server keeps our seat; and what we say when we drop a dead line but are coming back
/** One open line to a server: keeps its clock in step, notices when the line is dead, and never lets old news queue up in front of new. */
class Line {
  constructor(ws, { clock, hear, lost, calm = CALM }) {
    Object.assign(this, { ws, clock, hear, lost, calm, quiet: 0, n: 0, heard: 0, wait: new Map() });
    ws.onmessage = ({ data }) => { let m; try { m = JSON.parse(data); } catch { return; } this.quiet = 0; this.heard = perf(); if (m.t === 'pong') return clock.add(m.c, m.s); this.hear(m); }; ws.onclose = (e) => this.end(e.code); this.ping();
  }
  /** A quick burst to find the clock, then lightly for as long as the line is open. Three unanswered in a row after that: the line looks open but is dead. */
  ping() { if (this.over) return; if (this.quiet++ > (this.n < 9 ? 12 : 2)) return this.end(0, AWAY); this.raw({ t: 'ping', c: perf() }); this.T = setTimeout(() => this.ping(), ++this.n < 7 ? 150 : this.n < 10 ? 900 : this.calm); }
  raw(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  /** Poses and footsteps only matter while they are fresh: if the line is backed up, keep just the newest of each until it clears. */
  send(m) { if ((m.t === 'pose' || m.t === 'walk') && this.ws.bufferedAmount > 600) { this.wait.set(m.t, m); this.F ||= setTimeout(() => this.flush(), 60); return; } if (this.wait.size) this.wait.delete(m.t); this.raw(m); }
  flush() { this.F = 0; if (this.over) return; if (this.ws.bufferedAmount > 600) { this.F = setTimeout(() => this.flush(), 60); return; } for (const m of this.wait.values()) this.raw(m); this.wait.clear(); }
  end(code, why) { if (this.over) return; this.over = true; clearTimeout(this.T); clearTimeout(this.F); const ws = this.ws; ws.onmessage = ws.onclose = null; try { why ? ws.close(why) : ws.close(); } catch {} this.lost?.(code); }
  /** Is it still alive? Find out now, not in ten seconds. */
  poke(ms = 2500) { if (this.over) return; const t = perf(); this.raw({ t: 'ping', c: t }); setTimeout(() => { if (this.heard < t) this.end(0, AWAY); }, ms); }
}
const TOLD = ['start', 'ev', 'end'], HOME = ['ready', 'ev', 'pose', 'emote', 'leave'], AFRESH = ['town', 'isle', 'queue', 'robot', 'create', 'join', 'quit'], AGAIN = 5 * 60000, LOOKS = [4000, 12000]; // the last two: how often we look how far the match servers are, and how soon after the first two looks
/** The secret of your own island: 32 random bytes in an entry of their own, made only when the server says that there is something to keep. Whoever has it has the home, so it goes nowhere but to our own server, and never into an address or a message on the screen. */
const HOMEKEY = 'fd_home', isKey = (k) => typeof k === 'string' && /^[\w-]{43}$/.test(k), homeKey = () => { try { const k = localStorage[HOMEKEY]; return isKey(k) ? k : null; } catch { return null; } };
const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** Connection to the game server. `now()` is the shared clock. */
export class Net {
  constructor(onMsg) {
    this.onMsg = onMsg; this.clock = new Clock(); this.up = false; this.near = null; this.was = []; this.missed = this.room = false; this.lost = 0;
    if (typeof addEventListener === 'function') { addEventListener('online', () => this.poke()); navigator.connection?.addEventListener?.('change', () => { this.poke(1200); this.near = null; this.was = []; this.scout(4000); }); } // from wifi to mobile: the old line is usually gone
  }
  get rtt() { return this.clock.rtt; } get off() { return this.clock.off; }
  token() { let t = this.tok; try { t ||= localStorage.fd_token; } catch {} if (!t) t = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); this.tok = t; try { localStorage.fd_token = t; } catch {} return t; } // private windows may refuse storage: then you are someone new next time
  /** There is something to keep now. Two windows may be asked at the same moment: both write, wait a moment and then use what is there. A browser that keeps nothing gets no home that is kept; everything can be played all the same. */
  async keep() { if (!homeKey()) { try { localStorage[HOMEKEY] = newKey(); } catch { return; } await nap(60); } const key = homeKey(); if (key) this.send({ t: 'homekey', key }); }
  /** Is an island of this browser kept on the server? */
  get keeps() { return !!homeKey(); }
  connect(profile) {
    this.profile = profile; const hello = () => ({ t: 'hello', n: 1, isle: 1, token: this.token(), profile: this.profile, ...(homeKey() ? { h: homeKey() } : {}), ...about(), ...(this.missed ? { back: true, ...(this.seat ? { got: this.seat.got } : {}) } : {}) }); if (this.up) this.send(hello()); if (this.p) return this.p; // the line may be open while home has not said hello yet: then everybody waits for it. A robot that is asked for before the town would be sent away again by the town
    return (this.p = (async () => {
      const early = globalThis.__early; globalThis.__early = null; // the page opened a line before this code had even arrived
      try {
        const [url, other] = lines(this.lost), ws = await dial(url, { other, first: early && early.readyState < 2 ? early : null, ...(this.seat ? { ms: 3000, again: 900 } : {}) });
        await new Promise((ok, no) => {
          const to = setTimeout(() => L.end(), 7000); let known = false;
          const L = this.line = new Line(ws, { clock: this.clock, hear: (m) => { if (m.t === 'hello') { clearTimeout(to); known = true; this.lost = 0; if (m.relays) this.relays = m.relays; ok(); } if (m.t === 'home') { this.far?.back(); return; } if (m.t === 'still') { this.missed = false; this.seated(true); return; } if (m.t === 'lost') { if (this.seat) this.offline(); return; } this.count(m); if (m.t === 'left') this.far?.stop(); if (m.t === 'room') this.room = true; if (m.t === 'room' || m.t === 'match') this.missed = false; if (m.t === 'key') { this.keep(); return; } if (m.t === 'nohome') { this.bye = !!m.later; if (m.ok) try { localStorage.removeItem(HOMEKEY); } catch {} } if (m.t === 'hello' && this.bye) this.send({ t: 'nohome', sure: true }); /* the server was started again before it had deleted our home: ask once more */ this.onMsg(m); if (m.t === 'hello' && m.relays) this.scout(); }, lost: () => { clearTimeout(to); this.up = false; this.p = null; this.line = null; no(new Error('offline')); if (!known) return; if (this.far?.in) { this.missed = true; this.rejoin(); } else if (this.playing?.on) this.hold(); else this.offline(); } });
          this.up = true; L.send(hello());
        });
      } catch (e) { this.p = null; this.lost++; throw e; }
    })());
  }
  now() { return this.clock.now(); }
  /** What the referee has told us here at home, so that a server we come back to knows where to go on. */
  count(m) { const p = this.playing; if (!p || p.far || !TOLD.includes(m.t)) return; p.got++; if (m.t === 'start') { p.on = true; if (this.line) this.line.calm = BRISK; } if (m.t === 'end') p.on = false; }
  /** The line broke in the middle of a match that is played at home. Our seat is kept for a while: hurry back to it. */
  hold() { this.missed = true; if (this.seat) return void this.rejoin(); const p = this.seat = this.playing; this.onMsg({ t: 'hang', me: true, on: true }); this.H = setTimeout(() => { if (this.seat === p) this.offline(); }, KEEP); this.rejoin(); }
  seated(yes) { clearTimeout(this.H); if (!this.seat) return; if (yes && this.line) this.line.calm = BRISK; this.seat = null; if (yes) this.onMsg({ t: 'hang', me: true, on: false }); }
  offline() { this.seated(); if (this.playing) this.playing.on = false; this.missed = false; this.onMsg({ t: 'offline' }); }
  /** The line home is gone while we are playing on a match server. It does not matter why: the match goes on there, and we quietly find our way back.
      If home still knows our match and our room it says 'still'. If not (it was restarted) `missed` stays true until the page starts something new. */
  async rejoin(n = 0) { await nap(Math.min(this.seat ? 1000 : 10000, (this.seat ? 100 : 600) * 1.5 ** n) * (0.7 + Math.random() * 0.6)); if (!this.missed || this.up) return; try { await this.connect(this.profile); } catch { this.rejoin(n + 1); } }
  /** Back from another app: is the line still alive? */
  poke(ms) { this.line?.poke(ms); this.far?.line?.poke(ms); }
  send(m) {
    if ((m.t === 'block' || m.t === 'report') && m.id === undefined) this.far?.part(); if (AFRESH.includes(m.t)) { this.missed = this.room = false; this.seated(); }
    if (this.missed) { if (m.t === 'again') return void nap(0).then(() => this.onMsg({ t: 'left' })); if (m.t === 'befriend' && m.code === undefined) return void nap(0).then(() => this.onMsg({ t: 'friended', state: 'full' })); if (m.t === 'block' || m.t === 'report') return void nap(0).then(() => this.missed && this.offline()); } // home does not know who that was any more: better to say so than to wait for ever
    this.line?.send(m);
  }

  // ---------- match servers ----------
  /**
   * How far is each match server? Told to home, which picks the best one for both players. Never measured during a match.
   * A crowded line answers late, and just after arriving it is at its most crowded, with all the sounds coming in: one look there can turn 80 ms into a second, and then the first match is played on the other side of the world.
   * So on every new network we look three times in the first half minute and believe the quickest answer. After that every few minutes will do.
   */
  scout(wait = 300) { clearTimeout(this.S); if (this.relays?.length) this.S = setTimeout(async () => { if (this.far || this.playing) return this.scout(5000); if (this.looking) return; /* it calls again when it is done */ if (!this.near || this.was.length <= LOOKS.length || perf() - this.nearAt > AGAIN * 0.9) { const o = {}, was = this.was; this.looking = true; await Promise.all(this.relays.map(async ({ id, url }) => { const v = await howFar(url); if (v !== null) o[id] = v; })); this.looking = false; if (was !== this.was) return this.scout(0); /* another network by now */ this.nearAt = perf(); was.push(o); if (was.length > LOOKS.length + 1) was.shift(); this.near = {}; for (const x of was) for (const id in x) this.near[id] = Math.min(this.near[id] ?? 1e4, x[id]); } if (Object.keys(this.near).length) this.send({ t: 'near', ms: this.near }); this.scout(LOOKS[this.was.length - 1] ?? AGAIN); }, wait); this.S?.unref?.(); }
  /**
   * The line for one match. Home may name a match server closer to both players (`at`); then only the match itself goes there.
   * If that server cannot be reached, or is lost, the match simply carries on at home. The game never needs to know.
   * If only our line breaks after the start, our seat is kept for ten seconds: we come back to it with the key we got, and hear what we missed.
   */
  matchLink(m) {
    this.far?.close(); this.missed = false; this.seated(); const net = this, me = this.playing = { got: 0, on: false, far: false }, bot = !!m.rival?.bot, free = () => { if (net.playing !== me) return; net.playing = null; if (net.line) net.line.calm = CALM; if (net.seat === me) { net.seated(); net.missed = false; if (net.room) nap(0).then(() => net.up || net.offline()); } }, home = { bot, send: (x) => net.send(x), now: () => net.now(), close: free, get where() { return 'home'; } }; if (!m.at?.url || !m.at.ticket) return home;
    me.far = true; let state = 'dialling', L = null, ready = false, key = null, begun = false, ended = false, till = 0, retry = 0; const clock = new Clock(), held = [];
    const far = net.far = {
      get line() { return L; }, get in() { return state === 'in' || state === 'back'; },
      /** Home referees from here on. It hears that we are ready once, whichever way it learned of the trouble. */
      back() { if (state === 'home' || state === 'shut') return; state = 'home'; me.far = false; clearTimeout(to); clearTimeout(retry); if (net.far === far) net.far = null; const l = L; L = null; l?.end(); if (net.missed) return net.offline(); if (ready) net.send({ t: 'ready' }); for (const x of held.splice(0)) if (x.t !== 'ready') net.send(x); },
      /** We are blocking or reporting the other one: the match ends here and now, and they get nothing for it. */
      part() { if (state === 'in') L.send({ t: 'leave', no: true }); },
      /** Home says the other one has left: nothing to go back to. */
      stop() { if (state === 'home' || state === 'shut') return; state = 'home'; me.far = false; clearTimeout(to); clearTimeout(retry); if (net.far === far) net.far = null; const l = L; L = null; l?.end(); },
      over() { state = 'home'; me.far = false; if (net.far === far) net.far = null; L = null; }, // the match is finished: rematch and goodbyes go through home
      close() { free(); if (state === 'shut') return; if (net.missed && net.room) nap(0).then(() => net.missed && net.offline()); const l = L; // our room has to be opened again
        state = 'shut'; clearTimeout(to); clearTimeout(retry); if (net.far === far) net.far = null; L = null; l?.end(); },
    };
    const to = setTimeout(() => far.back(), 4500), url = `${m.at.url.replace(/^http/, 'ws')}/match`;
    const talk = (ws, first) => {
      ws.send(JSON.stringify({ t: 'ticket', ...first })); let known = false;
      const l = L = new Line(ws, { clock, calm: BRISK, lost: (code) => { if (l !== L) return; L = null; if (code === 4000 && known) return far.over(); if (state === 'in' && begun && key && code !== 4002) return again(true); if (state !== 'back') return far.back(); clearTimeout(retry); if (code && code !== 1006) refused(code); else retry = setTimeout(again, 400); }, hear: (x) => {
        if (state === 'shut') return; if (x.t === 'in') { const back = state === 'back'; known = true; key = x.key || null; state = 'in'; clearTimeout(to); clearTimeout(retry); for (const h of held.splice(0)) l.send(h); if (back && !ended) net.onMsg({ t: 'hang', me: true, on: false }); return; }
        if (state !== 'in') return; if (TOLD.includes(x.t)) me.got++; if (x.t === 'start') begun = true; if (x.t === 'end') ended = true; net.onMsg(x);
      } });
    };
    /** Our line broke in mid-match. Knock until we are back in our seat, or until it is no longer kept. */
    const again = (now) => {
      if (now) { state = 'back'; till = perf() + KEEP; if (!ended) net.onMsg({ t: 'hang', me: true, on: true }); } if (perf() > till) return lost();
      dial(url, { ms: 2500, again: 800 }).then((ws) => { if (state !== 'back') return ws.close(); talk(ws, { back: key, got: me.got }); retry = setTimeout(() => L?.end(1006, AWAY), 2500); }, () => { if (state !== 'back') return; if (!ended) net.send({ t: 'ready' }); retry = setTimeout(again, 400); }); // home takes over if it cannot hear that server either
    };
    /** The server has given our seat away, or is being replaced. Home says what happens next; if it says nothing, we have lost the line. */
    const refused = (code) => { if (code === 4002) return far.back(); retry = setTimeout(lost, 1500); };
    const lost = () => { if (state !== 'back') return; if (ended) return far.over(); state = 'home'; me.far = false; if (net.far === far) net.far = null; if (net.missed) return net.offline(); net.send({ t: 'leave' }); net.offline(); };
    dial(url, { ms: 4300, again: 1500 }).then((ws) => { if (state !== 'dialling') return ws.close(); talk(ws, { ticket: m.at.ticket }); }, () => far.back());
    return {
      bot, get where() { return state; }, close: () => far.close(), now: () => (far.in ? clock.now() : net.now()),
      send(x) { if (x.t === 'ready') ready = true; if (!HOME.includes(x.t) || state === 'home') return net.send(x); if (state === 'shut') return; if (x.t === 'leave') { if (state === 'in') L.send(x); net.send(x); return far.close(); } if (state === 'in') L.send(x); else if (state === 'dialling') held.push(x); }, // what you do while your line is broken does not count: the match has gone on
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
  /** ask: { who, pride, fast }, the same words the server gets, checked in the same way. rival: what the one you asked for looks like, if you asked for one. */
  constructor(game, song, onMsg, ask) {
    const { bot, pride, lead } = wanted(ask); this.rival = bot; this.bot = this.local = true; this.m = referee({ game, song, lead, now: () => this.now(), send: (i, x) => { const y = structuredClone(x); i ? this.r?.hear(y) : queueMicrotask(() => onMsg(y)); } }); this.r = new Robot(this.m, { pride });
  }
  now() { return performance.now(); }
  send(m) { if (m.t === 'ready') this.m.setReady(0); if (m.t === 'ev') this.m.event(0, m.e); if (m.t === 'leave') { this.m.stop(); this.r.stop(); } }
  close() { this.m.stop(); this.r.stop(); }
}
