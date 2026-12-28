// Aspetto dell'orso. `lv`: livello a cui si sblocca; `goal`: obiettivo che lo sblocca (vedi goals.js).
export const FURS = [
  { id: 'bruno', name: 'Bruno', c: '#5c3d26', lv: 1 }, { id: 'miele', name: 'Miele', c: '#947044', lv: 1 }, { id: 'cenere', name: 'Cenere', c: '#64605b', lv: 1 }, { id: 'fondente', name: 'Fondente', c: '#2e211a', lv: 1 },
  { id: 'polare', name: 'Polare', c: '#c9c2b0', lv: 3 }, { id: 'rossa', name: 'Birra rossa', c: '#7a3a20', lv: 5 }, { id: 'menta', name: 'Menta', c: '#5f7a68', lv: 8 }, { id: 'oro', name: 'Dorato', c: '#a8823a', lv: 12 }, { id: 'notte', name: 'Notte fonda', c: '#2b3142', goal: 'veterano' }];
export const SUITS = [
  { id: 'arancio', c: '#9a5a28' }, { id: 'azzurro', c: '#46687e' }, { id: 'lampone', c: '#7e3d4a' }, { id: 'prato', c: '#5c6b3c' }, { id: 'jeans', c: '#33425a' }, { id: 'vinaccia', c: '#4d2430' }, { id: 'senape', c: '#91762e' }, { id: 'carbone', c: '#2b2c30' }, { id: 'fluo', name: 'Alta visibilità', c: '#a8b83a', goal: 'facchino' }, { id: 'gala', name: 'Bianco da gala', c: '#cfc8b6', goal: 'fisso' }];
export const HATS = [
  { id: 'berretto', name: 'Berretto', lv: 1 }, { id: 'nessuno', name: 'Niente', lv: 1 }, { id: 'lana', name: 'Berretta di lana', lv: 2 }, { id: 'tirolese', name: 'Tirolese', lv: 3 }, { id: 'cuoco', name: 'Cuoco', lv: 4 },
  { id: 'boccale', name: 'Boccale in testa', lv: 6 }, { id: 'vichingo', name: 'Vichingo', lv: 8 }, { id: 'corona', name: 'Corona di tappi', lv: 12 },
  { id: 'aureola', name: 'Aureola', goal: 'sobrio' }, { id: 'cilindro', name: 'Cilindro', goal: 'velluto' }, { id: 'reale', name: 'Corona del Re', goal: 're' }, { id: 'capitano', name: 'Cappello da capitano', goal: 'capitano' }, { id: 'cuffie', name: 'Cuffie da DJ', goal: 'dj' }, { id: 'cono', name: 'Cono stradale', goal: 'cacciato' }, { id: 'corna', name: 'Corna', goal: 'gioco' }, { id: 'vassoio', name: 'Vassoio in testa', goal: 'oste' }];
export const FACES = [
  { id: 'nessuno', name: 'Niente', lv: 1 }, { id: 'baffi', name: 'Baffoni', lv: 1 }, { id: 'occhiali', name: 'Occhiali', lv: 2 }, { id: 'benda', name: 'Benda', lv: 4 }, { id: 'schiuma', name: 'Barba di schiuma', lv: 5 }, { id: 'monocolo', name: 'Monocolo', lv: 9 },
  { id: 'stelle', name: 'Occhiali a stella', goal: 'coraggio' }, { id: 'naso', name: 'Naso rosso', goal: 'spugna' }, { id: 'mascherina', name: 'Mascherina', goal: 'ladro' }, { id: 'cerotto', name: 'Cerotto', goal: 'rissoso' }];
export const BELLIES = [{ id: 'tonda', name: 'Tonda', k: 1 }, { id: 'enorme', name: 'Enorme', k: 1.14 }, { id: 'modesta', name: 'Modesta', k: 0.9 }];
// Furgone: viaggia insieme all'aspetto dell'orso, così si salva e si controlla allo stesso modo.
export const PAINTS = [
  { id: 'rosso', name: 'Rosso ditta', c: '#7c2a1e', lv: 1 }, { id: 'bottiglia', name: 'Verde bottiglia', c: '#264a38', lv: 1 }, { id: 'notte', name: 'Blu notte', c: '#2a3450', lv: 1 }, { id: 'zucca', name: 'Zucca', c: '#8c5224', lv: 2 },
  { id: 'lampone', name: 'Lampone', c: '#6d2c42', lv: 4 }, { id: 'pece', name: 'Nero pece', c: '#1c1d20', lv: 6 }, { id: 'menta', name: 'Menta', c: '#4b6c60', lv: 8 }, { id: 'oro', name: 'Oro', c: '#a07a30', metal: true, goal: 'pendolare' }];
export const DECOS = [
  { id: 'ditta', name: 'Insegna della ditta', lv: 1 }, { id: 'bolle', name: 'Bollicine', lv: 1 }, { id: 'zampe', name: 'Zampate', lv: 2 }, { id: 'corsa', name: 'Strisce da corsa', lv: 3 }, { id: 'scacchi', name: 'Scacchi', lv: 5 }, { id: 'schiuma', name: 'Schiuma che cola', lv: 7 }, { id: 'fiamme', name: 'Fiamme', goal: 'strapieno' }];
export const ROOFS = [
  { id: 'botti', name: 'Botti e casse', lv: 1 }, { id: 'libero', name: 'Libero', lv: 1 }, { id: 'boccale', name: 'Boccale gigante', lv: 3 }, { id: 'ombrellone', name: 'Ombrellone', lv: 5 }, { id: 'specchi', name: 'Palla a specchi', lv: 9 }, { id: 'trofeo', name: 'Corona gigante', goal: 'cacciatore' }];
export const HORNS = [
  { id: 'classico', name: 'Classico', lv: 1 }, { id: 'trombetta', name: 'Trombetta', lv: 1 }, { id: 'nave', name: 'Sirena da nave', lv: 2 }, { id: 'mucca', name: 'Mucca', lv: 4 }, { id: 'polca', name: 'Polca', lv: 6 }, { id: 'rutto', name: 'Rutto', lv: 8 }, { id: 'yodel', name: 'Yodel', lv: 10 }];
export const BEAR = { fur: FURS, suit: SUITS, hat: HATS, face: FACES, belly: BELLIES }, VAN = { paint: PAINTS, deco: DECOS, roof: ROOFS, horn: HORNS };
export const PARTS = { ...BEAR, ...VAN };
export const levelOf = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 120)) + 1;
export const xpFor = (lv) => (lv - 1) ** 2 * 120;
export const find = (part, id) => PARTS[part].find((o) => o.id === id) || PARTS[part][0];
/** Aspetto sempre valido, qualunque cosa arrivi; oltre `level`, o senza l'obiettivo giusto, si torna al primo elemento. */
export const unlocked = (o, level, done) => (o.lv || 1) <= level && (!o.goal || !done || done.includes(o.goal));
export function cleanLook(look, level = 99, slot = 0, done = null) {
  const out = {};
  for (const k in PARTS) {
    const o = look && typeof look === 'object' ? PARTS[k].find((q) => q.id === look[k]) : null;
    out[k] = o && unlocked(o, level, done) ? o.id : PARTS[k][k === 'fur' || k === 'suit' ? slot % 4 : 0].id;
  }
  return out;
}
export const EMOTES = [{ id: 'ciao', name: 'Ciao' }, { id: 'balla', name: 'Balla' }, { id: 'brinda', name: 'Cin cin' }, { id: 'pancia', name: 'Tamburo di pancia' }];
