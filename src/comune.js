export { AVATAR, REAZIONI, CAT, DECORI } from './generato.js';
export const BASE = 'quizzone-manu33gg/1/';
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const SQUADRE = ['', 'Cugini', 'Zii'];
// I quattro semi delle carte italiane, disegnati per il gioco
const D = [
  '<path d="M20 12h60c0 27-9 43-23 48v13h15v13H28V73h15V60C29 55 20 39 20 12z"/><path d="M31 21c1 14 5 24 11 29" fill="none" stroke="var(--c)" stroke-width="5" stroke-linecap="round"/>',
  '<circle cx="50" cy="50" r="41"/><circle cx="50" cy="50" r="30" fill="none" stroke="var(--c)" stroke-width="5"/><path fill="var(--c)" d="M50 28l6 13 14-3-7 12 7 12-14-3-6 13-6-13-14 3 7-12-7-12 14 3z"/>',
  '<path d="M50 4l10 12v46h16v12H57v13a7 7 0 1 1-14 0V74H24V62h16V16z"/><path d="M50 18v42" stroke="var(--c)" stroke-width="4" stroke-linecap="round"/>',
  '<path d="M37 94l-4-28c-9-2-13-10-8-17l5-1-2-14C25 14 36 5 50 5s25 9 22 29l-1 7c9 0 14 9 9 16l-11 3-5 34z"/><path d="M42 28c4-6 11-8 17-5M43 50c5 4 11 4 16 1M46 74h9" fill="none" stroke="var(--c)" stroke-width="5" stroke-linecap="round"/>',
];
export const SEMI = [{ n: 'Coppe', c: '#cf1f31', t: '#fff' }, { n: 'Denari', c: '#f3b61f', t: '#2b0a12' }, { n: 'Spade', c: '#1b5fc1', t: '#fff' }, { n: 'Bastoni', c: '#157a41', t: '#fff' }];
export const seme = i => `<svg viewBox="0 0 100 100" aria-hidden="true" style="--c:${SEMI[i].c};fill:${SEMI[i].t}">${D[i]}</svg>`;
const ic = (d, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const IC = {
  si: ic('M4 13l5.500 5.500L20 6', 3.6), no: ic('M6 6l12 12M18 6L6 18', 3.6),
  suono: ic('M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 7q3.500 5 0 10'), muto: ic('M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6'),
  schermo: ic('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), corona: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffd24a" stroke="#8a5a00" stroke-width="1.2" stroke-linejoin="round" d="M3 19h18l1-12-6 5-4-8-4 8-6-5z"/></svg>',
};
