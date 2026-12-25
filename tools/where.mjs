// Which place in our source is that? For the errors on the numbers page (npm run stats), because built files have few and very long lines.
// npm run where main-BqadbED6.js 53:12345      the letters in the name are the version: it is looked for in the git history, newest first
// npm run where a00a182 main.js 53:12345       a version you name yourself, the way git knows it. A dot means the code as it stands in this folder
// npm run where a00a182 main.js 53             without a column, as pages said it before 25 December 2026: everything that lies in that line
// Each version is built once more in a temporary folder, this time with a map, and thrown away again. Nothing is downloaded and nothing in here changes. The same code gives the same file, letter for letter, as long as node_modules is the same.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SourceMap } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), HERE = ['src', 'shared', 'package.json', 'vite.config.js', 'server'], PAGES = ':(glob)*.html', MOST = 60; // all a build needs: vite.config.js reads server/files.js. Pictures and sounds have no lines
const CHANGES = [...HERE.slice(0, 4), PAGES, 'server/files.js', 'server/wire.js']; // the rest of the server does not change what a page is built from
const git = (...a) => execFileSync('git', a, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1e9 }), commit = (v) => { try { return String(git('rev-parse', '--verify', '--quiet', '--end-of-options', `${v}^{commit}`)).trim(); } catch { return ''; } };
const CONFIG = `import base from './vite.config.js';
export default { ...base, publicDir: false, logLevel: 'error', plugins: base.plugins.filter((p) => !['squeeze', 'sound-packs', 'mediapipe-wasm'].includes(p.name)), build: { ...base.build, outDir: 'dist', sourcemap: 'hidden' } };`;

/** Reads what was typed or pasted: "main-BqadbED6.js 53:12345", "TypeError in main.js 53", "a00a182 main.js, line 53". ok(word): is that a version? */
export function read(text, ok = commit) {
  const m = /([\w.-]+)\.js\W+(?:line\s+)?(\d+)(?::(\d+))?/.exec(text); if (!m) return null; const n = /^(.+)-([\w-]{8})$/.exec(m[1]), v = text.slice(0, m.index).split(/\s+/).filter(Boolean).find((w) => w === '.' || ok(w));
  return { v: v || '', file: `${m[1]}.js`, named: !!n, line: +m[2], col: +m[3] || 0 };
}
/** Builds one version (or '.', this folder) and gives its files to f: a Map from name to { text, map }. */
export function built(v, f) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-where-')); try {
    if (v === '.') for (const x of [...HERE, ...fs.readdirSync(root).filter((n) => n.endsWith('.html'))]) fs.cpSync(path.join(root, x), path.join(dir, x), { recursive: true }); else execFileSync('tar', ['-x', '-C', dir], { input: git('archive', v, '--', ...HERE, PAGES) });
    fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(dir, 'node_modules'), 'junction'); fs.writeFileSync(path.join(dir, 'where.config.mjs'), CONFIG);
    execFileSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '-c', 'where.config.mjs', '--configLoader', 'native'], { cwd: dir, stdio: ['ignore', 'ignore', 'pipe'] });
    const a = path.join(dir, 'dist/assets'), get = (n) => fs.readFileSync(path.join(a, n), 'utf8'), l = new Map(); for (const n of fs.readdirSync(a)) if (n.endsWith('.js') && fs.existsSync(path.join(a, `${n}.map`))) l.set(n, { get text() { return get(n); }, get map() { return new SourceMap(JSON.parse(get(`${n}.map`))); }, src: (s, line) => { try { return fs.readFileSync(path.join(dir, s), 'utf8').split('\n')[line - 1] || ''; } catch { return ''; } } }); return f(l);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const clean = (s) => s.replace(/^(\.\.\/)+/, ''), plain = (n) => n.replace(/-[\w-]{8}\.js$/, '.js');
/** The place in the source, as { file, line, col, text }, or null. Lines and columns count from 1, as browsers do. */
export function place(b, line, col) { const e = b.map.findEntry(line - 1, col - 1); return e?.originalSource && e.generatedLine === line - 1 && col <= (b.text.split('\n')[line - 1]?.length || 0) ? { file: clean(e.originalSource), line: e.originalLine + 1, col: e.originalColumn + 1, text: b.src(clean(e.originalSource), e.originalLine + 1) } : null; }
/** Everything that lies in one built line: [file, first line, last line], in the order it comes. */
export function lies(b, line) {
  const map = b.map, n = b.text.split('\n')[line - 1]?.length || 0, l = []; for (let c = 0; c < n; c++) { const e = map.findEntry(line - 1, c); if (!e.originalSource || e.originalLine === undefined) continue; const f = clean(e.originalSource), at = e.originalLine + 1; let x = l.at(-1); if (x?.[0] !== f) l.push(x = [f, at, at]); x[1] = Math.min(x[1], at); x[2] = Math.max(x[2], at); } return l;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const q = read(process.argv.slice(2).join(' ')), stop = (m) => { console.error(m); process.exit(1); }; if (!q) stop('Say it like this: npm run where main-BqadbED6.js 53:12345\nor, for a name without letters, with the version: npm run where a00a182 main.js 53:12345');
  if (!q.v && !q.named) stop(`There is no version in ${q.file}. Which one was live? Say it like this: npm run where a00a182 ${q.file} ${q.line}${q.col ? `:${q.col}` : ''}`);
  const when = (v) => (v === '.' ? 'this folder' : String(git('log', '-1', '--date=format:%e %B %H:%M', '--format=%h of %ad (%s)', v)).trim()), show = (l) => {
    const name = l.has(q.file) ? q.file : q.named ? '' : [...l.keys()].find((n) => plain(n) === q.file); if (!name) return false; const b = l.get(name); console.log(`${name}, version ${when(q.v)}`);
    if (!q.col) { const x = lies(b, q.line); console.log(x.length ? `Line ${q.line} holds:\n${x.map(([f, from, to]) => `  ${f}  ${from}${to > from ? ` to ${to}` : ''}`).join('\n')}` : `It has no line ${q.line}.`); return true; }
    const p = place(b, q.line, q.col); if (!p) { console.log(`Nothing of ours is at ${q.line}:${q.col}. Is it another version?`); return true; } const from = Math.max(0, p.col - 91); console.log(`${p.file}:${p.line}:${p.col}\n  ${from ? '…' : ''}${p.text.slice(from, p.col - 1)}  >>> ${p.text.slice(p.col - 1, p.col + 90)}${p.text.length > p.col + 90 ? '…' : ''}`); return true;
  };
  if (q.v) { if (!built(q.v, show)) stop(`${q.v} has no ${q.file}. Without a version I look for it.`); }
  else { let n = 0; const all = [...new Set(['.', ...['HEAD', '--all'].flatMap((w) => String(git('log', w, '--format=%H', `-${MOST}`, '--', ...CHANGES)).split('\n').filter(Boolean))])].slice(0, MOST); for (const v of all) { process.stderr.write(`\rLooking for ${q.file}: version ${++n} of ${all.length} `); q.v = v; let ok = false; try { ok = built(v, (l) => { if (l.has(q.file)) process.stderr.write('\n'); return show(l); }); } catch { /* that one cannot be built any more */ } if (ok) process.exit(0); } stop(`\nNone of the last ${all.length} versions has a ${q.file}.`); }
}
