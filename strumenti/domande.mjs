// Apre e chiude il pacchetto delle domande, che nel repo è codificato per non rovinare il gioco a chi curiosa.
//   node strumenti/domande.mjs apri domande.json            scrive le domande in chiaro (non caricarle su GitHub)
//   node strumenti/domande.mjs chiudi domande.json [altri]  controlla, copia le immagini delle emoji e riscrive dati/domande.txt
// Per chiudere serve la raccolta di emoji 3D: npm i -D @lobehub/fluent-emoji-3d (oppure EMOJI=/percorso/assets)
import fs from 'fs';
const [, , cosa, ...file] = process.argv, P = 'dati/domande.txt', X = b => Buffer.from(b.map(x => x ^ 42));
const emo = q => q.img.t === 'emoji' || q.img.t === 'zoom' || q.img.t === 'ombra';
if (cosa === 'apri') { fs.writeFileSync(file[0], '[\n' + JSON.parse(X(Buffer.from(fs.readFileSync(P, 'utf8'), 'base64')).toString()).map(q => JSON.stringify(q)).join(',\n') + '\n]'); process.exit(); }
const A = process.env.EMOJI || 'node_modules/@lobehub/fluent-emoji-3d/assets', ci = new Set(fs.readdirSync(A)), seg = new Intl.Segmenter('it', { granularity: 'grapheme' });
const nome = ch => { const c = [...ch].map(x => x.codePointAt(0).toString(16).padStart(4, '0')), n = c.filter(x => x !== 'fe0f'); const v = [c.join('-'), n.join('-'), n[0] + '-fe0f' + (n.length > 1 ? '-' + n.slice(1).join('-') : ''), n.join('-') + '-fe0f'].find(x => ci.has(x + '.webp')); if (!v) throw Error('emoji che manca: ' + ch); return v; };
const lista = s => [...seg.segment(s)].map(x => x.segment).filter(x => x.trim()).map(nome);
const usa = new Set(), tieni = l => (l.forEach(f => usa.add(f)), l);
const AVATAR = tieni(lista('🦊🐼🐸🐯🦁🐵🐨🐷🐙🦄🐲🦖🐧🦉🐝🐢🦈🐬🦋🐞🐰🐻🐺🦝🐮🐔🎅🤶⛄🧙👻🤖👽🤠🦸🥷')), REAZIONI = tieni(lista('😂👏😱🔥❤️')), DECORI = tieni(lista('🎄⚽🎬🍕🌍🎁🦊🎤🧠🏆'));
const CAT = { geografia: ['Geografia', '🌍'], storia: ['Storia', '🏛️'], scienza: ['Scienza', '🔬'], natura: ['Natura', '🦊'], spettacolo: ['Spettacolo', '🎬'], sport: ['Sport', '⚽'], arte: ['Arte e parole', '🎨'], cucina: ['Cucina', '🍝'], natale: ['Feste', '🎄'], testa: ['Rompicapo', '🧠'] };
for (const k in CAT) CAT[k] = { n: CAT[k][0], e: tieni([nome(CAT[k][1])])[0] };
fs.writeFileSync('src/generato.js', `// Scritto da strumenti/domande.mjs\nexport const AVATAR = ${JSON.stringify(AVATAR)};\nexport const REAZIONI = ${JSON.stringify(REAZIONI)};\nexport const DECORI = ${JSON.stringify(DECORI)};\nexport const CAT = ${JSON.stringify(CAT)};\n`);
const foto = fs.existsSync(process.env.FOTO || '-') ? JSON.parse(fs.readFileSync(process.env.FOTO, 'utf8')) : null, ids = new Set(); let saltate = 0;
const out = file.flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8'))).filter(q => {
  if (ids.has(q.id)) throw Error('id doppio ' + q.id); ids.add(q.id);
  if (typeof q.img === 'string') { const i = q.img.indexOf(':'), t = q.img.slice(0, i), v = q.img.slice(i + 1); q.img = /^(emoji|zoom|ombra)$/.test(t) ? { t, f: lista(v) } : { t, v }; }
  if (emo(q)) tieni(q.img.f);
  if (q.img.t === 'wiki' && !q.img.u) { const x = foto && foto[q.img.v]; if (!x) { saltate++; return false; } q.img = { t: 'wiki', v: q.img.v, u: x.u, c: x.c }; }
  return true;
});
fs.mkdirSync('img/e', { recursive: true }); for (const f of fs.readdirSync('img/e')) if (!usa.has(f.slice(0, -5))) fs.unlinkSync('img/e/' + f);
for (const f of usa) fs.copyFileSync(`${A}/${f}.webp`, `img/e/${f}.webp`);
fs.copyFileSync(`${A}/1f3c6.webp`, 'img/icona.webp');
fs.writeFileSync(P, X(Buffer.from(JSON.stringify(out))).toString('base64'));
console.log('domande', out.length, 'emoji', usa.size, 'foto senza indirizzo saltate', saltate);
