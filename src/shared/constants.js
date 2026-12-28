export const TICK = 1 / 20;
export const MAX_PLAYERS = 4;
export const NIGHT_TIME = 720;
/** Modalità: `min` orsi per partire, `time` secondi di partita. Le notti vere sono solo la prima. */
export const MODES = {
  notte:     { name: 'Notte di trasloco', min: 1, time: NIGHT_TIME, desc: 'Tutti insieme: birra e bottino nel furgone, notte dopo notte.' },
  traditore: { name: 'Orso traditore', min: 3, time: 480, desc: 'Uno di voi, in segreto, deve far fallire la notte. Due volte vi riunite e votate chi buttare fuori.' },
  duello:    { name: 'Due furgoni', min: 2, time: 360, desc: 'Rossi contro Blu nello stesso locale. Riempite il vostro furgone e svuotate il loro.' },
  rissa:     { name: 'Rissa da bar', min: 2, time: 150, desc: 'Panciate e bottiglie in un cerchio che si stringe. Vince l\'ultimo in piedi.' },
};
export const TEAMS = [['Rossi', '#ff6a4d'], ['Blu', '#5aa2ff']];
export const S = 9;            // lato di una stanza
export const COLS = 5, ROWS = 5;
export const W = S * COLS, D = S * ROWS;
export const WALL_T = 0.3, WALL_H = 3.6, DOOR_W = 2.4;
export const BEAR_R = 0.45;
export const WALK = 3.8, RUN = 5.8, SNEAK = 1.7;

/** Colore al neon di ogni stanza: entra nel nome, sui cartelli e sulla mappa. Aggettivi invariabili. */
export const TINTS = [['blu', '#3f8cff'], ['rosa', '#ff5f9e'], ['turchese', '#22d8c0'], ['arancio', '#ff9a2e'], ['viola', '#a868ff'], ['lime', '#a4e02e'], ['corallo', '#ff5a48'], ['oro', '#ffd23e']];

export const COLORS = ['#e0812b', '#4f9fd6', '#d65a7c', '#7fb34a'];

// mass: 1 leggero, 2 medio, 3 pesante (meglio in due). frag: quanto soffre le botte.
export const ITEMS = {
  boccale:    { name: 'Boccale pieno',      r: 0.18, mass: 1, frag: 0.25, litres: 1,  value: 0 },
  bottiglia:  { name: 'Bottiglia di birra', r: 0.16, mass: 1, frag: 0.22, litres: 2,  value: 5 },
  cassa:      { name: 'Cassa di birra',     r: 0.38, mass: 2, frag: 0.10, litres: 12, value: 15 },
  fusto:      { name: 'Fusto di birra',     r: 0.42, mass: 3, frag: 0.05, litres: 30, value: 30 },
  liquore:    { name: 'Liquore d\'annata',  r: 0.18, mass: 1, frag: 0.25, litres: 0,  value: 120, strong: true },
  registratore:{ name: 'Registratore di cassa', r: 0.36, mass: 2, frag: 0.05, litres: 0, value: 180 },
  insegna:    { name: 'Insegna al neon',    r: 0.45, mass: 2, frag: 0.18, litres: 0,  value: 220 },
  trofeo:     { name: 'Trofeo di freccette',r: 0.22, mass: 1, frag: 0.06, litres: 0,  value: 90 },
  gramofono:  { name: 'Gramofono',          r: 0.38, mass: 2, frag: 0.14, litres: 0,  value: 200 },
  spillatore: { name: 'Spillatore d\'ottone', r: 0.32, mass: 2, frag: 0.05, litres: 0, value: 150 },
  flipper:    { name: 'Flipper',            r: 0.70, mass: 3, frag: 0.07, litres: 0,  value: 420 },
  alambicco:  { name: 'Alambicco di rame',  r: 0.62, mass: 3, frag: 0.08, litres: 0,  value: 380 },
  carrello:   { name: 'Carrello',           r: 0.48, mass: 2, frag: 0,    litres: 0,  value: 0, tool: true },
  estintore:  { name: 'Estintore',          r: 0.22, mass: 1, frag: 0,    litres: 0,  value: 0, tool: true },
  corona:     { name: 'Corona del boss',    r: 0.26, mass: 1, frag: 0,    litres: 0,  value: 400 },
  oro:        { name: 'Boccale d\'oro',     r: 0.24, mass: 1, frag: 0.03, litres: 0,  value: 350 },
  gigante:    { name: 'Birra del Gigante',  r: 0.18, mass: 1, frag: 0.25, litres: 0,  value: 60, brew: true },
  raggi:      { name: 'Birra a Raggi X',    r: 0.18, mass: 1, frag: 0.25, litres: 0,  value: 60, brew: true },
  storta:     { name: 'Birra Storta',       r: 0.18, mass: 1, frag: 0.25, litres: 0,  value: 60, brew: true },
  peluche:    { name: 'Peluche',            r: 0.30, mass: 1, frag: 0,    litres: 0,  value: 0 },
};
export const drinkable = (k) => ITEMS[k].litres > 0 || !!ITEMS[k].strong || !!ITEMS[k].brew;

