import qrcode from 'qrcode-generator';
import { rete, caso } from './rete.js';
import { BASE, REAZIONI, CAT, DECORI, SEMI, SQUADRE, IC, seme, esc, num } from './comune.js';

const $ = s => document.querySelector(s), tutti = s => [].slice.call(document.querySelectorAll(s));
const veloce = /[?&]veloce/.test(location.search) ? 7 : 1; // solo per i collaudi
const T = n => n / veloce;
const mischia = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const im = (f, c) => `<img src="img/e/${f}.webp" alt=""${c ? ` class="${c}"` : ''}>`;
const av = (g, c) => `<span class="av s${g.s || 0} ${c || ''}">${im(g.a)}</span>`;

const nuovo = () => ({ v: 1, id: caso(6), stanza: caso(4, 'ABCDEFGHJKLMNPRSTUVZ'), fase: 'avvio', cfg: { n: 20, t: 20, sq: 0, mus: 1, voce: 0, cat: '' }, g: {}, ord: [], cap: '', dom: [], k: -1, fine: 0, dur: 0, inizio: 0, pausa: 0, resta: 0, passo: 0 });
let S = nuovo(), DOM = {}, tutte = [], filo = null, ultimo = 0, italia = null;
const fuori = {}, mosse = {};

/* ---------- memoria ---------- */
const salva = () => { try { localStorage.setItem('qz-tv', JSON.stringify(S)); } catch (e) {} };
const usate = () => { try { return JSON.parse(localStorage.getItem('qz-usate')) || []; } catch (e) { return []; } };
const segnaUsata = id => { try { localStorage.setItem('qz-usate', JSON.stringify(usate().concat(id).slice(-520))); } catch (e) {} };

/* ---------- suoni ---------- */
const A = { ctx: null, b: {}, m: null, nome: '', vuole: '', muto: false };
function accendi() {
  if (A.ctx) { if (A.ctx.resume) A.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { A.ctx = new C(); } catch (e) { return; }
  A.vol = A.ctx.createGain(); A.vol.gain.value = A.muto ? 0 : 1; A.vol.connect(A.ctx.destination);
  fetch('audio/audio.json').then(r => r.json()).then(async j => {
    const prima = ['natale', 'entra', 'attesa', 'via', 'domanda1', 'svela', 'ultimi', 'gong', 'classifica'];
    for (const n of prima.concat(Object.keys(j).filter(x => prima.indexOf(x) < 0))) {
      if (!j[n]) continue;
      try {
        const x = await (await fetch('audio/' + j[n].f)).arrayBuffer();
        const b = await new Promise((si, no) => { const p = A.ctx.decodeAudioData(x, si, no); if (p && p.catch) p.catch(() => {}); });
        A.b[n] = { b, loop: j[n].loop }; if (A.vuole === n) musica(n);
      } catch (e) {}
    }
  }).catch(() => {});
}
function musica(n, forte) {
  if (n && A.nome === n) return;
  const c = A.ctx;
  if (A.m && c) { const { s, g } = A.m, t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .35); try { s.stop(t + .4); } catch (e) {} }
  A.m = null; A.nome = ''; A.vuole = '';
  if (!n || !c) return;
  const x = A.b[n]; if (!x) { A.vuole = n; return; }
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = x.b;
  if (x.loop) { s.loop = true; s.loopStart = x.loop[0]; s.loopEnd = x.loop[1]; }
  g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(forte || .8, c.currentTime + .25);
  s.connect(g); g.connect(A.vol); s.start(0, x.loop ? x.loop[0] : 0); A.m = { s, g }; A.nome = n;
}
function suona(n, forte, dopo) {
  const x = A.b[n], c = A.ctx; if (!x || !c) return null;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = x.b; g.gain.value = forte || 1; s.connect(g); g.connect(A.vol); s.start(c.currentTime + (dopo || 0)); return s;
}
function muto() { A.muto = !A.muto; if (A.vol) A.vol.gain.value = A.muto ? 0 : 1; $('#suono').innerHTML = A.muto ? IC.muto : IC.suono; $('#suono').setAttribute('aria-label', A.muto ? 'Riattiva la musica' : 'Togli la musica'); manda(); }
const attesa = () => musica(S.cfg.mus === 1 ? 'natale' : S.cfg.mus === 2 ? 'attesa' : '');
const vocina = () => window.speechSynthesis && speechSynthesis.getVoices().filter(v => /^it/i.test(v.lang))[0];
function leggi(t) { const v = S.cfg.voce && vocina(); if (!v) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = 'it-IT'; speechSynthesis.speak(u); } catch (e) {} }

