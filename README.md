# Quizzone

Quiz di famiglia per TV e telefoni: la TV mostra le domande e suona, ogni telefono diventa una pulsantiera.

**Si gioca qui: https://manu33gg.github.io/quizzone/**

1. Apri il link sulla TV (browser della TV, PC collegato o schermo condiviso) e premi «Crea la partita».
2. Ognuno inquadra il QR con la fotocamera, sceglie nome e faccia.
3. Il primo che entra è il capitano: dal suo telefono sceglie quante domande, il tempo, le squadre e fa partire la partita.

Una risposta giusta vale da 1.000 a 400 punti, meno man mano che passa il tempo. I primi tre che indovinano prendono anche 300, 200 e 100 punti, chi ne azzecca di fila ha un premio in più e l'ultima domanda vale doppio.

Più di 700 domande: a scelta, vero o falso, stime, rebus di emoji, figure da indovinare, bandiere, sagome di Paesi e regioni, foto. Fino a 40 giocatori.

## Come funziona

Non c'è un server da tenere acceso: la pagina sta su GitHub Pages, la TV fa da regista e i messaggi con i telefoni passano da postini MQTT pubblici (più di uno insieme, così se uno è fermo si gioca lo stesso). Passano solo nome scelto, faccia e risposte; niente viene salvato fuori dalla TV e dai telefoni.

## Per chi ci mette le mani

- `src/` il codice, `npm install` e `npm run costruisci` per rifare `js/`
- `npm run prova` gioca una partita finta con una TV e cinque telefoni
- `strumenti/domande.mjs` apre e chiude il pacchetto delle domande, che è codificato per non rovinare il gioco a chi curiosa

## Crediti

Emoji 3D: Fluent Emoji di Microsoft (MIT). Bandiere: flag-icons (MIT). Mappe: Natural Earth e SVG Maps (CC BY 4.0). Strumenti musicali: campioni FluidR3 GM (CC BY 3.0), presi da midi-js-soundfonts; musiche originali o tradizionali di pubblico dominio. QR: qrcode-generator (MIT). Caratteri: Alfa Slab One e Rubik (OFL). Le foto vengono da Wikimedia Commons, con autore e licenza indicati sotto ogni risposta.
