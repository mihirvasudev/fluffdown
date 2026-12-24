// Makes all the sounds beside the page, so that not one picture is late because of them.
import { DESK, bake } from './desk.js';
for (const k in DESK) { const x = bake(k); postMessage([k, x], [x.buffer]); }
postMessage(null);
