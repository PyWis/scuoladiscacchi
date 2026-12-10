# Scuola di scacchi

Una scacchiera nel browser per giocare in due sullo stesso dispositivo o contro il computer, con un **allenatore** che a ogni turno propone tre mosse anonime, A, B e C: una è la migliore, una è la seconda scelta, una è sbagliata. Si gioca la mossa che si ritiene giusta e l'allenatore rivela quale era, con la valutazione di ciascuna.

È un sito statico: niente server applicativo, niente account, niente dati inviati altrove.

## Funzioni

- **Regole complete**: arrocco, presa en passant, promozione a scelta, scacco matto e stallo.
- **Fine partita automatica** per materiale insufficiente, triplice ripetizione, regola delle 75 mosse e caduta della bandierina. Dopo 50 mosse senza catture né mosse di pedone, chi ha il tratto può **reclamare la patta** con il pulsante «½ Patta».
- **Orologio** bullet, blitz, rapid, classica o personalizzato, con incremento. Parte dopo la prima mossa del Bianco e si può mettere in pausa.
- **Due giocatori** sullo stesso dispositivo, con rotazione automatica della scacchiera, oppure **contro il computer**.
- **Livelli** per ciascun giocatore; l'allenatore usa il livello del più forte:

  | Livello | Motore | Elo indicativo |
  |---|---|---|
  | Silver 1–5 | motore integrato (`engine.js`), profondità 1–4 | ≈700–1500 |
  | Gold 1–7 | Stockfish a profondità limitata (2–14) | ≈1650–2750 |
  | Platinum | Stockfish alla massima forza | 3000+ |

  Contro il computer, ai livelli Silver e Gold la macchina gioca la seconda scelta nel 5% delle mosse e la mossa sbagliata in una mossa su mille, per sembrare meno meccanica. A Platinum gioca sempre la migliore.
- **Annulla** (anche con Ctrl/Cmd+Z), abbandono, patta d'accordo, **esportazione PGN**.
- Tema chiaro e scuro, utilizzabile da tastiera, adatto a schermi piccoli.

## Avvio

I Web Worker (motore Silver e Stockfish) non funzionano aprendo `index.html` direttamente dal disco (`file://`), quindi serve un piccolo server locale:

```bash
python3 -m http.server 8000
```

Poi si apre <http://localhost:8000>. In alternativa va bene qualsiasi hosting statico (Hostinger, GitHub Pages, Netlify…): basta caricare tutti i file del repository mantenendo la struttura delle cartelle.

Se Stockfish non si carica, i livelli Gold e Platinum passano da soli al Silver 5 e lo segnalano.

## File

| File | Contenuto |
|---|---|
| `index.html` | interfaccia, orologio, allenatore e gestione della partita |
| `engine.js` | regole degli scacchi (generazione mosse, SAN, patte) e motore Silver (alpha-beta con quiescenza e riconoscimento delle ripetizioni) |
| `silver.js` | Web Worker che esegue il motore Silver senza bloccare la pagina |
| `stockfish-19-lite-single.js`, `.wasm` | Stockfish 19 compilato in WebAssembly ([stockfish.js](https://github.com/nmrugg/stockfish.js)) |
| `fonts/` | font Inter e Fraunces ospitati in locale |
| `tests/` | test automatici del motore |

## Sviluppo

Servono Node.js 18 o successivo; non ci sono dipendenze da installare.

```bash
npm test
```

I test controllano il generatore di mosse con il metodo *perft* sulle posizioni di riferimento di [chessprogramming.org](https://www.chessprogramming.org/Perft_Results), la notazione SAN, il riconoscimento del matto e delle ripetizioni.

Il codice è formattato con [Prettier](https://prettier.io) (configurazione in `.prettierrc`):

```bash
npm run format
```

## Privacy

La pagina non fa richieste a server esterni: i font sono ospitati insieme al sito, non ci sono cookie né statistiche. Le partite restano nel browser.

## Licenze

- Il progetto include **Stockfish**, distribuito con licenza GNU GPL v3; il testo completo è in [`COPYING`](COPYING) e il codice sorgente è disponibile su <https://github.com/nmrugg/stockfish.js> e <https://github.com/official-stockfish/Stockfish>. Per questo anche il progetto nel suo insieme è distribuito con licenza GPL v3 o successiva.
- I font **Inter** e **Fraunces** sono distribuiti con licenza SIL Open Font License 1.1 (`fonts/OFL-Inter.txt`, `fonts/OFL-Fraunces.txt`).
