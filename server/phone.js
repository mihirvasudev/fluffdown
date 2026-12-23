// npm run phone: opens this computer's copy on your phone, through a temporary https link (phones need https for the camera).
import { spawn } from 'node:child_process';
import QR from 'qrcode';
const PORT = process.env.PORT || '5191', kids = [];
const stop = (code = 0) => { kids.forEach((k) => k.kill()); process.exit(code); };
process.on('SIGINT', () => stop()); process.on('SIGTERM', () => stop());
kids.push(spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT }, stdio: 'inherit' }));
const t = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`]); kids.push(t);
t.on('error', () => { console.error('This needs cloudflared: brew install cloudflared'); stop(1); });
let shown = false, log = '';
t.stderr.on('data', async (d) => { log = (log + d).slice(-8000); const u = log.match(/https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/)?.[0]; if (!u || shown) return; shown = true; console.log(`\n${await QR.toString(u, { type: 'terminal', small: true })}\nScan that with your phone, or open ${u}\nAnyone with the link can play while this is running. Press Ctrl+C to close it.\n`); });
t.on('exit', (c) => { console.error('The link closed.'); if (!shown) console.error(log); stop(c || 0); });
