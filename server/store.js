// The one small file that must survive restarts: ranking, blocks and reports. Hashed anonymous ids only.
// Changes are kept as steps and replayed on whatever is on disk, so when a new version of the game starts while the old one is still finishing, neither loses the other's points.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
const DAY = 864e5, IDLE = 5000, fresh = () => ({ blocks: {}, reports: {}, board: { week: 0, now: {}, all: {} } }), shape = (d) => { if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('not a save file'); return { ...fresh(), ...d }; };
/** Broken content is one thing; a disk that did not answer is another, and says nothing about the file. */
export const unread = (e) => !!e.code && e.code !== 'ENOENT';
/** Take a dead lock away. Several may be waiting for it: only one of them at a time gets to do this, and looks once more first, so nobody ever removes the new lock of somebody who was quicker. */
async function clear(lock, seen) {
  const { open, stat, rm } = fs.promises, gate = `${lock}.old`, at = (f) => stat(f).then((s) => s.mtimeMs, () => 0);
  try { await (await open(gate, 'wx')).close(); } catch { const t = await at(gate); if (t && Date.now() - t > 60000) await rm(gate, { force: true }).catch(() => {}); return; } // whoever was doing this has stopped half way
  try { if ((await at(lock)) === seen) await rm(lock, { force: true }); } catch {} finally { await rm(gate, { force: true }).catch(() => {}); }
}
/** One at a time, also between an old and a new server that share the folder for a moment: read, add, write.
    Whoever is at work touches the lock twice a second. If it has not changed for three seconds (by our own clock, a shared disk may have another one), they have gone. */
