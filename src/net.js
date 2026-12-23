import { Match } from '../shared/match.js';
import { Robot } from '../shared/robot.js';
/** Connection to the game server. `now()` is the shared clock. */
export class Net {
  constructor(onMsg) { this.onMsg = onMsg; this.off = 0; this.rtt = 999; this.up = false; }
  token() { let t = this.tok; try { t ||= localStorage.fd_token; } catch {} if (!t) t = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); this.tok = t; try { localStorage.fd_token = t; } catch {} return t; } // private windows may refuse storage: then you are someone new next time
  connect(profile) {
    this.profile = profile; if (this.up) { this.send({ t: 'hello', token: this.token(), profile }); return Promise.resolve(); } if (this.p) return this.p;
    return (this.p = new Promise((ok, no) => {
      const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play`); const to = setTimeout(() => ws.onclose?.(), 7000); // a phone that changes network can leave a line that looks open but is dead: three unanswered pings end it
      ws.onopen = () => { this.up = true; this.send({ t: 'hello', token: this.token(), profile: this.profile }); let n = 0; this.quiet = 0; const ping = () => { if (ws.readyState !== 1) return; if (this.quiet++ > (n < 6 ? 12 : 2)) return ws.onclose(); this.send({ t: 'ping', c: performance.now() }); setTimeout(ping, ++n < 6 ? 150 : 4000); }; ping(); };
      ws.onmessage = ({ data }) => { const m = JSON.parse(data); this.quiet = 0; if (m.t === 'pong') { const r = performance.now() - m.c; if (r < this.rtt + 5) { this.rtt = r; this.off = m.s + r / 2 - performance.now(); } else this.rtt += 1; return; } if (m.t === 'hello') { clearTimeout(to); ok(); } this.onMsg(m); };
      ws.onclose = () => { ws.onclose = ws.onmessage = ws.onopen = null; try { ws.close(); } catch {} clearTimeout(to); const was = this.up; this.up = false; this.p = null; this.rtt = 999; no(new Error('offline')); if (was) this.onMsg({ t: 'offline' }); };
    }));
  }
  now() { return performance.now() + this.off; }
  /** Back from another app: is the line still alive? Find out now, not in ten seconds. */
  poke() { const ws = this.ws; if (!this.up || ws?.readyState !== 1) return; this.quiet = 1; this.send({ t: 'ping', c: performance.now() }); setTimeout(() => { if (this.ws === ws && this.up && this.quiet > 0) ws.onclose?.(); }, 2500); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
}
/** Same referee, running in the page, for when the server cannot be reached. Nothing here counts for the ranking. */
export class LocalLink {
  constructor(game, song, onMsg) {
    this.bot = this.local = true; this.m = new Match({ game, song, now: () => this.now(), send: (i, x) => { const y = structuredClone(x); i ? this.r.hear(y) : queueMicrotask(() => onMsg(y)); } }); this.r = new Robot(this.m);
  }
  now() { return performance.now(); }
  send(m) { if (m.t === 'ready') this.m.setReady(0); if (m.t === 'ev') this.m.event(0, m.e); if (m.t === 'leave') { this.m.stop(); this.r.stop(); } }
}
