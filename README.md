# BEER BEAR

Orsi ciccioni svaligiano bar, birrerie e magazzini infestati. Co-op horror comico per 1-4 giocatori, nel browser di PC e telefono, anche con il controller.

La sfida del giorno è una partita da soli con la stessa mappa per tutti (`src/shared/daily.js`): cambia a mezzanotte, ora italiana, e la domenica c'è un boss. I punti arrivano dal browser e il server li limita, quindi la classifica non è a prova di imbroglioni. I comandi di telefono e controller stanno in `src/client/input.js`.

Ogni quinta notte c'è un boss: Re della Spina (5), Capitan Sbornia (10), DJ Doppio Malto (15), poi si ricomincia con boss più robusti. I locali sono sei: bar, birreria, magazzino, discoteca, castello e nave. In lobby il capo può partire direttamente dalla notte 5, 10 o 15: è una partita di prova, fuori classifica. Le regole dei boss sono in `src/shared/boss.js`, l'aspetto in `src/client/bosses.js`.

Caricate sul furgone abbastanza birra e abbastanza bottino entro 12 minuti. La birra si può anche bere: cura, ma più bevi più sbandi, singhiozzi e ti ribalti.

## Giocare

Serve [Node.js](https://nodejs.org) 20 o più recente.

```bash
npm install
```

```bash
npm start
```

Apri `http://localhost:3000`, crea una squadra e passa il codice di 4 lettere agli amici.
Così funziona solo sul tuo computer. Per giocare da case diverse mettilo online.
Per provare anche gli account senza installare un database: `DEV_DB=1 npm start` (i dati spariscono quando lo chiudi).

### Obiettivi e amici

Le **prese** dei mostri (`src/shared/grip.js`) sono decise dal server: chi trascina, solleva, ingoia o lancia, e per quanto. `src/client/held.js` muove la telecamera di chi è preso. L'**acustica** (eco del locale, muri che attutiscono, voci in 3D) è in `src/client/space.js`.

La **musica** (`src/client/score.js`) è generata al momento: `mood` legge la partita, `layers` decide quali strati suonano.

La **foto di fine notte** (`src/client/photo.js`) si scatta nel browser di ognuno e non viene mandata a nessun server.

I **clienti fantasma** stanno in `src/shared/guests.js` (regole) e `src/client/patrons.js` (aspetto): solo nelle notti normali, mai nella guida o nelle modalità di squadra.

Il **furgone** (colore, adesivi, tetto, clacson) è parte dell'aspetto dell'orso: elenchi in `src/shared/looks.js`, disegno in `src/client/props.js`. In squadra si usa quello del capo, mentre il clacson è di chi lo suona.

La **stanza segreta** (`src/shared/secret.js`) c'è dalla seconda notte: il livello la isola dietro una bottigliera finta e il bottino compare solo quando la si sfonda.

Le **birre speciali** (Gigante, Raggi X, Storta) stanno in `src/shared/brews.js`: un effetto alla volta, si bevono o si lanciano.

Chi non ha mai giocato trova nella home la **Prima notte guidata**: 12 passi in un locale fisso, senza orologio né sconfitta. Passi e testi stanno in `src/shared/guide.js`. Si ripete da "Come si gioca".

Quattordici obiettivi sbloccano pezzi di guardaroba: le regole sono in `src/shared/goals.js` e valgono sia nel browser sia sul server. I progressi arrivano dal browser di chi gioca, quindi servono solo per l'aspetto.

La lista amici (`src/api/friends.js`, `src/client/social.js`) richiede un account. Solo chi ha accettato la richiesta vede se l'altro è in linea. Gli inviti durano 3 minuti.

### Modalità di squadra

Il capo le sceglie in lobby. Non contano per la classifica.

- **Orso traditore** (3 o 4 orsi): uno, in segreto, deve far fallire la notte. Con G fa sparire un pezzo dal furgone (ogni 60 secondi) o provoca un guaio. Due volte il gioco si ferma e si vota.
- **Due furgoni** (2-4): Rossi contro Blu, un euro vale 1 punto e un litro 10. Si può rubare dal furgone avversario.
- **Rissa da bar** (2-4): niente mostri, un cerchio che si stringe, vince l'ultimo in piedi.

Le regole sono in `src/shared/modes.js`, la grafica in `src/client/versus.js`. Il ruolo del traditore viaggia solo verso di lui: nello stato comune non c'è. Lo conosce però il browser di chi crea la squadra, che fa girare la partita.

## Mettere online su Vercel

1. Su [Vercel](https://vercel.com/new) accedi con GitHub e importa questo repository. Non serve cambiare nulla: `vercel.json` contiene già la configurazione.
2. Nel progetto apri **Storage**, crea un database Postgres (per esempio **Neon**) e collegalo al progetto. Vercel aggiunge da sé la variabile `DATABASE_URL`.
3. Da **Deployments** ripubblica l'ultima versione, così il gioco vede il database. Le tabelle si creano da sole al primo uso.

Senza database si gioca solo in solitaria: account, classifica e squadre ne hanno bisogno.

Le partite in squadra girano sul computer di chi crea la squadra e gli altri si collegano direttamente al suo browser (WebRTC). Per questo:

- se il capo squadra esce, la partita finisce;
- i browser della squadra vedono l'uno l'indirizzo IP dell'altro;
- alcune reti aziendali, scolastiche o mobili bloccano il collegamento diretto. Si risolve con un server TURN nella variabile `ICE_SERVERS` (lista JSON di `{urls, username, credential}`), oppure con un server di gioco dedicato.

**Server dedicato (facoltativo).** `render.yaml` è pronto per [Render](https://render.com/deploy?repo=https://github.com/alenike028-max/BEER-BEAR). Metti poi il suo indirizzo nella variabile `GAME_SERVER` su Vercel e le partite passeranno da lì.

## Account e dati

Si gioca anche senza account. Con l'account livello, orso e record ti seguono su ogni computer. Si salvano nome utente, password cifrata in modo irreversibile (scrypt), aspetto dell'orso, statistiche, obiettivi, lista amici e ultimo momento in linea: niente email. Chi dimentica la password rientra con il codice di recupero dato all'iscrizione. L'account si cancella dal profilo.

I punti li manda il browser: la classifica è per divertimento, non a prova di trucchi.

`npm run build` crea anche `dist/beer-bear-solo.html`: un file unico con la partita in solitaria, da aprire con un doppio clic.

## Comandi

| Tasto | Azione |
|---|---|
| WASD, mouse | muoviti e guarda |
| Shift / C | corri (rumoroso) / punta di zampe (silenzioso) |
| E | prendi o posa |
| Clic | lancia; a mani vuote, panciata |
| Q | bevi |
| 1 o "LUCE" | abbaglia gnomo e procione |
| 2 o "SPINGI" | butta via tutto |
| F | fiuta la scia fino al furgone |
| R | usa: spruzza l'estintore, agita la birra, sali o scarica dal carrello |
| Tab | mappa grande |
| V o clic centrale | segnala un punto alla squadra |
| 3-6 | saluta, balla, brinda, tamburo di pancia |
| H | clacson vicino al furgone: si parte, a quota raggiunta |
| M / P | microfono / pausa |

Il microfono funziona solo su `localhost` o su `https`. La voce di prossimità va diretta da un browser all'altro (WebRTC), non passa dal server e non viene registrata: si sente fino a 20 metri, ovattata dai muri, deformata dalla sbornia, con l'eco per i fantasmi. Dalla pausa si può silenziare un compagno. Se una rete blocca il collegamento diretto, serve un server TURN in `ICE_SERVERS`. Le magie a voce si attivano dalla pausa e usano il riconoscimento del browser (Chrome si appoggia a Google).

## Codice

- `src/shared/`: regole, mappe e mostri, senza grafica né rete. Numeri di gioco in `constants.js`.
- `src/api/` e `api/`: account, classifica e squadre su Postgres (funzione Vercel).
- `src/server/`: stanze e connessioni. `src/client/`: grafica, suoni, comandi.
- `npm test` esegue i test.

## Modelli e materiali

Arredi, oggetti, muri, pavimenti e tessuti vengono da [Poly Haven](https://polyhaven.com) (CC0). I corpi umani di mostri, boss e clienti partono da [MakeHuman](https://github.com/makehumancommunity/makehuman) (dati CC0). Orso, procione e testa di cinghiale sono scolpiti qui.

- `blender/modelli.py` e `blender/comprimi.mjs`: arredi e oggetti in `src/assets/modelli.glb`.
- `blender/materiali.py`: superfici in `src/assets/mat`.
- `blender/corpi.py`: corpi con pesi sugli snodi in `src/assets/corpi.bin`. `src/client/bodies.js` li mette addosso agli snodi, `src/client/brutes.js` muove i mostri. Se i file non arrivano, il gioco usa le forme di riserva.
