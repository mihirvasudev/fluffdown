// The Zombies menu: every way to meet them, each of them a picture. The new worlds are pages of their own and stand in front; the two matches at the haunted fair stand behind them.
// This piece comes over when the town stands (stock in src/main.js), or with the tap. So a world more in here costs nobody a moment before the town is there.
import './monsters.css';
/** The new worlds, the newest first, and that one says so: [card, page, words]. The second one may be missing: vite.config.js looks whether its page is in this copy of the game. */
const WORLDS = [...(__HIDE__ ? [['dark', '/nobody-home.html', 'Nobody home!']] : []), ['paper', '/your-turn.html', 'Your turn!']];
/** What src/main.js lends: a window, the way out of it, the way into a match, and the moving pictures of the matches (act). They are lent and not imported: a second piece that imports what the town needs would cut the town into more files to wait for. */
export function monsters({ dialog, closeDialog, go, act }) {
  const d = dialog(`<h2>Zombies!</h2><div class="mzs${WORLDS.length > 1 ? '' : ' one'}">${WORLDS.map(([k, page, name], i) => `<button class="mzw ${k}" data-page="${page}"><b>${name}</b>${i ? '' : '<i>New</i>'}</button>`).join('')}<button class="huge zombies" data-g="zombies">${act('zombies')}<b>Team up vs zombies</b></button><button class="huge blast" data-g="blast">${act('blast')}<b>Blast each other</b></button></div><button class="btn small" data-back>Back</button>`); d.classList.add('mz');
  d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (!b.dataset.page) { closeDialog(); if (b.dataset.g) go(b.dataset.g); return; }
    b.classList.add('on'); addEventListener('pageshow', () => b.classList.remove('on'), { once: true }); location.assign(b.dataset.page); }; // the page takes a moment to come: until then one sees which card was pressed. Whoever comes back with the browser's button finds the menu as it was
}
