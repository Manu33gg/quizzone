// Collegamento tra TV e telefoni. Ogni messaggio passa da più postini pubblici MQTT insieme:
// se uno è lento o spento arriva dagli altri, e i doppioni si scartano.
const enc = new TextEncoder(), dec = new TextDecoder();
const casa = /^(127\.|localhost)/.test(location.hostname) && !/[?&]vero/.test(location.search);
const POSTINI = casa ? [['ws://127.0.0.1:9001']] : [ // indirizzo, nome, parola d'ordine (pubblici, dati da chi li offre)
  ['wss://broker.hivemq.com:8884/mqtt'],
  ['wss://broker.emqx.io:8084/mqtt'],
  ['wss://public.cloud.shiftr.io', 'public', 'public'],
];

export function caso(n, a = 'abcdefghijkmnpqrstuvwxyz23456789') {
  const b = crypto.getRandomValues(new Uint8Array(n)); let s = '';
  for (let i = 0; i < n; i++) s += a[b[i] % a.length];
  return s;
}
function pacco(tipo, ...parti) {
  let n = 0; parti.forEach(p => { n += p.length; });
  const h = [tipo]; let m = n;
  do { let d = m % 128; m = Math.floor(m / 128); if (m) d |= 128; h.push(d); } while (m);
  const o = new Uint8Array(h.length + n); o.set(h);
  let i = h.length; parti.forEach(p => { o.set(p, i); i += p.length; });
  return o;
}
function testo(s) {
  const b = enc.encode(s), o = new Uint8Array(b.length + 2);
  o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o;
}

export function rete(ascolta, arriva, cambia) {
  const visti = [], fili = [];
  const attivi = () => fili.filter(c => c.ok).length;
  const avvisa = () => { if (cambia) cambia(attivi()); };
  function apri(k) {
    const c = fili[k] || (fili[k] = { prove: 0 });
    clearTimeout(c.ri);
    if (c.ws) { const v = c.ws; c.ws = null; v.onclose = null; try { v.close(); } catch (e) {} }
    c.ok = false; c.ping = c.pong = 0;
    let ws, buf = new Uint8Array(0);
    const cade = () => {
      if (c.ws !== ws) return;
      const era = c.ok; c.ok = false; c.ws = null; if (era) avvisa();
      c.ri = setTimeout(() => apri(k), Math.min(9000, 600 * Math.pow(1.7, c.prove++)) + Math.random() * 400);
    };
    try { ws = new WebSocket(POSTINI[k][0], 'mqtt'); } catch (e) { return; }
    c.ws = ws; ws.binaryType = 'arraybuffer';
    ws.onopen = () => { const [, u, p] = POSTINI[k]; ws.send(pacco(0x10, testo('MQTT'), [4, u ? 0xC2 : 2, 0, 60], testo('qz' + caso(16)), ...(u ? [testo(u), testo(p)] : []))); };
    ws.onclose = cade;
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
    setTimeout(() => { if (c.ws === ws && !c.ok) { try { ws.close(); } catch (e) {} cade(); } }, 9000);
    ws.onmessage = ev => {
      const n = new Uint8Array(ev.data), b = new Uint8Array(buf.length + n.length);
      b.set(buf); b.set(n, buf.length); buf = b;
      for (;;) {
        if (buf.length < 2) return;
        let l = 0, m = 1, i = 1, d;
        do { if (i >= buf.length) return; d = buf[i++]; l += (d & 127) * m; m *= 128; } while (d & 128);
        if (buf.length < i + l) return;
        const t = buf[0] >> 4, qos = (buf[0] >> 1) & 3, p = buf.slice(i, i + l); buf = buf.slice(i + l);
        if (t === 2) { if (p[1] === 0) ws.send(pacco(0x82, [0, 1], testo(ascolta), [0])); else ws.close(); }
        else if (t === 9) { c.ok = true; c.prove = 0; avvisa(); }
        else if (t === 13) c.pong = Date.now();
        else if (t === 3) {
          const j = 2 + (p[0] << 8 | p[1]) + (qos ? 2 : 0); let o;
          try { o = JSON.parse(dec.decode(p.subarray(j))); } catch (e) { continue; }
          if (!o || typeof o !== 'object' || visti.indexOf(o.i) >= 0) continue;
          visti.push(o.i); if (visti.length > 600) visti.splice(0, 300);
          arriva(o);
        }
      }
    };
  }
  POSTINI.forEach((_, k) => apri(k));
  const batti = c => { c.ping = Date.now(); try { c.ws.send(pacco(0xC0)); } catch (e) {} };
  setInterval(() => fili.forEach((c, k) => { if (!c.ok) return; if (c.ping && c.pong < c.ping) apri(k); else batti(c); }), 15000);
  function sveglia() { // dopo lo schermo spento i fili sembrano aperti ma sono morti
    fili.forEach((c, k) => { if (!c.ok) { c.prove = 0; apri(k); } else { batti(c); const w = c.ws, p = c.ping; setTimeout(() => { if (c.ws === w && c.pong < p) apri(k); }, 2500); } });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sveglia(); });
  addEventListener('online', sveglia);
  return {
    attivi,
    manda(argomento, o) {
      o.i = caso(9); const b = pacco(0x30, testo(argomento), enc.encode(JSON.stringify(o))); let n = 0;
      fili.forEach(c => { if (c.ok && c.ws && c.ws.readyState === 1) { c.ws.send(b); n++; } });
      return n;
    },
  };
}
