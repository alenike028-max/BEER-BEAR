/**
 * Obiettivi: ognuno sblocca un pezzo di guardaroba o del furgone. Le stesse regole valgono nel browser (senza account) e sul server.
 * `add(r)` dice quanto avanza il conto con una partita; `n` è il traguardo. `r` esce sempre da `cleanRun`.
 */
const real = (r) => r.win && !r.prova;
export const GOALS = [
  { id: 'sobrio', name: 'Autista designato', desc: 'Supera una notte senza bere un sorso.', n: 1, part: 'hat', item: 'aureola', add: (r) => +(real(r) && !r.sorsi) },
  { id: 'velluto', name: 'Guanti di velluto', desc: 'Supera una notte caricando almeno 5 pezzi senza romperne.', n: 1, part: 'hat', item: 'cilindro', add: (r) => +(real(r) && r.carichi >= 5 && !r.rotti) },
  { id: 're', name: 'Detronizzato', desc: 'Butta giù il Re della Spina.', n: 1, part: 'hat', item: 'reale', add: (r) => +(r.boss === 're') },
  { id: 'capitano', name: 'Ammutinamento', desc: 'Butta giù Capitan Sbornia.', n: 1, part: 'hat', item: 'capitano', add: (r) => +(r.boss === 'capitano') },
  { id: 'dj', name: 'Spegni la musica', desc: 'Butta giù DJ Doppio Malto.', n: 1, part: 'hat', item: 'cuffie', add: (r) => +(r.boss === 'dj') },
  { id: 'coraggio', name: 'Coraggio liquido', desc: 'Sii ubriaco oltre la metà quando un boss va a terra.', n: 1, part: 'face', item: 'stelle', add: (r) => +(!!r.boss && r.brillo > 0) },
  { id: 'veterano', name: 'Veterano', desc: 'Supera la notte 10 partendo dalla prima.', n: 1, part: 'fur', item: 'notte', add: (r) => +(real(r) && !r.day && r.night >= 10) },
  { id: 'spugna', name: 'Spugna ufficiale', desc: 'Bevi 50 sorsi.', n: 50, part: 'face', item: 'naso', add: (r) => r.sorsi },
  { id: 'facchino', name: 'Schiena d\'acciaio', desc: 'Carica 100 pezzi sul furgone.', n: 100, part: 'suit', item: 'fluo', add: (r) => r.carichi },
  { id: 'cacciato', name: 'Cliente indesiderato', desc: 'Fatti lanciare fuori 3 volte dal Buttafuori.', n: 3, part: 'hat', item: 'cono', add: (r) => r.fuori },
  { id: 'fisso', name: 'Appuntamento fisso', desc: 'Supera la sfida del giorno in 5 giorni diversi.', n: 5, part: 'suit', item: 'gala', add: (r) => +(r.win && r.fresh) },
  { id: 'gioco', name: 'Doppio gioco', desc: 'Vinci una partita da traditore.', n: 1, part: 'hat', item: 'corna', add: (r) => +(r.mode === 'traditore' && r.traitor && r.won) },
  { id: 'ladro', name: 'Zampa lesta', desc: 'Ruba 10 pezzi dal furgone avversario.', n: 10, part: 'face', item: 'mascherina', add: (r) => r.mode === 'duello' ? r.furti : 0 },
  { id: 'rissoso', name: 'Ultimo in piedi', desc: 'Vinci 3 risse da bar.', n: 3, part: 'face', item: 'cerotto', add: (r) => +(r.mode === 'rissa' && r.won) },
  { id: 'pendolare', name: 'Pendolare della notte', desc: 'Supera 10 notti.', n: 10, part: 'paint', item: 'oro', add: (r) => +real(r) },
  { id: 'strapieno', name: 'Fino al tetto', desc: 'Supera una notte caricando tu almeno 15 pezzi.', n: 1, part: 'deco', item: 'fiamme', add: (r) => +(real(r) && r.carichi >= 15) },
  { id: 'cacciatore', name: 'Cacciatore di corone', desc: 'Butta giù 5 boss.', n: 5, part: 'roof', item: 'trofeo', add: (r) => +!!r.boss },
  { id: 'oste', name: 'Oste dell\'aldilà', desc: 'Servi 10 clienti fantasma.', n: 10, part: 'hat', item: 'vassoio', add: (r) => r.serviti }];
export const goalOf = (part, item) => GOALS.find(g => g.part === part && g.item === item);

const int = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
/** Dalla partita finita ai soli dati che servono qui. */
export function runOf(res, id) {
  const st = res.stats?.[id] || {}, won = !!res.winners?.includes(id);
  return { win: !!res.win, prova: !!res.prova, mode: res.mode || 'notte', day: res.day || null, night: res.night, boss: res.bossDown ? res.boss : null, won, traitor: res.traitor?.id === id, ...st };
}
/** Dati arrivati da un browser: solo campi noti, con un tetto per partita. */
export function cleanRun(b) {
  const o = b && typeof b === 'object' && !Array.isArray(b) ? b : {}, r = { mode: ['notte', 'traditore', 'duello', 'rissa'].includes(o.mode) ? o.mode : 'notte', boss: ['re', 'capitano', 'dj'].includes(o.boss) ? o.boss : null, day: typeof o.day === 'string' ? o.day.slice(0, 10) : null, night: int(o.night, 99) };
  for (const k of ['win', 'prova', 'won', 'traitor']) r[k] = o[k] === true;
  for (const [k, max] of [['sorsi', 60], ['carichi', 60], ['rotti', 60], ['fuori', 10], ['furti', 30], ['brillo', 1], ['serviti', 3]]) r[k] = int(o[k], max);
  return r;
}
/** Progressi sempre validi: { obiettivo: conto, giorno: ultima sfida contata }. */
export function cleanGoals(p) {
  const o = p && typeof p === 'object' && !Array.isArray(p) ? p : {}, out = {};
  for (const g of GOALS) { const v = int(o[g.id], g.n); if (v) out[g.id] = v; }
  if (typeof o.giorno === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.giorno)) out.giorno = o.giorno; return out;
}
export const doneOf = (p) => GOALS.filter(g => (p?.[g.id] || 0) >= g.n).map(g => g.id);
/** Aggiunge una partita ai progressi. Ritorna quelli nuovi e gli obiettivi appena raggiunti. */
export function advance(old, run) {
  const p = cleanGoals(old), had = doneOf(p), r = cleanRun(run); r.fresh = !!r.day && r.day > (p.giorno || '');
  for (const g of GOALS) { const v = Math.min(g.n, (p[g.id] || 0) + g.add(r)); if (v) p[g.id] = v; }
  if (r.win && r.fresh) p.giorno = r.day; return { goals: p, won: doneOf(p).filter(id => !had.includes(id)) };
}
