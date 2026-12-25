/** Sun, moon and rain as small drawings, in the order of WEATHER in shared/ring.js. */
const S = 'stroke="#241c2b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"', eyes = (x, y) => `<circle cx="${x - 5}" cy="${y}" r="1.900" fill="#241c2b"/><circle cx="${x + 5}" cy="${y}" r="1.900" fill="#241c2b"/><path d="M${x - 3} ${y + 5}q3 3 6 0" fill="none" ${S} stroke-width="2"/>`;
const L = [
  `<path d="M24 2l4.500 8 8.500-4 .500 9.500 9.500.500-4 8 4 8-9.500.500-.500 9.500-8.500-4L24 46l-4.500-8-8.500 4-.500-9.500L1 32l4-8-4-8 9.500-.500L11 6l8.500 4z" fill="#ff8a1f" ${S}/><circle cx="24" cy="24" r="12" fill="#ffc91f" ${S}/>${eyes(24, 22)}`,
  `<path d="M31 4C17 4 7 13 7 25s10 20 21 19c6-.500 11-4 13-8-11 3-20-3-20-13C21 14 25 7 31 4z" fill="#cfdcff" ${S}/><path d="M12.500 27q2 2 4 0" fill="none" ${S} stroke-width="2.200"/><path d="M37 12l1.800 4 4.200 1.500-4.200 1.500L37 23l-1.800-4-4.200-1.500 4.200-1.500z" fill="#ffe27a" ${S} stroke-width="2"/>`,
  `<path d="M24 3c4 8 15 17 15 27 0 8.500-6.500 15-15 15S9 38.500 9 30C9 20 20 11 24 3z" fill="#4fc3e8" ${S}/><path d="M14.500 29c0-3 1-5.500 3-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${eyes(24.5, 30)}`,
];
export const skyPic = (w) => `<svg class="skyp" viewBox="0 0 48 48" aria-hidden="true">${L[w] || ''}</svg>`, SKY = ['sun', 'moon', 'rain'];
