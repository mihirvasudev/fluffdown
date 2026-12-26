// Where the parts of a zombie night join the page (src/arena.js). Each part is a file of its own with `export const hooks = { name(g, ...) {} }`; g is the game on the screen. See shared/arenahooks.js.
import { askers } from '../shared/arenahooks.js';
import * as laws from './arenalaws.js';
import * as law1 from './arenalaw1.js';
import * as law2 from './arenalaw2.js';
import * as view from './arenaview.js';
import * as hit from './arenahit.js';
import * as run from './arenarun.js';
let ask = null; const A = () => ask ||= askers([null, law1, law2], [laws, view, hit, run]);
export const first = (...x) => A().first(...x), all = (...x) => A().all(...x), gather = (...x) => A().gather(...x);
