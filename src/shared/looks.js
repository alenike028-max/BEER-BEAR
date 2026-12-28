// Aspetto dell'orso. `lv`: livello a cui si sblocca; `goal`: obiettivo che lo sblocca (vedi goals.js).
export const FURS = [
  { id: 'bruno', name: 'Bruno', c: '#7d4a28', lv: 1 }, { id: 'miele', name: 'Miele', c: '#c08a45', lv: 1 }, { id: 'cenere', name: 'Cenere', c: '#77726e', lv: 1 }, { id: 'fondente', name: 'Fondente', c: '#3f2a20', lv: 1 },
  { id: 'polare', name: 'Polare', c: '#e8e3d6', lv: 3 }, { id: 'rossa', name: 'Birra rossa', c: '#a3401f', lv: 5 }, { id: 'menta', name: 'Menta', c: '#6fae93', lv: 8 }, { id: 'oro', name: 'Dorato', c: '#e0a928', lv: 12 }, { id: 'notte', name: 'Notte fonda', c: '#3d4f8f', goal: 'veterano' }];
export const SUITS = [
  { id: 'arancio', c: '#e0812b' }, { id: 'azzurro', c: '#3f8fcb' }, { id: 'lampone', c: '#cf4a70' }, { id: 'prato', c: '#6fa53c' }, { id: 'jeans', c: '#34507c' }, { id: 'vinaccia', c: '#6d2743' }, { id: 'senape', c: '#d3a625' }, { id: 'carbone', c: '#33363d' }, { id: 'fluo', name: 'Alta visibilità', c: '#c6ee2a', goal: 'facchino' }, { id: 'gala', name: 'Bianco da gala', c: '#f4efe2', goal: 'fisso' }];
export const HATS = [
  { id: 'berretto', name: 'Berretto', lv: 1 }, { id: 'nessuno', name: 'Niente', lv: 1 }, { id: 'lana', name: 'Berretta di lana', lv: 2 }, { id: 'tirolese', name: 'Tirolese', lv: 3 }, { id: 'cuoco', name: 'Cuoco', lv: 4 },
  { id: 'boccale', name: 'Boccale in testa', lv: 6 }, { id: 'vichingo', name: 'Vichingo', lv: 8 }, { id: 'corona', name: 'Corona di tappi', lv: 12 },
  { id: 'aureola', name: 'Aureola', goal: 'sobrio' }, { id: 'cilindro', name: 'Cilindro', goal: 'velluto' }, { id: 'reale', name: 'Corona del Re', goal: 're' }, { id: 'capitano', name: 'Cappello da capitano', goal: 'capitano' }, { id: 'cuffie', name: 'Cuffie da DJ', goal: 'dj' }, { id: 'cono', name: 'Cono stradale', goal: 'cacciato' }, { id: 'corna', name: 'Corna', goal: 'gioco' }];
export const FACES = [
  { id: 'nessuno', name: 'Niente', lv: 1 }, { id: 'baffi', name: 'Baffoni', lv: 1 }, { id: 'occhiali', name: 'Occhiali', lv: 2 }, { id: 'benda', name: 'Benda', lv: 4 }, { id: 'schiuma', name: 'Barba di schiuma', lv: 5 }, { id: 'monocolo', name: 'Monocolo', lv: 9 },
  { id: 'stelle', name: 'Occhiali a stella', goal: 'coraggio' }, { id: 'naso', name: 'Naso rosso', goal: 'spugna' }, { id: 'mascherina', name: 'Mascherina', goal: 'ladro' }, { id: 'cerotto', name: 'Cerotto', goal: 'rissoso' }];
export const BELLIES = [{ id: 'tonda', name: 'Tonda', k: 1 }, { id: 'enorme', name: 'Enorme', k: 1.14 }, { id: 'modesta', name: 'Modesta', k: 0.9 }];
export const PARTS = { fur: FURS, suit: SUITS, hat: HATS, face: FACES, belly: BELLIES };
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
