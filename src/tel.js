import { rete, caso } from './rete.js';
import { BASE, AVATAR, REAZIONI, CAT, SEMI, SQUADRE, IC, seme, esc, num } from './comune.js';

const $ = s => document.querySelector(s), app = $('#app'), im = f => `<img src="../img/e/${f}.webp" alt="">`;
let io = { p: caso(8), n: '', a: '', s: 0, st: '', dentro: 0 };
try { Object.assign(io, JSON.parse(localStorage.getItem('qz-io')) || {}); } catch (e) {}
if (!io.a) io.a = AVATAR[Math.floor(Math.random() * AVATAR.length)];
const salva = () => { try { localStorage.setItem('qz-io', JSON.stringify(io)); } catch (e) {} };
let stanza = '', filo = null, st = null, visto = 0, chiave = '', fine = 0, mia = null, voglio = false, prima = 0, uscito = false, cerca = 0, squadra = 0;
const mio = () => st && st.p.filter(x => x[0] === io.p)[0];
const manda = o => { if (filo) { o.p = io.p; filo.manda(BASE + stanza + '/p', o); } };
const entra = z => manda({ t: 'e', n: io.n, a: io.a, s: io.s, z: z ? 1 : 0 });
const trema = x => { try { if (navigator.vibrate) navigator.vibrate(x); } catch (e) {} };
const sveglio = () => { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} };

function collega(c) {
  stanza = c; cerca = Date.now(); st = null; visto = 0;
  if (location.hash.slice(1) !== c) history.replaceState(null, '', '#' + c);
  filo = rete(BASE + c + '/s', arriva, n => { $('#filo').hidden = n > 0; if (n) saluta(); });
  setTimeout(() => { if (!filo.attivi()) $('#filo').hidden = false; }, 1500);
  if (io.st === c && io.dentro && io.n) voglio = true; else { io.st = c; io.dentro = 0; io.s = 0; }
  disegna();
}
const saluta = () => { if (voglio && !mio()) entra(); else manda({ t: 'v' }); };
function arriva(m) {
  if (m.t !== 's' || !Array.isArray(m.p)) return;
  if (st && m.h === st.h && m.n <= visto) return;
  const nuova = !st || st.f !== m.f || st.k !== m.k || st.h !== m.h || st.pau !== m.pau; visto = m.n;
  const f = performance.now() + m.rim; fine = nuova || m.pau ? f : Math.min(fine, f);
  if (!st || st.k !== m.k || st.h !== m.h) mia = null;
  st = m; const g = mio();
  if (g) { io.dentro = 1; io.st = stanza; voglio = true; uscito = false; salva(); if (g[5] && mia) mia.ok = 1; }
  else if (io.dentro && voglio && Date.now() - prima > 4000) { voglio = false; io.dentro = 0; uscito = true; salva(); }
  disegna();
}
setInterval(() => {
  if (!filo) return;
  if (voglio && !mio()) entra(); else manda({ t: 'v' });
}, 3500);
setInterval(() => { if (mia && !mia.ok && st && st.f === 'domanda' && st.k === mia.k) manda({ t: 'r', k: mia.k, v: mia.v, ms: mia.ms }); }, 900);
(function giro() {
  if (st && st.f === 'domanda') { const e = $('.tempo'); if (e) { const r = st.pau ? st.rim : fine - performance.now(), f = Math.max(0, Math.min(1, r / st.lim)); e.firstChild.style.transform = `scaleX(${f})`; e.className = 'tempo' + (r < 5000 ? ' caldo' : ''); if (r <= 0 && !mia) document.querySelectorAll('.t,.inv').forEach(b => { b.disabled = true; }); } }
  requestAnimationFrame(giro);
})();

function rispondi(v) {
  if (mia || !st || st.f !== 'domanda' || st.pau) return;
  const r = fine - performance.now(); if (r <= 0) return;
  mia = { k: st.k, v, ms: Math.round(Math.max(0, st.lim - r)) }; manda({ t: 'r', k: mia.k, v, ms: mia.ms }); trema(25); disegna();
}
const comanda = (c, x) => manda(Object.assign({ t: 'c', c }, x || {}));