/** Birre che si possono agitare: secondi prima dello scoppio e raggio in metri. */
export const SHAKE = { bottiglia: 2.2, cassa: 3, fusto: 4 }, BLAST = { bottiglia: 3, cassa: 4.2, fusto: 5.6 };
/** Quanto rallenta il carrello con n pezzi a bordo (un orso vale due). */
export const cartFactor = (n, forza) => Math.min(1, Math.max(.6, .94 - n * .06) + forza * .04);

export const VENUES = {
  bar:       { name: 'Bar',       names: ['Bar Sbronzo', 'Bar Dello Sport Perduto', 'Bar Da Gino Buonanima'] },
  birreria:  { name: 'Birreria',  names: ['Birreria Alta Schiuma', 'Birrificio del Lamento', 'Antica Malteria Storta'] },
  magazzino: { name: 'Magazzino', names: ['Magazzino Alcolici N.13', 'Deposito Fratelli Fiasco', 'Dogana Dimenticata'] },
  discoteca: { name: 'Discoteca', names: ['Discoteca Febbre Persa', 'Club Ultimo Lento', 'Dancing Stella Spenta'] },
  castello:  { name: 'Castello',  names: ['Castello dell\'Oktoberfest', 'Rocca del Boccale', 'Maniero Trincaforte'] },
  nave:      { name: 'Nave',      names: ['Crociera Mal di Mare', 'Transatlantico Naufragio', 'Motonave Doppio Malto'] },
};

/** Il locale di ogni notte. Ogni quinta notte c'è un boss, a casa sua. */
export const TOUR = ['bar', 'birreria', 'magazzino', 'discoteca', 'castello', 'nave', 'bar', 'magazzino', 'birreria', 'nave', 'castello', 'bar', 'birreria', 'magazzino', 'discoteca'];
export const venueOf = (night) => TOUR[(night - 1) % TOUR.length];
export const BOSSES = {
  re:       { name: 'Re della Spina',   hp: 250, moves: ['lancio', 'carica', 'idrante'], sala: 'Sala del trono', floor: 'pietra' },
  capitano: { name: 'Capitan Sbornia',  hp: 330, moves: ['lancio', 'carica', 'ancora'],  sala: 'Salone delle feste', floor: 'legno' },
  dj:       { name: 'DJ Doppio Malto',  hp: 400, moves: ['lancio', 'carica', 'onda'],    sala: 'Pista centrale', floor: 'pista' },
};
export const bossOf = (night) => night % 5 ? null : Object.keys(BOSSES)[(night / 5 - 1) % 3];
/** Notti da cui si può partire: le successive alla prima sono allenamento e non contano per la classifica. */
export const STARTS = [1, 5, 10, 15];

/** Imprevisti della notte: uno a caso dalla seconda in poi. */
export const MODS = {
  niente:   { name: '', desc: '' },
  blackout: { name: 'Blackout', desc: 'Luci saltate: restate vicini alle torce.' },
  felice:   { name: 'Ora felice', desc: 'Ogni litro caricato vale una volta e mezza.' },
  bagnato:  { name: 'Pavimento bagnato', desc: 'Pozze ovunque: chi corre, vola.' },
};

export const UPGRADES = {
  forza:  { name: 'Zampe da scaricatore', desc: 'I carichi pesanti rallentano meno.', cost: 90 },
  corsa:  { name: 'Polpacci d\'orso',     desc: 'Corri più veloce e più a lungo.',    cost: 80 },
  pancia: { name: 'Pancia extra',         desc: '+25 vita a tutti.',                  cost: 80 },
  fegato: { name: 'Fegato d\'acciaio',    desc: 'La birra ti stende più lentamente.', cost: 70 },
  imbottitura: { name: 'Pluriball',       desc: 'Gli oggetti soffrono meno le botte.', cost: 100 },
};
export const UP_MAX = 4;
export const upgradeCost = (id, lvl) => Math.round(UPGRADES[id].cost * (1 + lvl * 0.8));

export const SPELLS = { luce: { cd: 16, name: 'LUCE' }, spingi: { cd: 7, name: 'SPINGI' } };

export function loadFactor(mass, carriers, forza) {
  if (!mass || mass === 1) return 1;
  if (mass === 2) return Math.min(1, 0.78 + forza * 0.06);
  return carriers >= 2 ? Math.min(1, 0.75 + forza * 0.06) : 0.4 + forza * 0.09;
}
export const fwd = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
