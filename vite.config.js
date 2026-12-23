import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
// Serve MediaPipe's wasm ourselves so tracking code never comes from a third party.
const src = path.resolve('node_modules/@mediapipe/tasks-vision/wasm');
const files = fs.readdirSync(src).filter((f) => f.startsWith('vision_wasm'));
export default defineConfig({
  worker: { format: 'es' },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  optimizeDeps: { include: ['@mediapipe/tasks-vision', 'three'] },
  plugins: [{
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
