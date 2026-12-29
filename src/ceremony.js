// Folded satin banner, jewelled badges and laurels, drawn for the result scene.
export const banner = `<svg aria-hidden="true" class="sash" viewBox="0 0 540 122" preserveAspectRatio="none">
 <defs>
 <linearGradient id="silk" x1="0" x2="0" y1="0" y2="1">
 <stop stop-color="#92f3ff"/><stop offset=".18" stop-color="#3abefe"/><stop offset=".48" stop-color="#1690f4"/><stop offset="1" stop-color="#1251d5"/>
 </linearGradient>
 <g id="tail"><path d="M75 41L7 53 34 79 9 115 115 98 99 40Z" fill="#1156bd" stroke="#291935" stroke-width="6" stroke-linejoin="round"/>
 <path d="M21 57L63 49M25 105L61 99" stroke="#ffe46e" stroke-width="5"/><path d="M63 87L115 98 110 67Z" fill="#10226d" stroke="#291935" stroke-width="5"/></g>
 </defs><use href="#tail"/><use href="#tail" transform="translate(540) scale(-1 1)"/>
 <path d="M58 91 47 23 Q270 -15 493 23L482 91 Q270 61 58 91Z" fill="#472d51" stroke="#281831" stroke-width="8" stroke-linejoin="round"/>
 <path d="M58 87 47 20 Q270 -12 493 20L482 87 Q270 58 58 87Z" fill="url(#silk)" stroke="#ffe35e" stroke-width="5" stroke-linejoin="round"/>
 <path d="M53 26Q270 -5 488 26" stroke="#bafcff" stroke-width="3" fill="none"/>
 <path d="M61 79Q270 50 479 79" fill="none" stroke="#0937ae" stroke-width="4" opacity=".8"/>
 <g fill="#ffdf4f" stroke="#232865" stroke-width="2.5"><path d="m81 27 13 21-9 19-13-17Z"/><path d="m459 27-13 21 9 19 13-17Z"/></g>
 </svg>`;
export const laurels = `<svg class="laurel" aria-hidden="true" viewBox="0 0 384 184"><defs>
 <linearGradient id="gild" x1="0" x2="1" y1=".04" y2="1"><stop stop-color="#fff790"/><stop offset=".5" stop-color="#ffdf3f"/><stop offset=".52" stop-color="#ffb02c"/><stop offset="1" stop-color="#e97614"/></linearGradient>
 <g id="sprig" fill="url(#gild)" stroke="#872e0f" stroke-width="1.6" stroke-linejoin="round">
 <path d="M157 175Q47 152 33 51Q31 140 157 184Z"/>
 <path d="M39 88Q46 48 10 29Q10 75 39 88Z"/><path d="M40 95Q37 68 64 48Q76 74 40 95Z"/>
 <path d="M50 115Q39 83 3 81Q20 114 50 115Z"/><path d="M58 121Q39 91 79 77Q76 111 58 121Z"/>
 <path d="M82 144Q54 114 21 122Q44 152 82 144Z"/><path d="M85 146Q59 130 90 99Q107 121 85 146Z"/>
 <path d="M118 167Q90 141 56 159Q89 181 118 167Z"/><path d="M118 164Q91 133 117 117Q138 139 118 164Z"/></g>
 </defs><use href="#sprig"/><use href="#sprig" transform="translate(384) scale(-1 1)"/></svg>`;
export const sparkles = `<i class="glints" aria-hidden="true"><i></i><i></i><i></i><i></i></i>`;
export const relics = {
  steel: ['sun', '+15 % de daño', 'Todas tus piezas golpean más fuerte.'],
  coin: ['jade', '+180 de oro', 'El tesoro se suma a tu oro en cuanto lo eliges.'],
  frost: ['frost', '+2 s de hielo', 'Congelar detiene al ejército durante 5 segundos.'],
  wind: ['frost', '+15 % de velocidad', 'Todas tus piezas disparan más rápido.'],
  vigor: ['rose', '+8 vidas y 90 de oro', 'Restaura hasta 8 vidas sin superar el máximo de 20.'],
  forge: ['sun', '−25 % de coste', 'Gasta menos oro al subir de nivel cualquier pieza.'],
  aim: ['rose', '+35 % de daño', 'Tus piezas hacen más daño a los jefes.'],
  bond: ['orchid', '+18 % de daño', 'Potencia las piezas que tienen una sinergia activa.'],
  tax: ['orchid', '+2 de oro', 'Cada enemigo derrotado deja dos monedas más.'],
  spear: ['jade', '+35 % de daño', 'Se aplica a enemigos con al menos un 80 % de vida.'],
  flame: ['rose', '+45 % de daño', 'Se aplica a enemigos con menos del 25 % de vida.'],
  guard: [
    'frost',
    '−2 vidas perdidas',
    'Absorbe hasta 2 de daño del primer rival que escape en cada oleada.',
  ],
};
export function piecesOfConfetti() {
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: 56 }, (_, i) => `<i style="left:${0.6 + ((i * 71) % 99)}%;--start:${0.1 + ((i * 97) % 43) * 0.071}s;--duration:${2.6 + ((i * 31) % 12) * 0.15}s;--drift:${(i % 2 === 0 ? 1 : -1) * ((i * 17) % 19)}vw"></i>`).join('')}</div>`;
}
