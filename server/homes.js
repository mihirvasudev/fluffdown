// The homes on the floating islands. A home belongs to whoever holds its secret, a long random number that only the player's own browser has. Here there is only a scrambled form of it, so this file opens nobody's door.
// 256 small files, by the first two letters of the scrambled secret: a change writes one of them, never all. Written to the side, pushed to the disk, then swapped in; the one before stays next to it (.old, from the first writing on), so a crash at any moment costs seconds of play and never a home.
// While a new version of the game starts and the old one is still finishing, both may write: changes are kept as steps, and if somebody else has written meanwhile they are done again on what is there (as in store.js). A secret nobody here knows is looked up on the disk once more (look), and a home is deleted by its scrambled secret, whether it is known here or not (erase).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { tidy } from '../shared/garden.js';
import { alone, unread } from './store.js';
const DAY = 864e5, fsp = fs.promises, today = (t) => Math.floor(t / DAY), KEY = /^[A-Za-z0-9_-]{43}$/, ID = /^[0-9a-f]{40}$/, WHO = /^[0-9a-f]{24}$/;
/** How many homes there may be; how many new ones a day from one internet connection (enough for a big school; the others can play too, only it is not kept that day); days after the owner's last visit until a home is deleted; days a damaged file is kept aside; steps to remember while the disk does not answer. */
export const MOST = 100000, NEW_A_DAY = 400, IDLE = 365, ASIDE = 7, STEPS = 500;
/** From this share of MOST on it gets tight: one connection may make only a quarter as many, a line a day goes into the log, and homes with at most one thing whose owner has not been back for BARE days make room (said in public/privacy.html). */
export const TIGHT = 0.8, BARE = 30;
/** How often a secret nobody knows may send us to the disk: so many times a second, all together. And how long we remember that a home was deleted, so that a server that is still finishing cannot bring it back. */
const LOOKS = 20, GONE = 120000;
/** So long the start may wait for the disk (ms). Whatever has not been read by then is read while people are already playing, so many files at a time. */
const QUICK = 1500, WIDE = 16;
/** 32 random bytes as text. Anything else is no secret at all. */
export const isKey = (k) => typeof k === 'string' && KEY.test(k);
export const lock = (key) => createHash('sha256').update(`fluffdown home\n${key}`).digest('hex').slice(0, 40);
const shape = (text) => { const d = JSON.parse(text); if (!d || typeof d !== 'object' || !d.homes || typeof d.homes !== 'object' || Array.isArray(d.homes)) throw new Error('not a file of homes'); return d.homes; };
/** What is in a file, as far as it can be a home. */
const known = (id, x, now) => (ID.test(id) && x && typeof x === 'object' && !Array.isArray(x) ? { id, r: Number.isSafeInteger(x.r) && x.r > 0 ? x.r : 1, who: WHO.test(x.who) ? x.who : '', day: Number.isInteger(x.day) && x.day > 0 ? Math.min(x.day, today(now) + 1) : today(now), h: tidy(x.h, now + DAY) } : null);
/** The state changes, the object stays: the square and the island hold on to it, and to its seeds. */
const fill = (h, from) => { const { seeds } = h; for (const k of Object.keys(seeds)) delete seeds[k]; Object.assign(seeds, from.seeds); Object.assign(h, from, { seeds }); };

