// Painted symbols use one SVG definition each. All lettering in the logo is
// drawn as outlines so its cut corners and spacing survive the smallest HUD.
const word = `
<path d="M75 41 61 46 58 38 38 38 31 45 30 80 38 86 55 84 56 70 42 71 42 56 75 54 74 94 58 104 24 108 7 95 6 36 23 19 63 18 76 29Z"/>
<path fill-rule="evenodd" d="M79 101 94 19 101 15 134 14 154 96 129 97 126 80 103 81 101 100ZM106 65 123 64 114 33 111 33Z"/>
<path d="M156 94 156 14 182 12 199 43 214 12 240 12 242 92 218 92 218 52 202 79 195 79 179 52 179 93Z"/>
<path fill-rule="evenodd" d="M248 12H295L311 20 314 40 304 50 315 59 314 80 301 94 248 92ZM271 30V44H285L291 40V34L286 30ZM271 60V75H287L292 71V65L287 60Z"/>
<path d="M322 34 346 35 346 96 321 95Z"/>
<path d="M352 16 420 19 421 42 398 41 397 100 372 98 373 40 352 39Z"/>
`;
const highlights = `<path fill="#fffdb7" d="m9 37 15-15 37-1-3 4H26ZM82 94l15-72 5-4 28-1-3 4-25 1ZM160 18l19-2 2 4-18 2-1 35zm57-2h19l-4 4h-15l-12 18zm36-1h40l10 6-14-2h-32l-4 19zm72 22 18 1-3 4h-12l-3 21zm31-16 60 2-4 4-52-2-4 9Z"/>
<path fill="#dc7021" d="m20 80 6-5-3 11 4 2-4 1zm117-20 8-2 1 4zm29 28 5-13 1 11 3 2zm96-40 5-2-3 5zm76 35 4-9 1 15-4 1zm50-22 8 3-6 2 1 5Z"/>`;
export const wordmark = `<svg class="wordmark" viewBox="-4 -11 593 139" role="img" aria-label="Gambit TD">
<defs>
 <linearGradient id="logo-color" x1="0" y1="0" x2="0.08" y2="1"><stop stop-color="#fff99c"/><stop offset=".38" stop-color="#ffe458"/><stop offset=".54" stop-color="#ffd344"/><stop offset=".56" stop-color="#ffc536"/><stop offset="1" stop-color="#ff9926"/></linearGradient>
 <linearGradient id="td-blue" x1="0" x2=".12" y1="0" y2="1"><stop stop-color="#bffbff"/><stop offset=".48" stop-color="#54dfff"/><stop offset=".52" stop-color="#3dc7ff"/><stop offset="1" stop-color="#1f8cff"/></linearGradient>
 <g id="td" fill-rule="evenodd" stroke-linejoin="round"><path d="M440 20 505 23 504 45 483 44 482 106 456 103 458 43 438 42Z M512 23 558 25 577 42 578 96 562 111 510 107Z M536 46 535 87 548 88 554 83 553 54 548 47Z"/></g>
 <g id="letters" stroke-linejoin="round">${word}</g>
</defs>
<g transform="skewX(-2)">
<use href="#letters" transform="translate(1 7)" fill="#211332" stroke="#211332" stroke-width="15"/>
<use href="#letters" fill="#211332" stroke="#211332" stroke-width="14"/>
<use href="#letters" transform="translate(0 6)" fill="#9d4619" stroke="#953e18" stroke-width="2"/>
<use href="#letters" fill="url(#logo-color)" stroke="#ffcd3c" stroke-width="1.5"/>${highlights}
<use href="#td" transform="translate(0 6)" fill="#211332" stroke="#211332" stroke-width="16"/>
 <use href="#td" fill="#211332" stroke="#211332" stroke-width="14"/>
 <use href="#td" transform="translate(0 6)" fill="#1952a0" stroke="#1952a0" stroke-width="2"/>
 <use href="#td" fill="url(#td-blue)" stroke="#82ddff" stroke-width="1.5"/>
 <path fill="#edfffe" d="M443 24 501 26 494 30 447 28 442 36Z M515 27 556 29 564 37 553 33 520 32 515 59Z"/>
 <path fill="#1e6ccc" d="m469 79 9 2-6 3-2 7z m81 20 7-6-4 9Z"/>
 <g transform="translate(333 13) rotate(4)">
 <path d="m-14 15-7-18 13 5 8-14 9 14 13-6-7 20z" stroke-linejoin="round" fill="#ffb528" stroke="#24132e" stroke-width="8"/>
 <path d="m-14 15-7-18 13 5 8-14 9 14 13-6-7 20z" fill="#ffb324"/>
 <path d="m-19-2 12 6 7-14 7 14 12-6-6 11h-27Z" fill="#fff685"/>
 <path d="m0-4 6 8-6 7-6-7z" fill="#ff4750"/>
 <path d="m0-4 6 8-6 7Z" fill="#bd1934"/>
</g></g></svg>`;

// The coin stamp and the roof pennant carry the same three-point crown.
const coinGraphic = `
  <path d="M4 23A20 20 0 0 0 44 24V20H4Z" fill="#bf6615" stroke="#52201b" stroke-width="3"/>
  <path stroke="#f49c13" stroke-width="2" d="M11 33v5m6-4v7m7-5v7m7-8v6m6-9v5"/>
  <ellipse cx="24" cy="21" rx="20" ry="17.4" fill="#ffdc35" stroke="#632523" stroke-width="2.6"/>
  <path fill="#fffda9" d="M6 22C5 4 30-1 39 14 28 4 12 10 6 22"/>
  <ellipse cx="24" cy="21.4" rx="14.8" ry="12.4" fill="#ffb10c" stroke="#da7611" stroke-width="2"/>
  <path d="m15 19 6 2 3-7 4 7 6-3-3 10H17Z" fill="#bb5e09" stroke="#bb5e09" stroke-linejoin="round" stroke-width="2"/>
  <path d="m15 17 6 2 3-6 4 6 6-3-3 10H17Z" fill="#fff569"/>`;
