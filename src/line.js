// Where is home? The page and its files may come from a machine near the visitor, while the town, the matches and the ranking live on one server. The build writes the names of that server into the page (LINE_HOST, see vite.config.js):
// <meta name="line" content="live.fluffdown.com fluffdown.azurewebsites.net">
// THE RULE: only a page of the same family goes there, which is fluffdown.com itself and everything under it (www, try). Anywhere else, on this computer, on a phone through a tunnel, in somebody's own copy, home is where the page came from. Without the meta it always is.
// public/line.js knocks before any of this has arrived, so it says the same rule in its own few words. If the two ever disagreed there would be two lines: test/line.test.js holds them against each other.
const here = () => globalThis.location || {}, names = () => globalThis.document?.querySelector?.('meta[name=line]')?.content || '';
/** Where to knock: the line, and a second name for the second knock. text: what the meta says. at: the page's own location. */
export function hosts(text, at) { const l = text.split(' '), family = l[0].replace(/^[^.]*|:\d+$/g, ''); return family && `.${at.hostname}`.endsWith(family) ? l.slice(0, 2) : [at.host]; }
const all = () => hosts(names(), here());
/** The game's line: one address or two. The second is another name of the same server, in case the first cannot be found from where somebody is. It is for that second knock and for nothing else.
    lost: how often in a row nobody has answered. Every other time the second knock goes to the page's own address instead: /play leads home from there, too. Without that, a home that went back to a version from before the line, and knows no other names, would turn every open page away for ever. */
export const lines = (lost = 0) => { const [a, b] = all(); return (lost % 2 ? [a, here().host] : b ? [a, b] : [a]).map((h) => `${here().protocol === 'https:' ? 'wss' : 'ws'}://${h}/play`); };
/** The address of anything else at home: atHome('/ranks'). */
export const atHome = (path) => { const [h] = all(); return h === here().host ? path : `${here().protocol}//${h}${path}`; };
/** Do page and home live in two places? Then a new version arrives in two steps (src/newer.js). */
export const apart = () => !!names();
