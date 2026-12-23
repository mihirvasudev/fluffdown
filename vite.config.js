import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
// Serve MediaPipe's wasm ourselves so tracking code never comes from a third party.
const src = path.resolve('node_modules/@mediapipe/tasks-vision/wasm');
const files = fs.readdirSync(src).filter((f) => f.startsWith('vision_wasm'));
export default defineConfig({
  worker: { format: 'es' },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  optimizeDeps: { include: ['@mediapipe/tasks-vision', 'three'] },
  plugins: [{
    // The big files are squeezed once here, so phones download about a quarter of the size.
    name: 'squeeze', apply: 'build', closeBundle: { sequential: true, order: 'post', async handler() { const dir = path.resolve('dist'); if (!fs.existsSync(dir)) return; const br = promisify(zlib.brotliCompress); await Promise.all(fs.readdirSync(dir, { recursive: true }).filter((f) => /\.(js|css|svg|wasm|json|html)$/.test(f)).map(async (f) => { const p = path.join(dir, f), b = fs.readFileSync(p); if (b.length < 1400) return; const z = await br(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }); if (z.length < b.length * 0.9) fs.writeFileSync(`${p}.br`, z); })); } },
  }, {
    name: 'mediapipe-wasm',
    configureServer(s) {
      s.middlewares.use('/mp', (req, res, next) => {
        const f = files.find((x) => `/${x}` === req.url.split('?')[0]); if (!f) return next();
        res.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'application/wasm'); fs.createReadStream(path.join(src, f)).pipe(res);
      });
    },
    generateBundle() { for (const f of files) this.emitFile({ type: 'asset', fileName: `mp/${f}`, source: fs.readFileSync(path.join(src, f)) }); },
  }],
});