/* ---------- schermate ---------- */
function metti(k, h, colore, poi) { if (chiave === k) return; chiave = k; app.innerHTML = h; document.body.className = colore || ''; scrollTo(0, 0); if (poi) poi(); regia(); }
function regia() {
  const R = $('#regia'), g = mio(), c = st && g && st.cap === io.p && /^(pronti|domanda|svela|classifica)$/.test(st.f); R.hidden = !c; document.body.classList.toggle('conregia', !!c); if (!c) return;
  const h = `<button data-c="pausa">${st.pau ? 'Riprendi' : 'Pausa'}</button><button data-c="muto">${st.mu ? 'Musica sì' : 'Musica no'}</button><button data-c="avanti">${st.f === 'domanda' ? 'Chiudi' : 'Avanti'}</button>`; if (R.dataset.h !== h) { R.dataset.h = h; R.innerHTML = h; }
}
$('#regia').onclick = e => { const b = e.target.closest('button'); if (b) comanda(b.dataset.c); };
const cima = g => `<div class="cima">${im(g[2])}<span>${esc(g[1])}</span><b class="slab">${num(g[4])}</b></div>`;
const reaz = () => `<div class="reaz">${REAZIONI.map((f, i) => `<button data-m="${i}" aria-label="Manda una faccina">${im(f)}</button>`).join('')}</div>`;
app.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { manda({ t: 'm', x: +b.dataset.m }); trema(12); } });

