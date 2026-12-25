// The loud part: everything that tells you, from two metres away, what just happened to you.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const lay = (cls, html, ms, host = document.querySelector('#pops')) => { host.querySelectorAll(`.${cls.split(' ')[0]}`).forEach((e) => e.remove()); const d = document.createElement('div'); d.className = cls; d.innerHTML = html; host.append(d); setTimeout(() => d.remove(), ms); return d; };
/** Coloured glow round the whole screen: gold for brilliant, red for a mess-up. Seen even in the corner of your eye. */
export const edge = (kind) => lay(`edge ${kind}`, '', 620);
const SAY = [['Miss!', 'Splat!', 'Whoops!'], ['OK!'], ['Great!', 'Nice!'], ['Perfect!']], KIND = ['bad', 'meh', 'good', 'gold'];
/** Your own result, stamped right above the move cards. */
export function verdict(q, sub = '', word) { edge(KIND[q]); return lay(`verdict ${KIND[q]}`, `<b>${word || pick(SAY[q])}</b><span>${sub}</span>`, 900); }
/** Tennis: the whole screen stops for a point. */
export function pointSplash(won, a, b, why) { edge(won ? 'gold' : 'bad'); return lay(`splash ${won ? 'gold' : 'bad'}`, `<i></i><b>${won ? 'Point!' : 'Their point'}</b><p><span class="${won ? 'up' : ''}">${a}</span><em>–</em><span class="${won ? '' : 'up'}">${b}</span></p><small>${why}</small>`, 1900); }
/** Tennis against a rival: he falls over so much better than any word could say it. Only the score and one line about it, low in the picture where nobody stands. */
export function pointNote(won, a, b, line) { if (won) edge('gold'); return lay('splash low', `<p><span class="${won ? 'up' : ''}">${a}</span><em>–</em><span class="${won ? '' : 'up'}">${b}</span></p><small>${line}</small>`, 1900); }
/** End of the match: spinning rays, the winner full size, the result in letters you can read from the next room. */
export function finale(res, art, line, say) { const words = say || { win: 'You win!', lose: 'You lose!', tie: 'It’s a tie!' }[res]; const d = lay(`finale ${res}`, `<i></i><b>${words.split(' ').map((w) => `<u>${[...w].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</u>`).join(' ')}</b><small>${line}</small>`, 3300); if (art) d.insertBefore(art, d.children[1]); return d; }
