/** "Delete my home" in the settings, and what is said when a home cannot be kept. */
/** Only if this browser has a home on the server. Also at Christmas: a home can always be deleted. */
export const row = (net) => (net.keeps ? '<button class="link" id="dh">Delete my home</button>' : '');
export function wire(d, { net, dialog, closeDialog, settings, toast, online }) {
  const b = d.querySelector('#dh'); if (!b) return; b.onclick = () => {
    const q = dialog('<h2>Delete your home?</h2><p>Your island, your seeds and all your funny things will be gone for good. Nobody can bring them back.</p><p>You keep your name and your friends.</p><div class="acts"><button class="btn go" id="no" data-back>Keep it</button><button class="btn" id="yes">Delete it</button></div>');
    q.querySelector('#no').onclick = settings; q.querySelector('#yes').onclick = async () => { closeDialog(); if (await online(true)) net.send({ t: 'nohome', sure: true }); else toast('Can’t reach the server right now, so nothing was deleted. Try again later.', 7000); };
  };
}
let told = false;
/** Once a visit is enough, whoever notices it first. */
export function unkept(toast) { if (told) return; told = true; toast('We can’t save your island right now. You can still play with it!', 5000, 'low'); }
/** The server says that it is gone (later: closed, but the disk has not answered yet, and it goes on trying; ok; said once you are back in the square), or that it could not be done now; or that there is no room to keep a new home (once a visit is enough). */
export function msg(m, { toast }) {
  if (m.t === 'nohome' && m.later) { toast('Your home is closed. Deleting it takes a little longer; look again later.', 7000); return true; }
  if (m.t === 'nohome') { setTimeout(toast, m.ok ? 1600 : 0, m.ok ? 'Your home is deleted.' : 'That didn’t work, so nothing was deleted. Try again in a moment.', 7000); return true; }
  if (m.t !== 'kept') return false; if (!m.ok) unkept(toast); return true;
}
