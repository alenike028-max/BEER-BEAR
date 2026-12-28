# BEER BEAR

Orsi ciccioni svaligiano bar, birrerie e magazzini infestati. Co-op horror comico per 1-4 giocatori, nel browser del PC.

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

## Mettere online

1. Apri [Render](https://render.com/deploy?repo=https://github.com/alenike028-max/BEER-BEAR) e accedi con GitHub.
2. Conferma: `render.yaml` contiene già tutta la configurazione, con il piano gratuito.
3. A fine installazione Render ti dà un indirizzo `https://...onrender.com`: mandalo agli amici.

Sul piano gratuito il server si addormenta dopo 15 minuti senza giocatori e ci mette circa un minuto a svegliarsi. Le partite in corso si perdono se il server si riavvia.
Va bene anche qualsiasi altro hosting con Node e WebSocket: installazione `npm ci && npm run build`, avvio `npm run serve`, porta dalla variabile `PORT`.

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
| H | clacson vicino al furgone: si parte, a quota raggiunta |
| M / P | microfono / pausa |

Il microfono funziona solo su `localhost` o su `https`. Al server del gioco arriva solo il volume. Le magie a voce si attivano dalla pausa e usano il riconoscimento del browser (Chrome si appoggia a Google).

## Codice

- `src/shared/`: regole, mappe e mostri, senza grafica né rete. Numeri di gioco in `constants.js`.
- `src/server/`: stanze e connessioni. `src/client/`: grafica, suoni, comandi.
- `npm test` esegue i test.