const heartGraphic = `
  <path d="M24 43C15 36 2 27 2 17 2 4 17 1 24 10 31 1 46 4 46 17 46 28 33 37 24 43Z" fill="#b21d3c" stroke="#361527" stroke-width="3" stroke-linejoin="round"/>
  <path d="M24 38C15 32 5 25 5 16 5 7 16 3 24 13 31 4 43 6 43 16 43 23 32 32 24 38Z" fill="#fa3855"/>
  <path d="M24 35C9 25 2 17 9 11c2-3 9-4 14 3 5 7 6 12 1 21Z" fill="#ff5355"/>
  <path d="M8 16c1-5 6-7 10-4-4 2-5 3-6 7-2 3-5 1-4-3Zm20-2q8-10 12 0-5-4-12 0Z" fill="#ffb6a1"/>
  <path d="M28 34 40 22 36 29Z" fill="#ea1b47"/>`;
const flagGraphic = `
  <path d="M8 43V7M4 43h10" stroke-linecap="round" stroke-width="6" stroke="#1b1730"/>
  <path d="M8 43V7" stroke-linecap="round" stroke-width="3.5" stroke="#ffcf54"/>
  <path d="M10 8c14-8 19 9 34 3l-5 11 3 10c-12 6-18-11-32-3Z" fill="#4a80ff" stroke="#171835" stroke-linejoin="round" stroke-width="3"/>
  <path d="M11 9c10-4 20 8 30 5l-2 4c-9 1-17-10-28-5Z" fill="#89d4ff"/>
  <path d="M29 13q6 5 11 3l-4 6 4 8q-8 1-12-4Z" fill="#304bc2"/>
  <path d="M17 15l4 4 4-4-1 8-8-1-1-7Z" fill="#fff5c3"/>
  <circle cx="8" cy="6" r="4" fill="#ffde59" stroke="#2b1f2c" stroke-width="2"/>`;
const bookGraphic = `
  <path d="m4 8 27 3 28-3 4 41-29 5-26-5z" fill="#9a4423" stroke="#2e1726" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M4 10Q18 7 31 15 43 6 58 9l2 35q-17-1-27 6-10-7-26-6Z" fill="#e39934" stroke="#ffcf60" stroke-width="2"/>
  <path d="M6 6Q23 3 31 15L33 48Q24 40 9 40Z" fill="#ffeac1" stroke="#975438" stroke-width="1.5"/>
  <path d="M31 15Q43 4 56 6L58 40Q41 38 33 48Z" fill="#f3c180" stroke="#975438" stroke-width="1.5"/>
  <path d="M33 16Q44 8 56 7L58 36Q43 36 34 44Z" fill="#ffedbd"/>
  <g stroke="#c28044" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M12 14q8 0 14 4M13 21q7 0 12 2M14 27q6 0 14 4M14 33q7 0 12 2M40 29q4-3 13-4M41 34q5-3 13-4"/></g>
  <path fill="#f45138" d="M43 40q4-2 9-2l3 19-6-4-4 5Z" stroke="#9e2931" stroke-width="1.2"/>
  <path d="m38 23 1-8 5 1 4-6 2 4 4-3-2 8Z" fill="#bf592a"/>`;
const globeGraphic = `<path d="M12 43h24M24 37v6" stroke="#382038" stroke-width="8" stroke-linecap="round"/>
 <path d="M12 43h24M24 37v6" stroke="#ffb528" stroke-width="4" stroke-linecap="round"/>
 <circle cx="24" cy="21" r="18" fill="#1567ed" stroke="#251437" stroke-width="5"/>
 <circle cx="24" cy="21" r="19" fill="none" stroke="#ffbd3b" stroke-width="2.6"/>
 <ellipse cx="22" cy="17" rx="14" ry="12" fill="#2eadff"/>
 <path fill="#2b9c3d" d="M8 16q4-11 16-11l1 7-5 3-2 5-6 2-1 5q-5-4-3-11M18 22l7 1 4 5-4 5-2 4q-5 0-5-9l-3-2Zm13-14q9 5 9 14l-7 1-4-5Z"/>
 <path fill="#92ea39" d="M9 15Q14 5 24 6l-2 5-4 3-1 4-5 1-2 3Z M18 22l7 1 2 4-5 2-3-3-4-1Zm13-14q7 4 8 11l-5 2-4-4Z"/>
 <path fill="#e2fff0" d="M11 15q3-7 11-7l-6 3-5 7z"/>`;
export const sprite = `<svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true">
 <symbol id="im-world" viewBox="0 0 48 48">${globeGraphic}</symbol>
 <symbol id="im-gold" viewBox="0 0 48 48">${coinGraphic}</symbol>
 <symbol id="im-heart" viewBox="0 0 48 48">${heartGraphic}</symbol>
 <symbol id="im-sword" viewBox="0 0 48 48">${flagGraphic}</symbol>
 <symbol id="im-book" viewBox="0 0 66 64">${bookGraphic}</symbol>
</svg>`;
export const illustration = (id) =>
  `<svg class="art art-${id}" aria-hidden="true" viewBox="0 0 ${id === 'book' ? '66 64' : '48 48'}"><use href="#im-${id}"/></svg>`;
export const paintings = ['heart', 'gold', 'sword', 'book', 'world'];