export class Homes {
  /** dir: the folder. wait: ms from the first change to writing it down. heal(h): this home has been put right, so whoever looks at it should look again. */
  constructor({ dir, now = Date.now, wait = 4000, most = MOST, fresh = NEW_A_DAY, heal = () => {} }) {
    Object.assign(this, { dir, now, wait, most, fresh, heal, all: new Map(), rec: new WeakMap(), owners: new Map(), shards: new Map(), nets: new Map(), gone: new Map(), looks: [], refused: 0, born: now(), day: 0, T: null, busy: Promise.resolve(), shut: false, away: false, sick: false, dark: false, said: new Map() });
    // The game starts whatever the disk does. What cannot be read now is blind until it can.
    const t = performance.now(), rest = this.list(); for (let s; (s = rest.shift());) if (performance.now() - t < QUICK) this.load(s); else { rest.unshift(s); break; } for (const s of rest) s.blind = true; if (rest.length) this.wide(rest);
    this.sweep(); this.D = setInterval(() => this.sweep(), DAY / 4); this.D.unref();
  }
  /** Can homes be kept right now? For whoever looks after the server (/healthz). */
  get well() { return !(this.away || this.dark || this.sick); }
  /** The files there are. away: the folder cannot be made, so nothing new can be kept yet. dark: nobody can look into it, so nobody can say which homes there are. Both are tried again until they work. */
  list() { try { fs.mkdirSync(this.dir, { recursive: true }); this.away = false; } catch (e) { this.away = true; this.moan('the folder cannot be made', e.code); } if (this.away) { this.later(5000); return []; } return this.names(fs.readdirSync); }
  names(read) { let l = []; try { l = read(this.dir); this.dark = false; } catch (e) { this.dark = e.code !== 'ENOENT'; this.moan('could not look into the folder', e.code); this.later(5000); } return [...new Set(l.map((f) => /^([0-9a-f]{2})\.json(\.old)?$/.exec(f)?.[1]).filter(Boolean))].map((n) => this.shard(n)); }
  /** Read these files while the game goes on. */
  wide(l) { return Promise.all(Array.from({ length: WIDE }, async () => { for (let s; (s = l.shift());) await this.fetch(s); })); }
  /** The same trouble is said once a minute, not at every file. */
  moan(what, why) { const t = this.now(); if (Math.abs(t - (this.said.get(what) ?? -1e12)) < 60000) return; this.said.set(what, t); console.error(`homes: ${what}`, why ?? ''); }
  shard(id) { const n = id.slice(0, 2); let s = this.shards.get(n); if (!s) this.shards.set(n, s = { n, file: path.join(this.dir, `${n}.json`), dirty: new Set(), drops: new Set(), going: new Set(), blind: this.dark, tried: 0, waiting: [], reading: null }); return s; }
  /** The file, or if it is damaged or missing the one before. Blind: the disk did not answer, so nobody can say what is in there; that is asked again later, and until then nothing is written over it. */
  load(s) {
    s.tried = this.now(); let homes = null; for (const f of [s.file, `${s.file}.old`]) try { homes = shape(fs.readFileSync(f, 'utf8')); break; } catch (e) { if (this.bad(s, f, e)) return; } this.take(s, homes);
  }
  /** The same while people are playing: nobody ever waits for the disk, and a file is read once at a time. */
  fetch(s) {
    return (s.reading ||= (async () => { s.tried = this.now(); let homes = null; for (const f of [s.file, `${s.file}.old`]) try { homes = shape(await fsp.readFile(f, 'utf8')); break; } catch (e) { if (this.bad(s, f, e)) return; } for (const h of this.take(s, homes)) try { this.heal(h); } catch (e) { this.moan('heal', e.message); } })().finally(() => { s.reading = null; }));
  }
  /** True: the disk did not answer. */
  bad(s, f, e) { if (unread(e)) { s.blind = true; this.moan('a file did not answer', e.code); return true; } if (e.code !== 'ENOENT') { console.error('homes: damaged', path.basename(f)); if (f === s.file) this.aside(s); } return false; }
  /** What a file says goes in, as far as it is newer than what we know. Returns the homes that have changed. */
  take(s, homes) {
    const newer = []; s.blind = false; for (const [id, x] of Object.entries(homes || {})) if (id.startsWith(s.n) && !this.erasing(id)) { const p = this.all.get(id); if (p && (s.dirty.has(p) || p.ops.length || !(x?.r > p.r))) continue; const q = known(id, x, this.now()); if (!q) continue; if (p) { fill(p.h, q.h); p.r = q.r; p.day = Math.max(p.day, q.day); newer.push(p.h); } else this.add(q); } return newer;
  }
  /** Is this one being deleted, or was it just now? Then what a file still says about it does not count. */
  erasing(id) { const s = this.shard(id); return s.drops.has(id) || s.going.has(id) || this.gone.has(id); }
  /** A page has a secret. While a new server takes over, the old one may have written that home, or its last changes, after we had read the files. So it is read once more, and what is found is there a moment later (see reading). As get(); undefined: not known yet. A home we do know is only looked at again in our first three minutes. */
  look(id) { if (!ID.test(id) || this.erasing(id)) return null; const t = this.now(), q = this.all.get(id); if (q && Math.abs(t - this.born) > 180000) return q.h; this.looks = this.looks.filter((x) => Math.abs(t - x) < 1000); if (this.looks.length < LOOKS) { this.looks.push(t); this.fetch(this.shard(id)); } return q ? q.h : undefined; }
  /** Is the file with this home being read right now? Then a promise that it is done, else null. */
  reading(id) { return this.all.has(id) ? null : this.shards.get(id.slice(0, 2))?.reading || null; }
  /** A damaged file is kept for a week for somebody to look at. */
  aside(s) { try { fs.renameSync(s.file, `${s.file}.bad-${this.now()}`); } catch {} }
  add(q) { this.all.set(q.id, q); this.rec.set(q.h, q); q.ops = []; q.force = false; if (q.who) this.own(q); }
  own(q) { const o = this.owners.get(q.who); if (!o || o.dead || o === q || o.day <= q.day) this.owners.set(q.who, q); }
  /** The home behind a scrambled secret: null if there is none, undefined if the disk does not say. */
  get(id) { const q = this.all.get(id); if (q) return q.h; const s = this.dark ? this.shard(id) : this.shards.get(id.slice(0, 2)); if (!s?.blind) return null; if (this.now() - s.tried > 5000) this.fetch(s); return undefined; }
  /** The home of this person (their scrambled number), for a friend who wants to visit. */
  of(who) { const q = this.owners.get(who); return q && !q.dead ? q.h : null; }
  has(h) { return this.rec.has(h); }
  /** Counted in memory, by the scrambled address, and forgotten with the day. */
  room(net) { const d = today(this.now()); if (d !== this.day) { this.day = d; this.nets.clear(); } const n = this.nets.get(net) || 0; if (n >= (this.tight ? Math.ceil(this.fresh / 4) : this.fresh)) return false; this.nets.set(net, n + 1); return true; }
  get tight() { return this.all.size >= this.most * TIGHT; }
  /** From now on this garden is kept, under this scrambled secret. True, or a word: 'full', 'slow' (too many new ones from there today), 'later' (the disk does not answer). */
  make(id, h, who, net) {
    if (!ID.test(id) || this.rec.has(h) || this.all.has(id)) return 'later'; if (this.shut || this.away || this.sick || this.shard(id).blind || this.erasing(id)) return 'later'; if (this.all.size >= this.most) { this.refused++; this.warn(); return 'full'; } if (!this.room(net)) return 'slow';
    const q = { id, r: 0, who, day: today(this.now()), h }; this.add(q); this.owners.set(who, q); this.soon(q); return true;
  }
  /** The owner is here today. */
  seen(h, who) { const q = this.rec.get(h), d = today(this.now()); if (!q) return; if (q.who !== who || this.owners.get(who) !== q) { if (this.owners.get(q.who) === q) this.owners.delete(q.who); q.who = who; this.owners.set(who, q); this.soon(q); } if (q.day < d) { q.day = d; this.soon(q); } }
  /** Do something to a home and remember it. A garden that is not kept simply changes. A word (nothing happened) and a mere sprinkle are not worth writing down. */
  change(h, fn) { const r = fn(h); if (typeof r !== 'string' && !(Array.isArray(r) && r.length && r.every((x) => x.e === 'sprinkle'))) this.did(h, fn); return r; }
  /** The same, for something that has been done already. fn is what to do again if somebody else has written this home meanwhile. */
  did(h, fn) { const q = this.rec.get(h); if (!q) return; if (q.ops.length < STEPS) q.ops.push(fn); else { q.ops = []; q.force = true; } this.soon(q); }
  soon(q) { this.shard(q.id).dirty.add(q); this.later(); }
  later(ms = this.wait) { const at = performance.now() + ms; if (this.shut || (this.T && this.due <= at)) return; clearTimeout(this.T); this.due = at; this.T = setTimeout(() => { this.T = null; this.flush(); }, ms); }
  /** The owner wants it gone: at once for everybody here, and from the disk (the copy, too) before the promise is kept. If the disk does not answer it is tried until it does. */
  drop(h) { const q = this.rec.get(h); return q ? this.erase(q.id) : Promise.resolve(); }
  /** The same by the scrambled secret, also for a home we have never heard of: the disk decides whether there is one. It is done once more half a minute later, in case a server that was still finishing has written it again. */
  erase(id) { if (!ID.test(id)) return Promise.resolve(); const q = this.all.get(id), s = this.shard(id); if (q) this.forget(q); s.drops.add(id); const p = new Promise((ok) => s.waiting.push(ok)); this.later(0); p.then(() => { const t = this.now(); for (const [k, at] of this.gone) if (t - at > GONE) this.gone.delete(k); else break; this.gone.delete(id); this.gone.set(id, t); setTimeout(() => { if (this.shut || this.all.has(id)) return; s.drops.add(id); this.later(0); }, 30000).unref(); }); return p; }
  forget(q) { q.dead = true; q.ops = []; this.all.delete(q.id); this.rec.delete(q.h); if (this.owners.get(q.who) === q) this.owners.delete(q.who); this.shard(q.id).dirty.delete(q); }
  /** A few changes are written one file after the other. When many wait, or the server is about to stop, several files are written at once, because a disk on the network makes everybody wait. What changes meanwhile goes with the next round. */
  flush(wide = 1) {
    return (this.busy = this.busy.then(async () => {
      if (this.away || this.dark) await this.wide(await this.again()); if (this.away) return; let ill = false;
      const l = [...this.shards.values()].filter((s) => s.dirty.size || s.drops.size), run = async () => { for (let s; (s = l.shift());) try { await alone(s.file, () => this.write(s)); } catch (e) { ill = true; this.moan('could not save', e.code || e.message); this.later(5000); } }; const some = l.length; await Promise.all(Array.from({ length: Math.max(wide, Math.min(8, Math.ceil(l.length / 8))) }, run)); if (some) this.sick = ill; else if (this.sick) this.sick = !(await this.probe()); if (this.sick) this.later(5000);
    }));
  }
  /** The folder is asked for again, without anybody waiting. */
  async again() { try { await fsp.mkdir(this.dir, { recursive: true }); this.away = false; const l = await fsp.readdir(this.dir); return this.names(() => l).filter((s) => !s.reading); } catch (e) { this.moan('the folder does not answer', e.code); this.later(5000); return []; } }
  async probe() { const f = path.join(this.dir, `probe.${process.pid}.tmp`); try { await put(f, 'x'); await fsp.rm(f, { force: true }); return true; } catch { return false; } }
  async write(s) {
    let disk = null, good = false; for (const f of [s.file, `${s.file}.old`]) { try { disk = shape(await fsp.readFile(f, 'utf8')); good = f === s.file; break; } catch (e) { if (unread(e)) throw e; if (e.code !== 'ENOENT' && f === s.file) { console.error('homes: damaged', path.basename(f)); this.aside(s); } } }
    s.blind = false;
    // from here to the text nothing waits, so nothing can change in between
    const mine = [...s.dirty], drops = [...s.drops], waiting = s.waiting.splice(0), back = () => { s.going.clear(); for (const id of drops) s.drops.add(id); s.waiting.unshift(...waiting); }, healed = [], out = {}, now = this.now(), undo = []; s.dirty.clear(); s.drops.clear(); for (const id of drops) s.going.add(id);
    for (const [id, x] of Object.entries(disk || {})) {
      if (drops.includes(id) || this.gone.has(id) || !id.startsWith(s.n)) continue; const q = this.all.get(id); if (q && !(x?.r > q.r)) continue; const d = known(id, x, now); if (!d) continue; if (!q) { this.add(d); continue; } // made by the other server
      if (!q.force) { for (const op of q.ops) try { op(d.h); } catch {} fill(q.h, d.h); healed.push(q.h); } q.r = Math.max(q.r, d.r); if (d.day > q.day) q.day = d.day;
    }
    for (const q of mine) { if (q.dead) continue; if (good && q.r > 0 && !Object.hasOwn(disk, q.id)) { this.forget(q); this.gone.set(q.id, now); healed.push(q.h); continue; } undo.push([q, q.ops, q.force, q.r]); q.ops = []; q.force = false; q.r++; } // it was there and is not any more: its owner has deleted it on the other server. Until everybody has heard so (heal) nobody may make it anew
    for (const q of this.all.values()) if (q.id.startsWith(s.n)) { if (good && !mine.includes(q) && q.r > 0 && !Object.hasOwn(disk, q.id)) { this.forget(q); this.gone.set(q.id, now); healed.push(q.h); continue; } out[q.id] = { r: q.r, who: q.who, day: q.day, h: q.h }; }
    const text = JSON.stringify({ v: 1, homes: out }), tmp = `${s.file}.${process.pid}.tmp`, less = Object.keys(disk || {}).some((id) => !Object.hasOwn(out, id));
    if (mine.length || less || (disk && !good)) try { await put(tmp, text); if (good) await fsp.rename(s.file, `${s.file}.old`); await fsp.rename(tmp, s.file); } catch (e) { for (const [q, ops, force, r] of undo) if (!q.dead) { q.ops = [...ops, ...q.ops]; q.force ||= force; q.r = r; s.dirty.add(q); } back(); throw e; }
    for (const h of healed) try { this.heal(h); } catch (e) { console.error('homes: heal', e.message); }
    // the changes are safe from here on, whatever happens to the copy. A home that is gone is gone from every copy, also from a damaged file and from half a file that a crash has left
    try { if (less || drops.length) await this.clean(s, drops, text, tmp, less); else if (!good && mine.length) await put(`${s.file}.old`, text).catch(() => {}); } catch (e) { back(); throw e; }
    s.going.clear(); for (const ok of waiting) ok();
  }
  /** Everything that lies beside a file and still knows somebody who is gone. */
  async clean(s, drops, text, tmp, less) {
    const has = async (f) => { try { const x = await fsp.readFile(f, 'utf8'); return drops.some((id) => x.includes(id)); } catch (e) { if (unread(e)) throw e; return false; } }; if (less || await has(`${s.file}.old`)) { await put(tmp, text); await fsp.rename(tmp, `${s.file}.old`); }
    for (const f of await fsp.readdir(this.dir)) { const p = path.join(this.dir, f); if (f.startsWith(`${s.n}.json.`) && /\.(bad-\d+|\d+\.tmp)$/.test(f) && await has(p)) await fsp.rm(p, { force: true }); }
  }
  /** For the owner of the game: once a day, from TIGHT on. */
  warn() { const d = today(this.now()); if (!this.tight || this.warned === d) return; this.warned = d; console.error(`homes: ${this.all.size} of ${this.most} islands${this.refused ? `, ${this.refused} new ones could not be kept` : ''}. Raise MAX_HOMES or look who makes so many.`); this.refused = 0; }
  /** Homes nobody has come back to for a year, only so many at a time, because a wrong clock must not cost everybody theirs; if it gets tight, the nearly empty ones much earlier; and what a crash has left lying about. */
  sweep() {
    const now = this.now(), old = today(now) - IDLE, late = [...this.all.values()].filter((q) => q.day < old), some = Math.max(50, Math.ceil(this.all.size / 20)); if (late.length > some) this.moan('so many islands are a year old at once; is the clock right? Only a few go now', `${late.length} of ${this.all.size}`); for (const q of late.slice(0, some)) this.let(q);
    if (this.tight) { this.warn(); for (const q of [...this.all.values()].filter((q) => q.day < today(now) - BARE && Object.keys(q.h.got).length <= 1).sort((a, b) => a.day - b.day)) { if (!this.tight) break; this.let(q); } } for (const [id, t] of this.gone) if (now - t > GONE) this.gone.delete(id);
    let l = []; try { l = fs.readdirSync(this.dir); } catch {} for (const f of l) try { const p = path.join(this.dir, f), bad = /\.bad-(\d+)$/.exec(f); if (bad ? now - +bad[1] > ASIDE * DAY : /\.\d+\.tmp$/.test(f) && Date.now() - fs.statSync(p).mtimeMs > 600000) fs.unlinkSync(p); } catch {}
  }
  let(q) { this.forget(q); this.shard(q.id).drops.add(q.id); this.later(); }
  /** The last word before the server stops. A disk that fails just now is asked again for a while. */
  async close() { clearInterval(this.D); clearTimeout(this.T); this.T = null; const t = performance.now(); for (await this.flush(16); this.sick && performance.now() - t < 14000; await this.flush(16)) await new Promise((r) => setTimeout(r, 700)); this.shut = true; clearTimeout(this.T); this.T = null; }
}
/** Really on the disk, not only on its way there. */
async function put(f, text) { const h = await fsp.open(f, 'w', 0o600); try { await h.writeFile(text); await h.sync(); } finally { await h.close(); } }
