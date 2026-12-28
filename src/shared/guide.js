import { D, W, SNEAK } from './constants.js';
/**
 * Prima notte guidata: una partita vera, da soli, in un locale sempre uguale. Ogni passo mette in scena ciò che serve,
 * aspetta che il giocatore lo faccia e passa avanti. Senza orologio e senza sconfitta: ciò che si rompe ricompare.
 * Nei testi {E} diventa il tasto giusto per tastiera, telefono o controller.
 */
export const SEED = 83, QUOTA = { litres: 15, money: 120 }, HP_MIN = 25;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), inside = (p) => p.z < D - .2 && p.x > 0 && p.x < W;
const at = (r, x, z) => r.nav.pos(r.nav.cell({ x, z }));

/** Un pezzo di quel tipo ancora da caricare; se manca o è quasi vuoto, ne arriva un altro. */
function supply(r, kind, spot) {
  const it = [...r.items.values()].find(i => i.kind === kind && !i.loaded && (kind !== 'cassa' || i.litres > 2)); return it || r.addItem(kind, spot.x, spot.z);
}
const bay = (r) => ({ x: r.level.truck.x, z: r.level.truck.z - 1.2 });
/** Dove andare per un pezzo: a prenderlo, oppure al furgone se è già in mano. */
const fetch = (r, p, it) => p.held === it.id ? bay(r) : it;
const cassa = (r) => supply(r, 'cassa', r.guide.front), cash = (r) => supply(r, 'registratore', r.guide.loot);

export const STEPS = [
  { t: 'Muoviti', s: { mouse: 'Cammina con {W A S D} e guardati attorno con il mouse.', touch: 'Cammina con il pollice sinistro e guardati attorno con il destro.', pad: 'Cammina con la leva sinistra e guardati attorno con la destra.' },
    done: (r, p, g) => g.walk > 3 && g.turn > .5 },
  { t: 'Entra nel locale', s: 'Segui la scia luminosa fino alla porta.', to: (r) => ({ x: r.level.doorX, z: D - 1.5 }), done: (r, p) => inside(p) },
  { t: 'Prendi la birra', s: 'Vai alla cassa, guardala e premi {E}.', to: (r) => cassa(r), done: (r, p) => r.items.get(p.held)?.kind === 'cassa' },
  { t: 'Portala al furgone', s: 'Entra nel cassone aperto e posala con {E|Carica}. Attento agli spigoli: ogni botta rompe la merce.', to: (r, p) => fetch(r, p, cassa(r)), done: (r) => r.litres > 0 },
  { t: 'Bevi un sorso', s: 'Guarda il boccale qui fuori e premi {Q}. La birra cura, ma se esageri sbandi e ti ribalti.', to: (r) => supply(r, 'boccale', r.guide.mug), done: (r, p, g) => p.st.sorsi > g.sips },
  { t: 'In punta di zampe', s: { mouse: 'Il Mastro Birraio è cieco, ma sente i passi. Rientra e avvicinati tenendo premuto {C}.', touch: 'Il Mastro Birraio è cieco, ma sente i passi. Rientra, tocca {C} e avvicinati.', pad: 'Il Mastro Birraio è cieco, ma sente i passi. Rientra e avvicinati tenendo premuto {C}.' },
    on: (r) => foe(r, 'mastro', r.guide.lair, { heard: 0, wait: 0 }), to: (r) => r.guide.loot, done: (r, p, g) => g.sneak > 2.5 },
  { t: 'Prendi il bottino', s: 'Il registratore di cassa vale parecchio. Premi {E}, poi allontanati piano.', to: (r) => cash(r), done: (r, p) => r.items.get(p.held)?.kind === 'registratore' },
  { t: 'Fiuta la strada', s: 'Ti sei perso? Con {F} vedi la strada per il furgone. È anche la linea verde sulla mappa.', done: (r, p, g) => g.sniff },
  { t: 'Carica il bottino', s: 'Segui la scia fino al furgone e posalo nel cassone con {E|Carica}.', to: (r, p) => fetch(r, p, cash(r)), done: (r) => r.money >= QUOTA.money },
  { t: 'Ferma il ladro', s: { mouse: 'Il Procione Sbronzo ha preso una cassa. Vagli vicino, a zampe vuote, e dagli una panciata con {Clic}.', touch: 'Il Procione Sbronzo ha preso una cassa. Vagli vicino, a zampe vuote, e tocca {Clic}.', pad: 'Il Procione Sbronzo ha preso una cassa. Vagli vicino, a zampe vuote, e dagli una panciata con {Clic}.' },
    on: (r) => { const it = r.addItem('cassa', r.guide.front.x, r.guide.front.z); foe(r, 'procione', r.guide.front, { carry: it.id }); }, to: (r) => r.monsters.find(m => m.type === 'procione'), done: (r) => r.monsters.some(m => m.type === 'procione' && (m.mode === 'flee' || m.stun > 0)) },
  { t: 'Riempi il furgone', s: 'Riprendi la cassa e caricala. In alto a sinistra vedi quanto manca.', to: (r, p) => fetch(r, p, r.money < QUOTA.money ? cash(r) : cassa(r)), done: (r) => r.quotaMet() },
  { t: 'Suona il clacson', s: 'Il furgone è pieno. Restagli vicino e premi {H}: si parte.', to: (r) => ({ x: r.level.truck.x, z: r.level.truck.z - 4 }), done: () => false },
];