export async function alone(file, fn) {
  const { open, stat, rm, readFile, utimes } = fs.promises, lock = `${file}.lock`, name = randomBytes(8).toString('hex'); let mine = false, seen = 0, at = 0;
  while (!mine) {
    try { const h = await open(lock, 'wx'); mine = true; await h.writeFile(name).finally(() => h.close()); } catch (e) {
      if (e.code !== 'EEXIST') break; const now = await stat(lock).then((s) => s.mtimeMs, () => 0); if (now !== seen) { seen = now; at = Date.now(); } else if (now && Date.now() - at > 3000) await clear(lock, seen); await new Promise((r) => setTimeout(r, 4 + Math.random() * 12));
    }
  }
  const T = mine && setInterval(() => { const d = new Date(); utimes(lock, d, d).catch(() => {}); }, 500);
  try { return await fn(); } finally { clearInterval(T); if (mine && (await readFile(lock, 'utf8').catch(() => '')) === name) await rm(lock, { force: true }).catch(() => {}); }
}
export class Store {
  constructor(file, { wait = 1000, now = Date.now } = {}) {
    Object.assign(this, { file, wait, now, steps: [], onload: () => {} }); fs.mkdirSync(path.dirname(file), { recursive: true }); this.d = this.first(); this.sweep(); const daily = setInterval(() => { this.sweep(); this.change(() => {}); }, DAY / 4); daily.unref(); if (!this.d.salt) { const s = randomBytes(16).toString('hex'); this.change((d) => { d.salt ||= s; }); }
  }
  /** The save file, or if it is damaged the newest daily copy. A damaged file is kept aside, never thrown away. */
  first() {
    try { return shape(JSON.parse(fs.readFileSync(this.file, 'utf8'))); } catch (e) { if (e.code === 'ENOENT') return fresh(); console.error('save file damaged', e.message); if (!unread(e)) try { const bad = `${this.file}.bad-${this.now()}`; fs.renameSync(this.file, bad); fs.writeFileSync(bad, fs.readFileSync(bad, 'latin1').replace(/\{"by":[^{}]*\}?/g, ''), 'latin1'); } catch {} } // without the reports: those may be nearly 7 days old already
    const old = [0, 1, 2, 3, 4, 5, 6].map((i) => `${this.file}.day${i}`).filter((f) => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    for (const f of old) try { const d = shape(JSON.parse(fs.readFileSync(f, 'utf8'))); console.error('restored from', path.basename(f)); return d; } catch {} return fresh();
  }
  /** Reports are promised to be gone after 7 days, also when nobody plays and nothing else is saved, and also from what lies beside the save file: a damaged one kept aside (for a day), and a half written one of a server that was stopped in the middle (nobody writes for ten minutes). */
  sweep() { this.prune(); const dir = path.dirname(this.file), base = `${path.basename(this.file)}.`, t = this.now(); let l = []; try { l = fs.readdirSync(dir); } catch {}
    for (const f of l) if (f.startsWith(base)) try { const x = f.slice(base.length), p = path.join(dir, f); if (/^bad-\d+$/.test(x) ? t - +x.slice(4) > DAY : /^\d+\.tmp$/.test(x) && t - fs.statSync(p).mtimeMs > 600000) fs.unlinkSync(p); } catch {} // one that cannot be removed does not keep the others
  }
  change(fn) { fn(this.d); this.steps.push(fn); this.T ||= setTimeout(() => { this.T = null; this.flush(); }, this.wait); }
  flush() { return (this.busy = (this.busy || Promise.resolve()).then(() => this.write())); }
  write() { return this.steps.length ? alone(this.file, () => this.merge()) : undefined; }
  async merge() {
    let disk = null; try { disk = shape(JSON.parse(await fs.promises.readFile(this.file, 'utf8'))); } catch (e) { if (unread(e)) { console.error('could not read before saving', e.message); this.T ||= setTimeout(() => { this.T = null; this.flush(); }, 5000); return; } } // what is on it may be newer than what we know: never write over it blindly
    const steps = this.steps; this.steps = []; if (disk) { for (const s of steps) s(disk); this.d = disk; } this.prune(); this.onload(this.d);
    const text = JSON.stringify(this.d), tmp = `${this.file}.${process.pid}.tmp`, day = Math.floor(this.now() / DAY);
    try { await fs.promises.writeFile(tmp, text); await fs.promises.rename(tmp, this.file); if (this.day !== day) { await fs.promises.writeFile(`${this.file}.day${day % 7}`, JSON.stringify({ ...this.d, reports: {} })); this.day = day; } }
    catch (e) { console.error('could not save', e.message); this.steps = [...steps, ...this.steps]; this.T ||= setTimeout(() => { this.T = null; this.flush(); }, 5000); }
  }
  prune() { const long = this.now() - 200 * DAY, idle = []; for (const [k, p] of Object.entries(this.d.people || {})) if (!p.f.length && !p.q.length) p.at < long ? delete this.d.people[k] : idle.push([p.at, k]);
    if (idle.length > IDLE) { idle.sort((a, b) => a[0] - b[0]); for (const [, k] of idle.slice(0, idle.length - IDLE)) delete this.d.people[k]; } // friend codes nobody has used yet: a script could make them by the thousand
    const old = this.now() - 7 * DAY, { reports, blocks } = this.d; for (const k in reports) if (!(reports[k] = reports[k].filter((r) => r.at > old)).length) delete reports[k]; const k = Object.keys(blocks); for (let i = 0; i < k.length - 20000; i++) delete blocks[k[i]]; }
  async close() { clearTimeout(this.T); this.T = null; await this.flush(); clearTimeout(this.T); }
}
/** Who never wants to meet whom again. It is kept in the save file, which has room for so many people and drops the oldest. A script with a new name for every block could push the real ones out,
    so in one day only so many people from one address get their first place in there (far more than a big school needs); whoever has a place keeps adding to it.
    Any block beyond that holds as well, in memory, for as long as they are here and an hour longer. The address is counted scrambled, in memory only, and forgotten with the day. */
export class Blocks {
  constructor(store, { most = 200, now = Date.now } = {}) { Object.assign(this, { store, most, now, fresh: new Map(), day: 0, brief: new Map() }); }
  one(a, b) { return !!this.store.d.blocks[a]?.includes(b) || !!this.brief.get(a)?.ids.has(b); }
  has(a, b) { return this.one(a, b) || this.one(b, a); }
  room(net) { const d = Math.floor(this.now() / DAY); if (d !== this.day) { this.day = d; this.fresh.clear(); } const n = this.fresh.get(net) || 0; if (n >= this.most) return false; this.fresh.set(net, n + 1); return true; }
  add(a, id, net) {
    if (this.one(a, id)) return;
    if (!this.store.d.blocks[a] && !this.room(net)) { const s = this.brief.get(a) || { ids: new Set() }; s.at = this.now(); s.ids.add(id); if (s.ids.size > 500) s.ids.delete(s.ids.values().next().value); this.brief.set(a, s); return; }
    this.store.change((d) => { const l = (d.blocks[a] ||= []); if (!l.includes(id)) l.push(id); if (l.length > 500) l.shift(); });
  }
  /** here(id): are they connected? */
  sweep(here) { const t = this.now(); for (const [k, s] of this.brief) if (here(k)) s.at = t; else if (t - s.at > 3600000) this.brief.delete(k); }
}
