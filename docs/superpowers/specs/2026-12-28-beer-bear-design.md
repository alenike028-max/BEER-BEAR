# BEER BEAR: design

## Intento
Gioco co-op horror comico nello spirito di R.E.P.O. (trasportare cose fragili) e YAPYAP (magie a voce).
Nomi, mostri e grafica sono originali. Per chi è: non ancora detto; assunzione: amici, via link.

## Deciso con il committente
- 1-4 giocatori, prima persona 3D, browser su PC, stanza con codice. **Protagonisti: orsi ciccioni.**
- Luoghi **molto grandi**: bar, birrerie, vecchi magazzini di alcolici infestati. Partite non corte.
- Obiettivo: caricare sul furgone **birra (litri)** e bottino (euro) fino alle quote, entro il tempo.
- Si può **bere la birra**: più bevi più sei ubriaco: cammini storto, fai casino, ti ribalti.
- Oggetti con peso e valore; le botte li rovinano; i grossi si portano in due.
- I mostri sentono il microfono. Parole-magia LUCE e SPINGI, sempre anche con un tasto.
- Tre mostri: cieco che segue i rumori; si muove solo se non guardato; ladro di oggetti.
- Morto = fantasmino dispettoso; rianimato riportando il suo peluche al furgone.
- Potenziamenti tra una notte e l'altra; le quote salgono. Mappe diverse ogni volta.

## Scelte mie (correggibili)
- 45x45 m, 25 stanze con saloni aperti, 12 minuti a notte. I luoghi ruotano notte per notte.
- Mostri: Mastro Birraio (cieco), Gnomo della Spina (se non lo guardi), Procione Sbronzo (ladro).
- Bere cura e consuma litri della quota. Oltre 30 si sbanda, oltre 55 singhiozzi rumorosi,
  oltre 75 ci si ribalta, a 100 si collassa. Il tasso scende da solo.
- Da soli: gli oggetti grossi si trascinano piano e c'è una vita di scorta per notte.

## Approcci
1. **Browser, Three.js + server Node (scelto):** si entra con un link; grafica più semplice.
2. Godot/Unity: meglio per Steam, ma va installato e i tempi sono molto più lunghi.
3. Peer-to-peer: niente server, ma connessioni inaffidabili tra reti diverse.

**Versione 2:** su richiesta il gioco va su Vercel, che ospita sito, account e database. Le partite in squadra
usano il peer-to-peer (il capo squadra ospita), con server dedicato e TURN facoltativi per le reti chiuse.

## Non-obiettivi ora
Chat vocale (si usa Discord), partite da telefono, classifica a prova di trucchi.

## Vincoli
Al server di gioco va solo il volume del microfono, mai l'audio. Il riconoscimento delle parole è
quello del browser (Chrome può usare i server Google) e si attiva a scelta.