function codice() {
  metti('codice', `<div class="mid"><h1>Quizzone</h1><form class="carta" style="width:100%"><label for="cod">Codice che vedi sulla TV</label><input id="cod" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD"><p style="height:14px"></p><button class="oro">Avanti</button></form><p class="pic">Se inquadri il QR sulla TV il codice si mette da solo.</p></div>`, '', () => {
    $('form').onsubmit = ev => { ev.preventDefault(); const c = $('#cod').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) collega(c); else $('#cod').focus(); };
  });
}
function iscriviti() { // il modulo si disegna una volta sola: ridisegnarlo mentre uno scrive chiuderebbe la tastiera
  metti('nome', `<h1>Quizzone</h1><form class="carta"><label for="nome">Come ti chiami?</label><input id="nome" type="text" maxlength="14" autocomplete="off" enterkeyhint="done" value="${esc(io.n)}" placeholder="Il tuo nome"><div class="lab" style="margin-top:16px">La tua faccia</div><div class="facce">${AVATAR.map(f => `<button type="button" data-f="${f}"${f === io.a ? ' class="si"' : ''} aria-label="Scegli questa faccia">${im(f)}</button>`).join('')}</div><div id="sq"></div><button class="oro">Entra</button></form><p class="nota" id="dice" role="status"></p>`, '', () => {
    const scelta = (dove, fai) => { $(dove).onclick = ev => { const b = ev.target.closest('button'); if (!b) return; fai(b.dataset); $(dove).querySelectorAll('button').forEach(x => { x.className = x === b ? 'si' : ''; }); }; };
    scelta('.facce', d => { io.a = d.f; }); scelta('#sq', d => { io.s = +d.s; });
    $('#nome').oninput = ev => { io.n = ev.target.value; };
    $('form').onsubmit = ev => { ev.preventDefault(); const n = $('#nome').value.replace(/\s+/g, ' ').trim(); if (!n) return $('#nome').focus(); io.n = n; salva(); voglio = true; prima = Date.now(); uscito = false; if (document.activeElement) document.activeElement.blur(); entra(1); sveglio(); disegna(); };
  });
  const Q = $('#sq'), sq = st && st.cfg.sq ? '1' : '0';
  if (Q.dataset.v !== sq) { Q.dataset.v = sq; Q.innerHTML = sq === '1' ? `<div class="lab">La tua squadra</div><div class="due">${[1, 2].map(s => `<button type="button" data-s="${s}"${io.s === s ? ' class="si"' : ''}>${SQUADRE[s]}</button>`).join('')}</div>` : ''; }
  $('#dice').textContent = uscito ? 'Eri uscito dalla partita: puoi rientrare.' : !st && Date.now() - cerca > 9000 ? `Non trovo la partita ${stanza}. La TV è accesa sul gioco?` : 'Partita ' + stanza;
}
const RIGHE = [['n', 'Domande', [[10, '10'], [20, '20'], [30, '30']]], ['t', 'Secondi', [[15, '15'], [20, '20'], [30, '30']]], ['sq', 'Squadre', [[0, 'No'], [1, 'Cugini e zii']]], ['mus', 'Musica', [[1, 'Natale'], [2, 'Festa'], [0, 'No']]]];
function sala(g) {
  const c = st.cap === io.p, n = st.p.length;
  metti('sala' + c + g[1] + g[2] + g[3] + (c ? JSON.stringify(st.cfg) + n : '') + st.cfg.sq, `<div class="mid"><div class="viso${c ? '' : ' pop'}">${im(g[2])}</div><h2 class="gr">${esc(g[1])}, sei dentro!</h2><p class="pic">${st.cfg.sq ? 'Giochi con ' + (g[3] === 1 ? 'i cugini. ' : 'gli zii. ') : ''}Guarda la TV: ti vedi?</p>${reaz()}${st.cfg.sq ? '<button class="lnk" id="cambia">Cambia squadra</button>' : ''}${c ? `<div class="carta cap"><h2>${IC.corona} Sei il capitano</h2>${RIGHE.map(([k, t, o]) => `<div class="riga">${t}<div>${o.map(([v, x]) => `<button data-k="${k}" data-v="${v}"${st.cfg[k] === v ? ' class="si"' : ''}>${x}</button>`).join('')}</div></div>`).join('')}<button class="oro" id="via" style="margin-top:8px">Si parte${n > 1 ? ' in ' + n : ''}</button></div>` : '<p class="pic">Il capitano fa partire la partita.</p>'}</div>`, '', () => {
    if ($('#cambia')) $('#cambia').onclick = () => { io.s = g[3] === 1 ? 2 : 1; salva(); entra(); };
    if (c) { $('.cap').onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) comanda('cfg', { k: b.dataset.k, v: b.dataset.v }); }; $('#via').onclick = () => { $('#via').disabled = true; $('#via').textContent = 'Un attimo…'; comanda('via'); setTimeout(() => { if (st && st.f === 'sala') { chiave = ''; disegna(); } }, 9000); }; }
  });
}
function domanda(g) {
  const q = st.q, k = 'd' + st.h + st.k, t = `${cima(g)}<div class="tempo"><i></i></div><p class="dom"></p>`;
  if (q.tp === 'stima') {
    if (mia) return metti(k + 'si', `${t}<div class="mid"><div class="valore">${val(q, mia.v)}<small>${q.unita === 'anno' ? '' : esc(q.unita)}</small></div><p class="nota">Inviata! Vediamo chi ci va più vicino.</p></div>`, 'verde', () => { $('.dom').textContent = q.d; });
    return metti(k, `${t}<div class="mid"><div class="valore"><span id="v"></span><small>${q.unita === 'anno' ? '' : esc(q.unita)}</small></div><input id="r" type="range" min="${q.min}" max="${q.max}" step="${q.passo}" aria-label="Il tuo numero"><div class="reg"><button data-d="-1" aria-label="Meno">−</button><span></span><button data-d="1" aria-label="Più">+</button></div><button class="oro inv">Invia</button></div>`, 'verde', () => {
      $('.dom').textContent = q.d; const r = $('#r'), v = () => { $('#v').textContent = val(q, +r.value); }; r.value = q.min + Math.round((q.max - q.min) / 2 / q.passo) * q.passo; v(); r.oninput = v;
      document.querySelectorAll('.reg button').forEach(b => { let h = 0, w = 0; const fai = () => { r.value = +r.value + b.dataset.d * q.passo; v(); }, stop = () => { clearTimeout(w); clearInterval(h); }; b.onpointerdown = () => { fai(); w = setTimeout(() => { h = setInterval(fai, 55); }, 380); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; });
      $('.inv').onclick = () => rispondi(+r.value);
    });
  }
  metti(k + (mia ? 'x' : ''), `${t}<div class="tasti">${q.o.map((x, i) => { const s = q.tp === 'vf' ? (i ? 0 : 3) : i; return `<button class="t${mia ? mia.v === i ? ' mia' : ' no' : ''}" data-i="${i}" style="--c:${SEMI[s].c};--t:${SEMI[s].t}"${mia ? ' disabled' : ''}>${seme(s)}<span>${esc(x)}</span></button>`; }).join('')}</div><p class="nota">${mia ? 'Inviata, incrocia le dita!' : ''}</p>`, 'verde', () => { $('.dom').textContent = q.d; $('.tasti').onclick = ev => { const b = ev.target.closest('.t'); if (b && !b.disabled) rispondi(+b.dataset.i); }; });
}
const val = (q, n) => q.unita === 'anno' ? String(n) : num(n);
function posto(g) { const o = st.p.slice().sort((a, b) => b[4] - a[4]), i = o.findIndex(x => x[4] === g[4]), su = o[i - 1]; return !g[4] ? 'Ti rifai alla prossima' : i <= 0 ? 'Sei in testa!' : `Sei ${i + 1}º, a ${num(su[4] - g[4])} punti da ${esc(su[1])}`; }
function esito(g) {
  const q = st.q, si = g[7] === 1, no = g[7] === -1, giusta = q.tp === 'stima' ? val(q, q.g) + (q.unita === 'anno' ? '' : ' ' + esc(q.unita)) : esc(q.o[q.g]);
  metti('e' + st.h + st.k, `${cima(g)}<div class="mid"><div class="disco pop">${si ? IC.si : IC.no}</div><h2 class="gr">${si ? (g[8] > 2 ? g[8] + ' di fila!' : 'Giusta!') : no ? 'Tempo scaduto' : g[6] ? 'Ci sei andato vicino' : 'Sbagliata'}</h2>${g[6] ? `<p class="gr slab" style="color:var(--sole)">+${num(g[6])}</p>` : ''}${g[9] ? `<p><b>${q.tp === 'stima' ? ['', 'Il più vicino', 'Vicinissimo, secondo', 'Vicinissimo, terzo'][g[9]] : ['', 'Il più veloce di tutti', 'Secondo più veloce', 'Terzo più veloce'][g[9]]}: +${[0, 300, 200, 100][g[9]] * (q.x2 ? 2 : 1)}</b></p>` : ''}${si && q.tp !== 'stima' ? '' : `<p>La risposta è <b>${giusta}</b></p>`}<p class="pic">${posto(g)}</p></div>`, si ? 'ok' : 'ko', () => trema(si ? [40, 60, 40] : 180));
}
function fineGioco(g) {
  if (!st.fin) return metti('aspetta', `<div class="mid"><div class="viso pop">${im(g[2])}</div><h2 class="gr">Guarda la TV!</h2><p class="pic">Sta arrivando il podio.</p>${reaz()}</div>`);
  const o = st.p.slice().sort((a, b) => b[4] - a[4]), i = o.findIndex(x => x[4] === g[4]);
  metti('fine' + st.h + (st.cap === io.p), `<div class="mid"><div class="disco pop">${i + 1}º</div><h2 class="gr">${i === 0 ? 'Hai vinto!' : i < 3 ? 'Sei sul podio!' : 'Bella partita'}</h2><p class="gr slab" style="color:var(--sole)">${num(g[4])} punti</p>${reaz()}${st.cap === io.p ? '<button class="oro" id="anc" style="margin-top:14px">Nuova partita</button>' : ''}</div>`, '', () => { trema(i < 3 ? [60, 60, 60, 60, 200] : 40); if ($('#anc')) $('#anc').onclick = () => comanda('ancora'); });
}
function disegna() {
  if (!stanza) return codice();
  const g = mio();
  if (!g) { if (voglio) return metti('entro', `<div class="mid"><div class="viso pop">${im(io.a)}</div><h2 class="gr">Entro nella partita…</h2><p class="pic">Se non succede niente controlla che la TV mostri il codice ${esc(stanza)}.</p><button class="lnk" id="ind">Torna indietro</button></div>`, '', () => { $('#ind').onclick = () => { voglio = false; io.dentro = 0; disegna(); }; }); return iscriviti(); }
  if (st.f === 'sala') sala(g);
  else if (st.f === 'pronti') metti('p' + st.h + st.k, `${cima(g)}<div class="mid"><img class="pop" src="../img/e/${CAT[st.q.c].e}.webp" alt="" style="width:120px"><h2 class="gr">${CAT[st.q.c].n}</h2><p>${st.q.x2 ? 'Ultima domanda, vale doppio!' : `Domanda ${st.k + 1} di ${st.K}`}</p><p class="pic">Guarda la TV</p></div>`, 'verde');
  else if (st.f === 'domanda') domanda(g);
  else if (st.f === 'svela') esito(g);
  else if (st.f === 'classifica') metti('c' + st.h + st.k, `${cima(g)}<div class="mid"><div class="viso">${im(g[2])}</div><h2 class="gr">${posto(g)}</h2>${reaz()}</div>`);
  else fineGioco(g);
  regia();
}
setInterval(() => { if (stanza && !st && !voglio) disegna(); }, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && voglio) sveglio(); });
addEventListener('hashchange', () => location.reload());
const c0 = location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
if (c0.length === 4) collega(c0); else disegna();
window.__io = () => ({ io, st, mia, fili: filo && filo.attivi() });