/* ---------- domande ---------- */
async function caricaDomande() {
  const t = await (await fetch('dati/domande.txt')).text();
  tutte = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), c => c.charCodeAt(0) ^ 42)));
  tutte.forEach(q => { DOM[q.id] = q; });
}
const genere = q => q.img.t + (q.img.t === 'emoji' && q.img.f.length > 3 ? '+' : '');
function scegli(n, evita) {
  const via = {}; usate().concat(evita || []).forEach(x => { via[x] = 1; });
  let cat = S.cfg.cat ? [S.cfg.cat] : mischia(Object.keys(CAT));
  const presa = {}, out = [];
  const cerca = (c, liv, anche) => {
    const p = tutte.filter(q => q.cat === c && !presa[q.id] && (anche || !via[q.id]) && (liv.indexOf(q.liv) >= 0));
    if (!p.length) return null;
    const gen = mischia(p.map(genere).filter((x, i, a) => a.indexOf(x) === i))[0], r = p.filter(q => genere(q) === gen);
    return r[Math.floor(Math.random() * r.length)];
  };
  for (let i = 0; i < n; i++) {
    const x = n > 1 ? i / (n - 1) : 0, l = x < .4 ? 1 : x < .8 ? 2 : 3, c = cat[i % cat.length];
    const q = cerca(c, [l]) || cerca(c, [1, 2, 3]) || cerca(mischia(Object.keys(CAT))[0], [l]) || cerca(c, [1, 2, 3], 1);
    if (!q) break;
    presa[q.id] = 1; out.push({ id: q.id, m: q.tipo === 'scelta' ? mischia([0, 1, 2, 3]) : null });
    if ((i + 1) % cat.length === 0) cat = mischia(cat);
  }
  return out;
}
function dq(k) {
  const x = S.dom[k === undefined ? S.k : k], q = x && DOM[x.id]; if (!q) return null;
  if (q.tipo === 'vf') return Object.assign({}, q, { o: ['Vero', 'Falso'] });
  return x.m ? Object.assign({}, q, { o: x.m.map(i => q.o[i]), g: x.m.indexOf(q.g) }) : q;
}
const indirizzo = q => q.img.t === 'wiki' ? q.img.u : q.img.t === 'bandiera' ? `img/bandiere/${q.img.v}.svg` : q.img.t === 'paese' ? `img/paesi/${q.img.v}.svg` : null;
function carica(u, max) { return new Promise(si => { const i = new Image(); i.onload = () => si(true); i.onerror = () => si(false); setTimeout(() => si(i.complete && i.naturalWidth > 0), max || 9000); i.src = u; }); }
// Se una foto non arriva la domanda viene cambiata prima di mostrarla
async function prepara(k) {
  const q = dq(k); if (!q || S.dom[k].pronta) return;
  const x = S.dom[k];
  if (q.img.f) await Promise.all(q.img.f.map(f => carica(`img/e/${f}.webp`)));
  const u = indirizzo(q);
  if (u === null || (u && await carica(u))) { x.pronta = 1; return; }
  if (u === undefined || u) {
    const altre = tutte.filter(d => d.img.t !== 'wiki' && d.cat === q.cat && !S.dom.some(y => y.id === d.id));
    const d = mischia(altre)[0]; if (d && S.dom[k] === x && !(S.k === k && S.fase !== 'pronti')) S.dom[k] = { id: d.id, m: d.tipo === 'scelta' ? mischia([0, 1, 2, 3]) : null, pronta: 1 };
  }
}