/** Mostro da lezione: sta fermo dov'è finché non lo si disturba. */
function foe(r, type, q, extra) { r.monsters.push({ type, x: q.x, z: q.z, yaw: 0, stun: 0, path: null, repath: 0, mode: 'wander', cd: 0, wind: 0, still: true, ...extra }); }

export function setup(r) {
  const L = r.level, front = L.rooms.find(q => q.steps === 0), room = L.rooms.filter(q => q.steps === 2).sort((a, b) => b.lit - a.lit || a.cx - b.cx)[0];
  L.quota = { ...QUOTA }; r.items.clear(); r.monsters = []; r.evt = null; r.evtCd = Infinity;
  const loot = at(r, room.cx - 2.4, room.cz + 1.5), lair = at(r, room.cx + 2.4, room.cz - 2);
  r.guide = { i: 0, front: at(r, front.cx - 1.6, front.cz), loot, lair, mug: { x: L.doorX + 2.6, z: D + 4.2 } }; reset(r.guide);
}
const reset = (g) => { g.walk = g.turn = g.sneak = 0; g.sniff = false; g.px = g.pz = g.yaw = null; };
function enter(r, i) { const g = r.guide, p = r.players.values().next().value; g.i = i; reset(g); g.sips = p?.st.sorsi || 0; STEPS[i].on?.(r); }

export function step(r, dt) {
  const g = r.guide, p = r.players.values().next().value; if (!p) return;
  if (g.px !== null) {
    const d = Math.min(dist(p, { x: g.px, z: g.pz }), 1); g.walk += d; g.turn += Math.abs(p.yaw - g.yaw);
    if (p.sneak && inside(p) && d < SNEAK * dt * 3 && dist(p, g.lair) < 12) g.sneak += d;
  }
  g.px = p.x; g.pz = p.z; g.yaw = p.yaw;
  if (STEPS[g.i].done(r, p, g)) enter(r, g.i + 1);
  g.to = STEPS[g.i].to?.(r, p) || null;
}
/** Dal menu di pausa: chi è bloccato passa oltre, ma l'ultimo passo si fa suonando. */
export function skip(r) { const i = r.guide.i; if (i >= STEPS.length - 1) return; if (i === STEPS.length - 2) { r.litres = Math.max(r.litres, QUOTA.litres); r.money = Math.max(r.money, QUOTA.money); } enter(r, i + 1); }
export function pack(g) { return { i: g.i, x: g.to ? Math.round(g.to.x * 10) / 10 : null, z: g.to ? Math.round(g.to.z * 10) / 10 : null }; }
