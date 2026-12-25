// Counting, for the owner: was this world opened, and did somebody see its end? Two words, each of them once a visit, and nothing about who it was.
// The rules are those of src/stats.js, which counts in the town, and test/stats.test.js holds the two against each other. They stand here a second time, because a file that both of them load would be one file more to wait for before the town is there.
const nav = globalThis.navigator || {}, told = new Set();
export const quiet = (n = nav) => n.globalPrivacyControl === true || n.doNotTrack === '1' || n.doNotTrack === 'yes' || globalThis.doNotTrack === '1' || n.webdriver === true;
/** The flag of the character, as the town counts it. Whoever has none yet gets the one the town would give. */
const flag = () => { try { const p = JSON.parse(localStorage.fd_profile || 'null'); if (p) return p.country; } catch { /* no memory here */ } return (nav.language || '').split('-')[1]?.toLowerCase(); };
/** world: 'turn' or 'hide'. what: 'open' or 'end'. The list of what a page may say is in server/stats.js. */
export function count(world, what) {
  try {
    const k = `world:${world}:${what}`; if (told.has(k) || quiet()) return; told.add(k); const body = JSON.stringify({ c: flag(), d: matchMedia('(pointer:coarse)').matches ? 'phone' : 'desk', e: [k] });
    if (!nav.sendBeacon?.('/tally', body)) fetch('/tally', { method: 'POST', body, keepalive: true, credentials: 'omit' }).catch(() => {});
  } catch { /* counting never stops a game */ }
}
