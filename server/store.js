// The one small file that must survive restarts: ranking, blocks and reports. Hashed anonymous ids only.
// Changes are kept as steps and replayed on whatever is on disk, so when a new version of the game starts while the old one is still finishing, neither loses the other's points.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
const DAY = 864e5, fresh = () => ({ blocks: {}, reports: {}, board: { week: 0, now: {}, all: {} } }), shape = (d) => { if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('not a save file'); return { ...fresh(), ...d }; };
export class Store {
  constructor(file, { wait = 1000, now = Date.now } = {}) {
    Object.assign(this, { file, wait, now, steps: [], onload: () => {} }); fs.mkdirSync(path.dirname(file), { recursive: true }); this.d = this.first(); if (!this.d.salt) { const s = randomBytes(16).toString('hex'); this.change((d) => { d.salt ||= s; }); }
  }
  /** The save file, or if it is damaged the newest daily copy. A damaged file is kept aside, never thrown away. */
  first() {
    try { return shape(JSON.parse(fs.readFileSync(this.file, 'utf8'))); } catch (e) { if (e.code === 'ENOENT') return fresh(); console.error('save file damaged', e.message); try { fs.renameSync(this.file, `${this.file}.bad-${this.now()}`); } catch {} }
    const old = [0, 1, 2, 3, 4, 5, 6].map((i) => `${this.file}.day${i}`).filter((f) => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    for (const f of old) try { const d = shape(JSON.parse(fs.readFileSync(f, 'utf8'))); console.error('restored from', path.basename(f)); return d; } catch {} return fresh();
  }
  change(fn) { fn(this.d); this.steps.push(fn); this.T ||= setTimeout(() => { this.T = null; this.flush(); }, this.wait); }
  flush() { return (this.busy = (this.busy || Promise.resolve()).then(() => this.write())); }
  async write() {
    if (!this.steps.length) return; let disk = null; try { disk = shape(JSON.parse(await fs.promises.readFile(this.file, 'utf8'))); } catch {}
    const steps = this.steps; this.steps = []; if (disk) { for (const s of steps) s(disk); this.d = disk; } this.prune(); this.onload(this.d);
    const text = JSON.stringify(this.d), tmp = `${this.file}.${process.pid}.tmp`, day = Math.floor(this.now() / DAY);
    try { await fs.promises.writeFile(tmp, text); await fs.promises.rename(tmp, this.file); if (this.day !== day) { await fs.promises.writeFile(`${this.file}.day${day % 7}`, text); this.day = day; } }
    catch (e) { console.error('could not save', e.message); this.steps = [...steps, ...this.steps]; this.T ||= setTimeout(() => { this.T = null; this.flush(); }, 5000); }
  }
  prune() { const long = this.now() - 200 * DAY; for (const [k, p] of Object.entries(this.d.people || {})) if (!p.f.length && !p.q.length && p.at < long) delete this.d.people[k];
    const old = this.now() - 7 * DAY, { reports, blocks } = this.d; for (const k in reports) if (!(reports[k] = reports[k].filter((r) => r.at > old)).length) delete reports[k]; const k = Object.keys(blocks); for (let i = 0; i < k.length - 20000; i++) delete blocks[k[i]]; }
  async close() { clearTimeout(this.T); this.T = null; await this.flush(); clearTimeout(this.T); }
}
