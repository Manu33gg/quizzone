// npm run prova: partita finta con un postino locale, una TV e alcuni telefoni. Le foto finiscono in prova-*.png
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { WebSocketServer, createWebSocketStream } from 'ws'; import { Aedes } from 'aedes';
const { chromium } = createRequire(import.meta.url)('playwright'), N = +(process.argv[2] || 5), DOMANDE = +(process.argv[3] || 10), CART = process.env.CART || '.', lento = process.argv[4] === 'lento';
const postino = await Aedes.createBroker(), ws = new WebSocketServer({ port: 9001, handleProtocols: () => 'mqtt' }); ws.on('connection', (s, r) => postino.handle(createWebSocketStream(s), r));
const tipi = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', json: 'application/json', mp3: 'audio/mpeg', woff2: 'font/woff2', txt: 'text/plain' };
const web = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; const p = path.join(process.cwd(), f); if (!p.startsWith(process.cwd()) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipi[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(8123);
const errori = [], b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), spia = (p, n) => { p.on('pageerror', e => errori.push(n + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errori.push(n + ': ' + m.text() + ' ' + (m.location().url || '')); }); };
const tvc = await b.newContext({ viewport: { width: 1280, height: 720 } }), tv = await tvc.newPage(); spia(tv, 'tv');
const foto = (p, n) => p.screenshot({ path: `${CART}/prova-${n}.png` }), dorme = t => new Promise(r => setTimeout(r, t));
await tv.goto('http://127.0.0.1:8123/?finestra' + (lento ? '' : '&veloce')); await dorme(2200); await foto(tv, 'tv1-avvio'); await tv.click('#crea'); await dorme(700);
const stanza = await tv.evaluate(() => __qz().stanza), nomi = ['Manu', 'Zia Carla', 'Marco', 'Giulia', 'Zio Pino', 'Sofia', 'Luca', 'Nonna Rosa', 'Andrea', 'Elena', 'Paolo', 'Chiara', 'Dario', 'Marta', 'Fabio'], tel = [];
for (let i = 0; i < N; i++) {
  const c = await b.newContext({ viewport: i % 2 ? { width: 360, height: 640 } : { width: 412, height: 892 }, hasTouch: true, isMobile: true }), p = await c.newPage(); spia(p, 'tel' + i);
  await p.goto('http://127.0.0.1:8123/g/#' + stanza); await p.waitForSelector('#nome'); await p.fill('#nome', nomi[i]); if (i === 1) await foto(p, 'tel1-nome'); await p.click('.oro'); const ti = Date.now(); try { await p.waitForSelector('.gr:has-text("sei dentro")', { timeout: 15000 }); } catch (e) { console.log('NON ENTRA', i, nomi[i], JSON.stringify(await p.evaluate(() => { const x = __io(); return { io: x.io, fili: x.fili, ha: x.st && x.st.p.map(g => g[1]), testo: document.querySelector('#app').innerText.slice(0, 90) }; })), JSON.stringify(await tv.evaluate(() => ({ f: __qz().fase, ord: __qz().ord.map(q => __qz().g[q].n) })))); process.exit(2); } if (Date.now() - ti > 2500) console.log('lento a entrare', nomi[i], Date.now() - ti); tel.push(p);
}
await tel[0].click('[data-k=sq][data-v="1"]'); await tel[0].click(`[data-k=n][data-v="${[10, 20, 30].includes(DOMANDE) ? DOMANDE : 10}"]`); await dorme(500); await tel[1].click('[data-m="1"]'); await dorme(400); await foto(tv, 'tv2-sala'); await foto(tel[0], 'tel2-capitano'); await foto(tel[1], 'tel3-dentro');
if (process.env.IDS) await tv.evaluate(ids => { window.__ids = ids; }, process.env.IDS.split(','));
await tel[0].click('#via'); const visti = {}; let ult = '', t0 = Date.now(), n = 0;
for (;;) {
  const s = await tv.evaluate(() => { const S = __qz(); return { f: S.fase, k: S.k, passo: S.passo, n: S.ord.length, cat: document.querySelector('#gioco').className }; });
  const ch = s.f + s.k + s.passo; if (ch !== ult) {
    ult = ch;
    if (s.f === 'domanda') {
      n++; await dorme(lento ? 900 : 260); const tipo = s.cat.split(' ')[1]; if (!visti[tipo] || n < 4) { await foto(tv, `tv3-domanda${s.k}-${tipo}`); await foto(tel[1], `tel4-${tipo}${s.k}`); }
      await Promise.all(tel.map(async (p, i) => { if (i === 2 && s.k % 4 === 1) return; await dorme(i * (lento ? 260 : 60)); try { if (await p.locator('#r').count()) await p.locator('.inv').click({ timeout: 900 }); else { const t = p.locator('.t'), c = await t.count(); await t.nth((s.k + i * i) % c).click({ timeout: 900 }); } } catch (e) {} }));
      if (n < 2) await foto(tel[0], 'tel5-inviata');
    } else if (s.f === 'svela') { const tipo = s.cat.split(' ')[1]; await dorme(lento ? 900 : 330); if (!visti[tipo] || n < 4) { await foto(tv, `tv4-svela${s.k}-${tipo}`); await foto(tel[1], `tel6-esito${s.k}`); } visti[tipo] = 1; }
    else if (s.f === 'classifica' && (s.k === 0 || s.k === 3)) { await dorme(lento ? 2400 : 560); await foto(tv, `tv5-classifica${s.k}`); await foto(tel[1], 'tel7-classifica'); }
    else if (s.f === 'podio') { await dorme(s.passo === 4 ? 1500 : 500); await foto(tv, 'tv6-podio' + s.passo); if (s.passo === 4) { await foto(tel[0], 'tel8-fine'); break; } }
    if (s.k === 2 && s.f === 'svela') { await tel[3 % N].reload(); }
  }
  if (Date.now() - t0 > 400000) { errori.push('troppo tempo: ' + JSON.stringify(s)); break; }
  await dorme(40);
}
const fin = await tv.evaluate(() => { const S = __qz(); return S.ord.map(p => S.g[p].n + ' ' + S.g[p].p + ' giuste ' + S.g[p].ok + ' squadra ' + S.g[p].s); });
await tv.click('#ancora'); await dorme(600); const dopo = await tv.evaluate(() => __qz().fase + ' ' + __qz().ord.length); const di = await tel[1].evaluate(() => document.querySelector('#app').innerText.slice(0, 60));
console.log('domande', n, 'tipi', Object.keys(visti).join(' '), '| secondi', Math.round((Date.now() - t0) / 1000), '\n' + fin.join('\n'), '\ndopo:', dopo, '|', di.replace(/\n/g, ' ')); console.log('ERRORI', errori.length ? errori.slice(0, 12).join('\n') : 'nessuno');
await b.close(); web.close(); process.exit(errori.length ? 1 : 0);