/* ---------- messaggi ---------- */
const vivo = g => g && Date.now() - g.visto < 14000;
function stato() {
  const q = dq(), o = { t: 's', h: S.id, n: ultimo = Math.max(Date.now(), ultimo + 1), f: S.fase, k: S.k, K: S.dom.length || S.cfg.n, rim: Math.max(0, S.pausa ? S.resta : S.fine - Date.now()), lim: S.dur, cap: S.cap, cfg: S.cfg, pau: S.pausa, mu: A.muto ? 1 : 0 };
  if (q && /^(pronti|domanda|svela)$/.test(S.fase)) {
    o.q = { tp: q.tipo, c: q.cat, x2: S.k === S.dom.length - 1 ? 1 : 0 };
    if (S.fase !== 'pronti') { o.q.d = q.d; o.q.o = q.o; if (q.tipo === 'stima') { o.q.min = q.min; o.q.max = q.max; o.q.passo = q.passo; o.q.unita = q.unita; } }
    if (S.fase === 'svela') { o.q.g = q.tipo === 'stima' ? q.n : q.g; o.q.e = q.e; }
  }
  o.p = S.ord.map(p => { const g = S.g[p]; return [p, g.n, g.a, g.s, g.p, g.r ? 1 : 0, g.dp, g.es, g.serie, g.pos || 0]; });
  if (S.fase === 'podio') o.fin = S.passo >= 4 ? 1 : 0;
  return o;
}
let coda = 0;
function manda() { if (!filo || S.fase === 'avvio' || coda) return; coda = setTimeout(() => { coda = 0; filo.manda(BASE + S.stanza + '/s', stato()); }, 40); }
const pulito = (s, n) => String(s || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
function ricevi(m) {
  const p = pulito(m.p, 12); if (!p || S.fase === 'avvio') return;
  let g = S.g[p]; if (g) g.visto = Date.now();
  if (m.t === 'e') {
    if (fuori[p] && !m.z) return manda();
    delete fuori[p];
    let n = pulito(m.n, 14) || 'Senza nome'; const base = n; let i = 2;
    while (S.ord.some(x => x !== p && S.g[x].n.toLowerCase() === n.toLowerCase())) n = base.slice(0, 12) + ' ' + i++;
    if (!g) {
      if (S.ord.length >= 40) return;
      g = S.g[p] = { n, a: '', s: 0, p: 0, serie: 0, best: 0, ok: 0, ms: 0, r: null, dp: 0, es: -1, visto: Date.now(), da: S.ord.length };
      S.ord.push(p); if (!S.cap || !vivo(S.g[S.cap])) S.cap = p; suona('entra', .9);
    }
    g.n = n; g.a = /^[0-9a-f-]{4,40}$/.test(m.a) ? m.a : '1f642';
    const uno = S.ord.filter(x => x !== p && S.g[x].s === 1).length, due = S.ord.filter(x => x !== p && S.g[x].s === 2).length;
    g.s = m.s === 1 || m.s === 2 ? m.s : g.s || (uno <= due ? 1 : 2);
    salva(); manda(); if (S.fase === 'sala') rSala(); return;
  }
  if (!g) return manda();
  if (m.t === 'r' && S.fase === 'domanda' && m.k === S.k && !g.r && !S.pausa) {
    const q = dq(); let v = Number(m.v); if (!isFinite(v)) return;
    if (q.tipo === 'stima') v = Math.min(q.max, Math.max(q.min, v)); else if (!(v >= 0 && v < q.o.length && v === Math.floor(v))) return;
    const el = Date.now() - S.inizio; g.r = { v, ms: Math.min(S.dur, Math.max(0, el - 3000, Math.min(el, Number(m.ms) || el))) };
    rRisposte(); salva(); manda();
    if (S.ord.every(x => S.g[x].r || !vivo(S.g[x]))) S.fine = Math.min(S.fine, Date.now() + T(500));
    return;
  }
  if (m.t === 'r') return manda();
  if (m.t === 'm' && REAZIONI[m.x]) { const a = mosse[p] = (mosse[p] || []).filter(t => Date.now() - t < 2500); if (a.length < 4) { a.push(Date.now()); vola(REAZIONI[m.x], g.n); } return; }
  if (m.t === 'c' && p === S.cap) comando(m.c, m);
}
function comando(c, m) {
  if (c === 'via') comincia();
  else if (c === 'cfg' && S.fase === 'sala' && m.k in S.cfg) { S.cfg[m.k] = m.k === 'cat' ? (CAT[m.v] ? m.v : '') : Math.min(30, Math.max(0, Number(m.v) || 0)); if (m.k === 'n') S.cfg.n = Math.max(5, S.cfg.n); if (m.k === 't') S.cfg.t = Math.max(10, S.cfg.t); if (m.k === 'mus') attesa(); salva(); manda(); rSala(); }
  else if (c === 'avanti') avanti();
  else if (c === 'pausa') pausa();
  else if (c === 'muto') muto();
  else if (c === 'ancora' && S.fase === 'podio') ancora();
  else if (c === 'fine' && /^(pronti|domanda|svela|classifica)$/.test(S.fase)) podio();
}

/* ---------- partita ---------- */
function fase(f, dur) { S.fase = f; S.dur = dur || 0; S.inizio = Date.now(); S.fine = dur ? S.inizio + dur : 0; S.pausa = 0; $('#pausa').hidden = true; salva(); disegna(); manda(); }
async function comincia() {
  if (S.fase !== 'sala' || !S.ord.length || !tutte.length || S.avvio) return;
  S.avvio = 1; $('#via').disabled = true; $('#via').textContent = 'Un attimo…';
  S.dom = scegli(S.cfg.n); S.k = -1;
  S.ord.forEach(p => { Object.assign(S.g[p], { p: 0, serie: 0, best: 0, ok: 0, ms: 0, r: null, dp: 0, es: -1 }); });
  await prepara(0); prepara(1); S.avvio = 0; musica(''); suona('via'); prossima();
}
function prossima() {
  S.k++; const q = dq(); segnaUsata(S.dom[S.k].id);
  prepara(S.k); prepara(S.k + 1);
  S.ord.forEach(p => { Object.assign(S.g[p], { r: null, dp: 0, es: -1, pos: 0, prima: S.g[p].p }); });
  musica(''); if (S.k) suona('via', .55);
  fase('pronti', T(2300 + Math.min(3600, q.d.length * 42))); leggi(q.d);
}
let conto = null, conto2 = 0;
const PREMI = [300, 200, 100];
function domanda() { const q = dq(); conto2 = 0; fase('domanda', T((S.cfg.t + (q.tipo === 'stima' ? 8 : 0)) * 1000)); if (S.cfg.mus) musica('domanda' + (1 + S.k % 3), .62); }
function svela() {
  const q = dq(), x2 = S.k === S.dom.length - 1 ? 2 : 1, scaduto = Date.now() >= S.inizio + S.dur - 50;
  let giuste = 0, quanti = 0, vicino = Infinity;
  if (q.tipo === 'stima') S.ord.forEach(p => { const r = S.g[p].r; if (r) vicino = Math.min(vicino, Math.abs(r.v - q.n)); });
  S.ord.forEach(p => { // prima la risposta: giusta vale da 400 a 1.000 punti, a seconda della velocità
    const g = S.g[p], r = g.r; g.dp = g.pos = 0; g.es = r ? 0 : -1; if (!r) return;
    const rapido = 1 - r.ms / S.dur; quanti++;
    if (q.tipo === 'stima') {
      const e = Math.abs(r.v - q.n) / (q.max - q.min); r.il = Math.abs(r.v - q.n) === vicino;
      g.dp = Math.round(800 * Math.max(0, 1 - e / .22)); if (g.dp) g.dp += Math.round(200 * rapido); g.es = r.il || e <= .04 ? 1 : 0;
    } else if (r.v === q.g) { g.dp = Math.round(400 + 600 * rapido); g.es = 1; }
  });
  // poi il premio ai tre più svelti tra chi ha indovinato (nelle stime tra chi è andato più vicino)
  S.ord.filter(p => { const g = S.g[p]; return g.r && (q.tipo === 'stima' ? g.r.il : g.es === 1); }).sort((a, b) => S.g[a].r.ms - S.g[b].r.ms).slice(0, 3).forEach((p, k) => { S.g[p].pos = k + 1; S.g[p].dp += PREMI[k]; });
  S.ord.forEach(p => {
    const g = S.g[p]; if (g.es !== 1) { g.serie = 0; } else { giuste++; g.serie++; g.ok++; g.ms += g.r.ms; g.best = Math.max(g.best, g.serie); g.dp += Math.min(5, g.serie - 1) * 50; }
    g.dp *= x2; g.p += g.dp;
  });
  if (conto) { try { conto.stop(); } catch (e) {} conto = null; }
  musica(''); if (scaduto) suona('gong', .8); suona('svela', .9, scaduto ? .7 : .1);
  if (quanti > 1 && giuste / quanti >= .6) suona('applausi', .5, 1.2);
  fase('svela', T(4800 + Math.min(4200, q.e.length * 38)));
}
function classifica() { if (S.cfg.mus) musica('classifica', .6); fase('classifica', T(S.ord.length > 8 ? 6500 : 5200)); }
function podio() { S.passo = 0; musica(''); suona('rullo'); fase('podio', T(3300)); }
function passoPodio() {
  S.passo++; const n = S.ord.length;
  while (S.passo < 4 && n < 4 - S.passo) S.passo++;
  if (S.passo === 1) { suona('terzo'); fase('podio', T(3200)); }
  else if (S.passo === 2) { suona('secondo'); suona('rullo', .8, 2.6); fase('podio', T(5800)); }
  else if (S.passo === 3) { suona('primo'); suona('applausi', .8, .8); coriandoli(); fase('podio', T(7000)); }
  else { if (S.cfg.mus) musica('festa', .7); coriandoli(); fase('podio', 0); }
}
function avanti() {
  if (S.pausa) return pausa();
  if (S.fase === 'pronti') domanda(); else if (S.fase === 'domanda') svela(); else if (S.fase === 'svela') S.k + 1 >= S.dom.length ? podio() : classifica(); else if (S.fase === 'classifica') prossima(); else if (S.fase === 'podio' && S.passo < 4) passoPodio();
}
function pausa() {
  if (!/^(pronti|domanda|svela|classifica)$/.test(S.fase)) return;
  if (S.pausa) { S.fine = Date.now() + S.resta; S.inizio = S.fine - S.dur; S.pausa = 0; if (A.ctx && A.ctx.resume) A.ctx.resume(); }
  else { S.resta = Math.max(0, S.fine - Date.now()); S.pausa = 1; if (A.ctx && A.ctx.suspend) A.ctx.suspend(); }
  $('#pausa').hidden = !S.pausa; salva(); manda();
}
function ancora() { S.dom = []; S.k = -1; S.ord = S.ord.filter(p => Date.now() - S.g[p].visto < 60000); Object.keys(S.g).forEach(p => { if (S.ord.indexOf(p) < 0) delete S.g[p]; else Object.assign(S.g[p], { p: 0, serie: 0, best: 0, ok: 0, ms: 0, r: null, es: -1, dp: 0 }); }); fase('sala', 0); attesa(); }
setInterval(() => {
  if (S.cap && !vivo(S.g[S.cap])) { const c = S.ord.filter(p => vivo(S.g[p]))[0]; if (c && c !== S.cap) { S.cap = c; if (S.fase === 'sala') rSala(); manda(); } }
  if (S.pausa || !S.fine) return;
  const r = S.fine - Date.now();
  if (S.fase === 'domanda') {
    orologio(r);
    if (r < T(5000) && !conto2) { conto2 = 1; conto = suona('ultimi', 1); if (A.m) { const t = A.ctx.currentTime; A.m.g.gain.setValueAtTime(A.m.g.gain.value, t); A.m.g.gain.linearRampToValueAtTime(.36, t + .4); } }
    if (r < -T(450)) svela();
  } else if (r <= 0) avanti();
}, 100);
setInterval(manda, 2000);

/* ---------- disegno ---------- */
function mostra(id, colore) { tutti('section').forEach(s => { s.hidden = s.id !== id; }); document.body.className = colore; }
function disegna() {
  if (S.fase === 'avvio') mostra('avvio', 'rosso');
  else if (S.fase === 'sala') { mostra('sala', 'rosso'); rSala(); }
  else if (/^(pronti|domanda|svela)$/.test(S.fase)) { mostra('gioco', 'verde'); rGioco(); }
  else if (S.fase === 'classifica') { mostra('class', 'rosso'); rClassifica(); }
  else { mostra('podio', 'rosso'); rPodio(); }
}
const SCELTE = [['n', 'Domande', [[10, '10'], [20, '20'], [30, '30']]], ['t', 'Secondi per rispondere', [[15, '15'], [20, '20'], [30, '30']]], ['sq', 'Squadre', [[0, 'No'], [1, 'Cugini contro zii']]], ['mus', 'Musica', [[1, 'Natale'], [2, 'Festa'], [0, 'No']]]];
function rSala() {
  $('#codice').innerHTML = S.stanza.split('').map(c => `<b class="disco">${c}</b>`).join('');
  const base = location.href.replace(/[?#].*$/, '').replace(/index\.html$/, '') + 'g/', url = base + (/[?&]vero/.test(location.search) ? '?vero' : '') + '#' + S.stanza;
  if ($('#qr').dataset.u !== url) {
    $('#qr').dataset.u = url; const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    $('#qr').innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#17040a" d="${d}"/></svg>`;
    $('#dove').textContent = base.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
  const n = S.ord.length, G = $('#giocatori');
  $('#quanti').textContent = n ? (n === 1 ? '1 giocatore' : n + ' giocatori') : 'Chi gioca?';
  G.className = n > 12 ? 'tanti' : '';
  tutti('#giocatori .ped').forEach(e => { if (S.ord.indexOf(e.dataset.p) < 0) G.removeChild(e); });
  S.ord.forEach(p => {
    const g = S.g[p]; let e = tutti('#giocatori .ped').filter(x => x.dataset.p === p)[0];
    if (!e) { e = document.createElement('div'); e.dataset.p = p; e.title = 'Clicca due volte per togliere'; e.ondblclick = () => togli(p); G.appendChild(e); }
    const h = `<span>${im(g.a)}${p === S.cap ? IC.corona : ''}</span><p>${esc(g.n)}</p>`; e.className = 'ped' + (S.cfg.sq ? ' s' + g.s : '');
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  });
  const s = SCELTE.concat(vocina() ? [['voce', 'Domande lette a voce', [[0, 'No'], [1, 'Sì']]]] : []);
  const h = s.map(([k, t, o]) => `<div class="grp"><label>${t}</label>${o.map(([v, x]) => `<button data-k="${k}" data-v="${v}"${S.cfg[k] === v ? ' class="si"' : ''}>${x}</button>`).join('')}</div>`).join('') + `<div class="grp"><label>Argomenti</label><button data-k="cat" class="si">${S.cfg.cat ? CAT[S.cfg.cat].n : 'Un po\' di tutto'}</button></div>`;
  const O = $('#opzioni'); if (O.dataset.h !== h) { const f = document.activeElement, i = f && O.contains(f) ? tutti('#opzioni button').indexOf(f) : -1; O.dataset.h = h; O.innerHTML = h; if (i >= 0) tutti('#opzioni button')[i].focus(); }
  const v = $('#via'), era = v.disabled; v.disabled = !n || !!S.avvio; if (!S.avvio) v.textContent = 'Si parte'; if (era && n && !S.avvio && document.activeElement === document.body) v.focus();
}
function togli(p) { fuori[p] = 1; delete S.g[p]; S.ord = S.ord.filter(x => x !== p); if (S.cap === p) S.cap = S.ord[0] || ''; salva(); manda(); rSala(); }
const forma = (d, b) => `<svg viewBox="${b[0] - 6} ${b[1] - 6} ${b[2] - b[0] + 12} ${b[3] - b[1] + 12}"><path fill="#b4122b" d="${d}"/></svg>`;
function figura(q) {
  const i = q.img, t = i.t;
  if (t === 'emoji') return `<div class="emo n${i.f.length}">${i.f.map((f, j) => `<img src="img/e/${f}.webp" alt="" style="animation-delay:${j * .13}s">`).join('')}</div>`;
  if (t === 'zoom') return '<div class="piatto"><canvas width="256" height="256"></canvas></div>';
  if (t === 'ombra') return `<div class="piatto"><div class="emo n1 ombra">${im(i.f[0])}</div></div>`;
  if (t === 'bandiera') return `<img class="foto band" src="${indirizzo(q)}" alt="">`;
  if (t === 'paese') return `<div class="piatto"><div class="mappa"><img src="${indirizzo(q)}" alt=""></div></div>`;
  if (t === 'wiki') return `<img class="foto" src="${esc(i.u)}" alt="">`;
  if (!italia) return '';
  if (t === 'regione') return `<div class="piatto"><div class="mappa">${forma(italia.r[i.v].d, italia.r[i.v].b)}</div></div>`;
  return `<div class="piatto"><div class="mappa"><svg viewBox="${italia.vb}">${Object.keys(italia.r).map(k => `<path d="${italia.r[k].d}" fill="${k === i.v ? '#b4122b' : '#dcc9a6'}" stroke="#fffdf8" stroke-width="1.500"/>`).join('')}</svg></div></div>`;
}
let sgr = null, sgn = 0;
function sgrana(f) { // la figura parte a quadrettoni e si schiarisce col tempo
  const c = $('#figura canvas'); if (!c || !sgr || !sgr.complete || !sgr.naturalWidth) return;
  const passi = [5, 6, 8, 10, 13, 17, 23, 32, 46], n = f >= 1 ? 256 : passi[Math.min(passi.length - 1, Math.floor(Math.max(0, f) * passi.length))]; if (n === sgn) return; sgn = n;
  const x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); if (n === 256) { x.imageSmoothingEnabled = true; x.drawImage(sgr, 0, 0, 256, 256); return; }
  const p = document.createElement('canvas'); p.width = p.height = n; p.getContext('2d').drawImage(sgr, 0, 0, n, n); x.imageSmoothingEnabled = false; x.drawImage(p, 0, 0, n, n, 0, 0, 256, 256);
}
let vista = '';
function rGioco() {
  const q = dq(), f = S.fase, G = $('#gioco'), T1 = $('#testo'), qui = S.id + S.k + q.id;
  G.className = f + ' ' + q.tipo;
  $('#cat').innerHTML = im(CAT[q.cat].e) + CAT[q.cat].n; $('#num').textContent = `Domanda ${S.k + 1} di ${S.dom.length}`; $('#doppia').hidden = S.k !== S.dom.length - 1; $('#cod').textContent = 'Codice ' + S.stanza;
  if (vista !== qui) { vista = qui; $('#figura').innerHTML = $('#opz').innerHTML = ''; T1.innerHTML = '<p></p>'; T1.firstChild.textContent = q.d; T1.className = q.d.length > 88 ? 'l' : q.d.length > 58 ? 'm' : ''; $('#risposti span').innerHTML = ''; $('#risposti').dataset.n = ''; }
  if (f === 'pronti') { $('#annuncio').innerHTML = `${im(CAT[q.cat].e)}<h2>${CAT[q.cat].n}</h2><p>${S.k === S.dom.length - 1 ? 'Ultima domanda, vale doppio!' : S.k === 0 ? 'Chi risponde prima prende più punti!' : q.tipo === 'stima' ? 'Chi ci va più vicino?' : q.img.t === 'zoom' || q.img.t === 'ombra' ? 'Occhio alla figura' : 'Domanda ' + (S.k + 1)}</p>`; return; }
  if (!$('#opz').children.length) {
    $('#figura').innerHTML = figura(q); sgn = 0; sgr = null;
    if (q.img.t === 'zoom') { sgr = new Image(); sgr.onload = () => sgrana(S.fase === 'svela' ? 1 : (Date.now() - S.inizio) / S.dur); sgr.src = `img/e/${q.img.f[0]}.webp`; }
    $('#opz').innerHTML = q.tipo === 'stima' ? `<div class="stm"><p>Scegli il numero sul telefono</p><div class="scala"><b style="left:0">${numero(q, q.min)}</b><b style="left:100%">${numero(q, q.max)}</b></div></div>`
      : q.o.map((t, i) => { const s = q.tipo === 'vf' ? (i ? 0 : 3) : i; return `<div class="op${t.length > 21 ? ' lu' : ''}" style="--c:${SEMI[s].c};animation-delay:${.1 + i * .09}s"><span class="sem">${seme(s)}</span><span class="tx">${esc(t)}</span><span class="chi"></span></div>`; }).join('');
  }
  rRisposte(); if (f === 'domanda') orologio(S.fine - Date.now()); else rivela(q);
}
const numero = (q, n) => q.unita === 'anno' ? String(n) : num(n);
function rRisposte() {
  const r = S.ord.filter(p => S.g[p].r), R = $('#risposti'); if (R.dataset.n === r.length + '/' + S.ord.length) return; R.dataset.n = r.length + '/' + S.ord.length;
  R.firstChild.textContent = `${r.length} su ${S.ord.length} ${S.ord.length === 1 ? 'ha' : 'hanno'} risposto`; const s = $('#risposti span'); while (s.children.length < Math.min(9, r.length)) { const d = document.createElement('div'); d.innerHTML = av(S.g[r[s.children.length]]); s.appendChild(d.firstChild); }
}
function orologio(r) {
  const f = Math.max(0, Math.min(1, r / S.dur)), P = $('#pista'); P.firstElementChild.style.width = f * 100 + '%';
  $('#corre').style.transform = `translateX(${(f * 9.76).toFixed(3)}rem)`; $('#corre').textContent = Math.max(0, Math.ceil(r * veloce / 1000)); P.className = r < T(5000) ? 'caldo' : ''; sgrana(1 - f);
}
function rivela(q) {
  sgrana(1);
  if (q.tipo === 'stima') {
    const pc = v => (v - q.min) / (q.max - q.min) * 100, B = $('#opz .stm');
    B.innerHTML = `<p>La risposta è</p><p class="gius">${numero(q, q.n)} ${q.unita === 'anno' ? '' : esc(q.unita)}</p><div class="scala"><b style="left:0">${numero(q, q.min)}</b><b style="left:100%">${numero(q, q.max)}</b><i class="qui disco" style="left:${pc(q.n)}%"></i>${S.ord.filter(p => S.g[p].r).map((p, i) => `<span style="position:absolute;left:${pc(S.g[p].r.v)}%">${av(S.g[p], i % 2 ? 'b' : '')}</span>`).join('')}</div>`;
  } else tutti('#opz .op').forEach((e, i) => {
    e.className = e.className.replace(/ ?(ok|ko)/g, '') + (i === q.g ? ' ok' : ' ko');
    const c = S.ord.filter(p => S.g[p].r && S.g[p].r.v === i), l = q.o[i].length, max = q.tipo === 'vf' ? 6 : l > 20 ? 1 : l > 13 ? 2 : l > 8 ? 4 : 6, n = Math.min(max, c.length);
    e.querySelector('.tx').style.right = c.length ? .3 + n * .5 + (c.length > max ? .55 : 0) + 'rem' : '';
    e.querySelector('.chi').innerHTML = c.slice(0, max).map(p => av(S.g[p])).join('') + (c.length > max ? `<b>+${c.length - max}</b>` : '');
  });
  const f = S.ord.filter(p => S.g[p].pos === 1)[0], L = $('#lampo'); L.hidden = !f || S.ord.length < 2;
  if (f) L.textContent = `${q.tipo === 'stima' ? 'Più vicino' : 'Più veloce'}: ${S.g[f].n}${q.tipo === 'stima' ? '' : ', ' + (S.g[f].r.ms * veloce / 1000).toFixed(1).replace('.', ',') + ' s'}, +${PREMI[0] * (S.k === S.dom.length - 1 ? 2 : 1)}`;
  $('#spiega p').textContent = q.e; $('#spiega small').textContent = q.img.t === 'wiki' ? 'Foto: ' + (q.img.c || 'Wikimedia Commons') : '';
}
const ordine = campo => S.ord.slice().sort((a, b) => (S.g[b][campo] || 0) - (S.g[a][campo] || 0) || S.g[b].ok - S.g[a].ok || S.g[a].da - S.g[b].da);
const media = s => { const m = S.ord.filter(p => S.g[p].s === s); return m.length ? m.reduce((t, p) => t + S.g[p].p, 0) / m.length : 0; };
function rClassifica() {
  $('#dopo').textContent = `Dopo ${S.k + 1} ${S.k ? 'domande' : 'domanda'} su ${S.dom.length}`;
  const due = S.ord.length > 8, max = due ? 16 : 8, R = $('#righe'), posto = i => due ? { l: i % 16 < 8 ? .6 : 8.15, t: (i % 8) * .82 } : { l: 1.5, t: i * .82 };
  const era = ordine('prima'), ora = ordine('p');
  R.innerHTML = era.filter(p => era.indexOf(p) < max || ora.indexOf(p) < max).map(p => { const g = S.g[p], x = posto(Math.min(max, era.indexOf(p))); return `<div class="rg" data-p="${esc(p)}" style="width:${due ? 7.25 : 13}rem;left:${x.l}rem;top:${era.indexOf(p) < max ? x.t : 7.2}rem"><b></b>${av(g)}<span class="no">${esc(g.n)}</span><em>${g.dp ? '+' + num(g.dp) : ''}</em><i>${num(g.prima || 0)}</i></div>`; }).join('');
  setTimeout(() => tutti('.rg').forEach(e => { const p = e.dataset.p, i = ora.indexOf(p), g = S.g[p]; if (!g) return; const x = posto(i); e.style.left = x.l + 'rem'; e.style.top = i < max ? x.t + 'rem' : '7.2rem'; e.className = 'rg' + (i ? '' : ' prima'); e.firstChild.textContent = i + 1; e.lastChild.textContent = num(g.p); }), T(900));
  rSquadre();
}
function rSquadre() {
  const Q = $('#squadre'); Q.hidden = !S.cfg.sq; if (!S.cfg.sq) return; const m = [media(1), media(2)], M = Math.max(1, m[0], m[1]);
  Q.innerHTML = [1, 2].map(s => `<div class="sqb"><i style="width:${m[s - 1] / M * 100}%;background:${s === 1 ? '#1b5fc1' : '#b98500'}"></i><span>${SQUADRE[s]}</span><b>${num(m[s - 1])} a testa</b></div>`).join('');
}
function rPodio() {
  const o = ordine('p'), G = $('#gradini'), dove = [[3.15, 4.3], [.05, 3.2], [6.25, 2.35]];
  $('#podio').className = S.passo ? '' : 'zero';
  if (S.passo === 0) { G.innerHTML = ''; $('#finale').innerHTML = '<h2>E adesso, il podio</h2>'; return; }
  o.slice(0, 3).forEach((p, i) => {
    const visibile = S.passo >= 3 - i; let e = $('.gr.p' + (i + 1)); const g = S.g[p];
    if (!e) { e = document.createElement('div'); e.className = 'gr p' + (i + 1); e.style.left = dove[i][0] + 'rem'; e.innerHTML = `${i ? '' : `<div class="cor">${IC.corona}</div>`}${av(g)}<h3>${esc(g.n)}</h3><div class="bl" style="height:${dove[i][1]}rem"><b class="disco">${i + 1}</b><p>${num(g.p)} punti</p></div>`; G.appendChild(e); }
    if (visibile) setTimeout(() => e.classList.add('su'), 60);
  });
  if (S.passo === 3) $('#finale').innerHTML = `<h2>Ha vinto ${esc(S.g[o[0]].n)}!</h2>`;
  if (S.passo < 4) return;
  const ris = o.filter(p => S.g[p].ok), rapido = ris.slice().sort((a, b) => S.g[a].ms / S.g[a].ok - S.g[b].ms / S.g[b].ok)[0], serie = o.slice().sort((a, b) => S.g[b].best - S.g[a].best)[0], preciso = o.slice().sort((a, b) => S.g[b].ok - S.g[a].ok)[0], m = [media(1), media(2)];
  const pr = [];
  if (S.cfg.sq) pr.push([m[0] === m[1] ? 'Pareggio tra cugini e zii' : 'Vincono ' + (m[0] > m[1] ? 'i cugini' : 'gli zii'), `${num(Math.max(m[0], m[1]))} punti a testa contro ${num(Math.min(m[0], m[1]))}`]);
  if (preciso) pr.push(['Risposte giuste', `${esc(S.g[preciso].n)}, ${S.g[preciso].ok} su ${S.k + 1}`]);
  if (rapido) pr.push(['Dito più veloce', `${esc(S.g[rapido].n)}, ${(S.g[rapido].ms * veloce / S.g[rapido].ok / 1000).toFixed(1).replace('.', ',')} secondi in media`]);
  if (serie && S.g[serie].best > 2) pr.push(['Serie più lunga', `${esc(S.g[serie].n)}, ${S.g[serie].best} di fila`]);
  const resto = o.slice(3, S.cfg.sq ? 8 : 10);
  $('#finale').innerHTML = `<h2>${resto.length ? 'E poi' : 'Che partita'}</h2><ol>${resto.map((p, i) => `<li style="animation-delay:${i * .1}s"><b>${i + 4}</b>${av(S.g[p])}${esc(S.g[p].n)}<i>${num(S.g[p].p)}</i></li>`).join('')}</ol>${pr.map(x => `<div class="pr"><span><b>${x[0]}</b>${x[1]}</span></div>`).join('')}<button class="oro" id="ancora">Nuova partita</button>`;
  $('#ancora').onclick = ancora; $('#ancora').focus();
}
function vola(f, n) { const e = document.createElement('div'); e.className = 'vola'; e.style.left = 1 + Math.random() * 13 + 'rem'; e.innerHTML = im(f) + esc(n); $('#volano').appendChild(e); setTimeout(() => $('#volano').removeChild(e), 3000); }
function coriandoli() { const C = $('#coriandoli'), col = ['#ffd24a', '#fffdf8', '#1b5fc1', '#157a41', '#ff8b98']; C.innerHTML = ''; for (let i = 0; i < 80; i++) { const e = document.createElement('i'); e.style.cssText = `left:${Math.random() * 100}%;background:${col[i % 5]};animation-duration:${2.8 + Math.random() * 3}s;animation-delay:${Math.random() * 1.8}s`; C.appendChild(e); } setTimeout(() => { C.innerHTML = ''; }, 8500); }

/* ---------- comandi sullo schermo ---------- */
function scala() { document.documentElement.style.fontSize = Math.min(innerWidth / 16, innerHeight / 9) + 'px'; }
addEventListener('resize', scala); scala();
const pieno = () => { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; try { const p = f && f.call(d); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
const sveglio = () => { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.fase !== 'avvio') { sveglio(); if (A.ctx && !S.pausa && A.ctx.resume) A.ctx.resume(); } });
function collega() { if (!filo) filo = rete(BASE + S.stanza + '/p', ricevi, n => { $('#filo').hidden = n > 0; if (n) manda(); }); $('#filo').hidden = filo.attivi() > 0; }
$('#crea').onclick = () => { accendi(); if (!/[?&]finestra/.test(location.search)) pieno(); sveglio(); if (S.fase === 'avvio') S = Object.assign(nuovo(), { cfg: S.cfg }); collega(); fase('sala', 0); attesa(); };
$('#via').onclick = comincia; $('#suono').onclick = muto; $('#suono').innerHTML = IC.suono; $('#intero').innerHTML = IC.schermo;
$('#intero').onclick = () => { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else pieno(); };
$('#opzioni').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'cat') { const k = [''].concat(Object.keys(CAT)); comando('cfg', { k: 'cat', v: k[(k.indexOf(S.cfg.cat) + 1) % k.length] }); } else comando('cfg', { k: b.dataset.k, v: b.dataset.v }); };
$('#pausa').onclick = pausa;
addEventListener('keydown', e => {
  const c = e.keyCode, D = { 37: [-1, 0], 39: [1, 0], 38: [0, -1], 40: [0, 1] }[c];
  if (c === 77) return muto(); if (c === 80 || c === 19 || c === 415) return pausa();
  if ((c === 32 || c === 34) && /^(pronti|domanda|svela|classifica)$/.test(S.fase) && document.activeElement === document.body) { e.preventDefault(); return avanti(); }
  if (!D) return;
  const b = tutti('button').filter(x => x.offsetParent && !x.disabled), a = document.activeElement; if (!b.length) return; e.preventDefault();
  if (b.indexOf(a) < 0) return b[0].focus();
  const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let v = null, m = 1e9;
  b.forEach(x => { if (x === a) return; const q = x.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, l = dx * D[0] + dy * D[1]; if (l < 5) return; const d = l + 2.4 * (Math.abs(dx * D[1]) + Math.abs(dy * D[0])); if (d < m) { m = d; v = x; } }); if (v) v.focus();
});

$('#logo').innerHTML = 'QUIZZONE'.split('').map((c, i) => `<span class="disco" style="animation-delay:${(7 - i) * .09}s">${c}</span>`).join('');
const posti = [[.7, .6], [3, .35], [5.3, .75], [9.3, .55], [11.7, .3], [13.9, .8], [.45, 5.6], [2.6, 7.2], [12.2, 7.1], [14.3, 5.5]];
$('#decori').innerHTML = DECORI.map((f, i) => `<img src="img/e/${f}.webp" alt="" style="left:${posti[i][0]}rem;top:${posti[i][1]}rem;animation-delay:${.7 + i * .07}s,${-i * .8}s">`).join('');
if (Math.min(innerWidth, innerHeight) < 560 && matchMedia('(pointer:coarse)').matches && !/[?&]tv/.test(location.search)) $('#piccolo').hidden = false;
$('#usatv').onclick = () => { $('#piccolo').hidden = true; };
$('#crea').focus();
Promise.all([caricaDomande(), fetch('img/italia.json').then(r => r.json()).then(j => { italia = j; })]).then(() => {
  let v = null; try { v = JSON.parse(localStorage.getItem('qz-tv')); } catch (e) {}
  if (v && v.v === 1 && v.fase !== 'avvio' && v.ord.length && v.dom.every(x => DOM[x.id]) && Date.now() - Math.max(v.inizio, v.fine) < 45 * 60000) { // ricaricata a metà: si riprende da qui
    const adesso = Date.now(), c = document.createElement('button'); c.id = 'riprendi'; c.className = 'oro'; c.textContent = 'Riprendi la partita ' + v.stanza; c.style.cssText = 'position:absolute;left:5.3rem;top:7.3rem;width:5.4rem;height:.8rem;font-size:.34rem'; $('#nota').hidden = true; $('#avvio').appendChild(c); c.focus();
    c.onclick = () => { S = Object.assign(nuovo(), v); S.avvio = 0; S.ord.forEach(p => { S.g[p].visto = Date.now(); }); accendi(); pieno(); sveglio(); collega(); if (S.fase === 'sala') { fase('sala', 0); attesa(); } else { const r = v.pausa ? v.resta : Math.max(4000, Math.min(v.dur, v.fine - Math.max(v.inizio, Math.min(adesso, v.fine)))); S.dur = v.dur; S.fine = v.fine ? Date.now() + r : 0; S.inizio = S.fine - S.dur; S.pausa = 0; disegna(); manda(); } };
  }
}).catch(() => { $('#nota').textContent = 'Non riesco a caricare le domande: controlla la connessione e ricarica la pagina.'; });
window.__qz = () => S; // per i collaudi
