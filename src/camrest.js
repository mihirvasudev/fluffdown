/**
 * THE PROMISE of public/privacy.html: about 20 seconds after you are back in town, the camera is off. This is the one place that keeps it.
 * It does not listen for events, because one of them is always forgotten. It looks once a second at where you are, and counts. Nothing the camera sees or says (tracker.health) can start the count again:
 * only a match, a lesson, an open search or somebody asking for a game (fresh) does. So every way into town counts, whether we knew of it or not.
 */
export const REST = 20000;
/** Is there anything to use the camera for? Town, dressing room and a friends' room before you are ready: no. A search counts only while its window is really there. */
export function resting(app) {
  if (app.seeking && app.search?.isConnected) return false;
  if (app.isle) return !app.isle.body; // on an island only while "Use my body" is on
  if (app.mode === 'room') return !(app.room?.m?.go || app.room?.mine?.s === 2);
  return !!app.town || app.mode === 'town' || app.mode === 'home'; // where the town stands we are in it, whatever a lesson that was interrupted left in mode
}
/** Could the camera do without you looking? Everywhere but in a match that is running or about to. One that is over (its results stay up as long as you like) and a lesson both wait for you, whatever they left in mode. */
export const idle = (app) => !!app.guide || !(app.wait || (app.game && !app.game.over));
export class CamRest {
  constructor(app, { now = () => performance.now(), hidden = () => document.hidden } = {}) { Object.assign(this, { app, now, hidden, since: null, was: false }); }
  /** The player has just asked for a game: a full 20 seconds to get into it. */
  fresh() { this.since = null; this.was = false; }
  /** The page is looked at again: did the camera go off only because it was not? */
  back() { const w = this.was; this.was = false; return w; }
  /** Once a second, whenever you arrive in town and when the page goes out of sight. A page nobody looks at does not get the 20 seconds, and a match that ends there takes the camera with it. */
  tick() {
    const { app } = this, T = app.tracker; if (T.wanted && this.hidden() && idle(app)) { this.since = null; this.was = true; return T.stop(); } if (!T.wanted || !resting(app)) { this.since = null; return; }
    const t = this.now(); this.since ??= t; if (t - this.since >= REST) { this.since = null; T.stop(); }
  }
}
