// A new version went live while somebody has the page open. Home says in every hello which page it has: v is its fingerprint, js its first script, so that a page can tell whether that is itself.
// Where page and home are one, the new page is simply there. But the page may come from a machine near the visitor (src/line.js), and then the two are changed one after the other, some minutes apart and in either order. So we look at our own address, and fetch the page again only when the one that lies there is the one home speaks of.
//  - It is not there yet: look again in 30 to 60 seconds, everybody at another moment. If it has not come after twelve looks, something is wrong over there, or somebody changes the page on its way to us: from then on every 10 to 20 minutes.
//  - Only while nobody would mind (free). As long as somebody plays, nothing is asked for either, and coming home is the best moment to look.
//  - Once for each version at most, whatever happens. The tab remembers that. A browser that remembers nothing never does it: the old page works with a new home, and the next visit has the new one.
import { apart } from './line.js';
const SOON = 30e3, LATE = 600e3, LOOKS = 12, PAUSE = 20e3, KEY = 'fd_ver';
/** The rule alone, without a browser, so that it can be tried out (test/newer.test.js). look(): which version lies at our address? ours(js): is that us? Gives back what to do with every hello. */
export function newer({ look, ours, free, reload, memory, wait = setTimeout, stop = clearTimeout, now = () => performance.now(), chance = Math.random }) {
  let mine = '', want = '', n = 0, at = -PAUSE, T = 0, turn = 0;
  const done = (v) => { try { const l = memory[KEY] || ''; memory[KEY] = l; return l.split(' ').includes(v); } catch { return true; } };
  async function go() {
    const ok = free(), v = want, my = ++turn; if (ok) n++; stop(T); T = wait(go, (n < LOOKS ? SOON : LATE) * (1 + chance())); if (!ok) return;
    at = now(); let there = ''; try { there = await look(); } catch {} // no line, or no answer at all: the next look comes anyway
    if (my !== turn || v !== want || there !== v || !free() || done(v)) return; // while we looked, a match may have begun or home may have changed again
    memory[KEY] += ` ${v}`; stop(T); reload();
  }
  return (v, js) => {
    if (!mine && (!js || ours(js))) mine = v; // a page that was fetched between the two steps never was the one home speaks of
    if (v === mine || done(v)) { want = ''; stop(T); } else if (v !== want) { want = v; n = 0; go(); } else if (now() - at >= PAUSE) go();
  };
}
/** For the game: a function for every hello, or null where page and home are one. Also null without https, because there browsers do not let us check. */
export function twoSteps(free) {
  if (!apart() || !globalThis.crypto?.subtle) return null; let memory = null; try { memory = sessionStorage; } catch {}
  const look = async () => { const r = await fetch('/', { cache: 'no-store' }), h = await crypto.subtle.digest('SHA-1', await r.arrayBuffer()); return btoa(String.fromCharCode(...new Uint8Array(h))).replaceAll('+', '-').replaceAll('/', '_').slice(0, 20); };
  return newer({ look, free, memory, ours: (js) => [...document.scripts].some((s) => s.getAttribute('src') === js), reload: () => location.reload() });
}
