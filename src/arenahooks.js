// Where the parts of a zombie night join the page (src/arena.js). Each part is a file of its own with `export const hooks = { name(g, ...) {} }`; g is the game on the screen. See shared/arenahooks.js.
import { askers } from '../shared/arenahooks.js';
import * as laws from './arenalaws.js';
import * as law1 from './arenalaw1.js';
import * as law2 from './arenalaw2.js';
import * as mini from './arenamini.js';
import * as view from './arenaview.js';
import * as hit from './arenahit.js';
import * as toys from './arenatoys.js';
import * as boss from './arenaboss.js';
import * as run from './arenarun.js';
import * as foes from './arenafoes.js';
import * as feel from './arenafeel.js';
import * as on from './arenaon.js';
import * as pick from './arenapick.js';
import * as beat from './arenabeat.js';
let ask = null; const A = () => ask ||= askers([null, law1, law2], [feel, boss, mini, laws, foes, view, hit, toys, run, on, pick, beat]);
export const first = (...x) => A().first(...x), all = (...x) => A().all(...x), gather = (...x) => A().gather(...x);
