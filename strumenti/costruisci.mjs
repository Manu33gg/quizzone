// npm run costruisci: unisce il codice in js/ e aggiorna il numero di versione nelle pagine
import { buildSync } from 'esbuild'; import fs from 'fs'; import crypto from 'crypto';
buildSync({ entryPoints: ['src/tv.js', 'src/tel.js'], outdir: 'js', bundle: true, minify: true, format: 'iife', target: 'es2016', charset: 'utf8', legalComments: 'none' });
const v = crypto.createHash('md5').update(['js/tv.js', 'js/tel.js', 'tv.css', 'g/tel.css'].map(f => fs.readFileSync(f)).join('')).digest('hex').slice(0, 8);
for (const f of ['index.html', 'g/index.html']) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\?v=[\w]+/g, '?v=' + v));
console.log('versione', v, fs.statSync('js/tv.js').size, fs.statSync('js/tel.js').size);
