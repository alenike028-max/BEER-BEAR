// Aspetto dell'orso. `lv`: livello a cui si sblocca.
export const FURS = [
  { id: 'bruno', name: 'Bruno', c: '#7d4a28', lv: 1 }, { id: 'miele', name: 'Miele', c: '#c08a45', lv: 1 }, { id: 'cenere', name: 'Cenere', c: '#77726e', lv: 1 }, { id: 'fondente', name: 'Fondente', c: '#3f2a20', lv: 1 },
  { id: 'polare', name: 'Polare', c: '#e8e3d6', lv: 3 }, { id: 'rossa', name: 'Birra rossa', c: '#a3401f', lv: 5 }, { id: 'menta', name: 'Menta', c: '#6fae93', lv: 8 }, { id: 'oro', name: 'Dorato', c: '#e0a928', lv: 12 }];
export const SUITS = [
  { id: 'arancio', c: '#e0812b' }, { id: 'azzurro', c: '#3f8fcb' }, { id: 'lampone', c: '#cf4a70' }, { id: 'prato', c: '#6fa53c' }, { id: 'jeans', c: '#34507c' }, { id: 'vinaccia', c: '#6d2743' }, { id: 'senape', c: '#d3a625' }, { id: 'carbone', c: '#33363d' }];
export const HATS = [
  { id: 'berretto', name: 'Berretto', lv: 1 }, { id: 'nessuno', name: 'Niente', lv: 1 }, { id: 'lana', name: 'Berretta di lana', lv: 2 }, { id: 'tirolese', name: 'Tirolese', lv: 3 }, { id: 'cuoco', name: 'Cuoco', lv: 4 },
  { id: 'boccale', name: 'Boccale in testa', lv: 6 }, { id: 'vichingo', name: 'Vichingo', lv: 8 }, { id: 'corona', name: 'Corona di tappi', lv: 12 }];
export const FACES = [
  { id: 'nessuno', name: 'Niente', lv: 1 }, { id: 'baffi', name: 'Baffoni', lv: 1 }, { id: 'occhiali', name: 'Occhiali', lv: 2 }, { id: 'benda', name: 'Benda', lv: 4 }, { id: 'schiuma', name: 'Barba di schiuma', lv: 5 }, { id: 'monocolo', name: 'Monocolo', lv: 9 }];
export const BELLIES = [{ id: 'tonda', name: 'Tonda', k: 1 }, { id: 'enorme', name: 'Enorme', k: 1.14 }, { id: 'modesta', name: 'Modesta', k: 0.9 }];
export const PARTS = { fur: FURS, suit: SUITS, hat: HATS, face: FACES, belly: BELLIES };
export const levelOf = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 120)) + 1;
export const xpFor = (lv) => (lv - 1) ** 2 * 120;
export const find = (part, id) => PARTS[part].find((o) => o.id === id) || PARTS[part][0];
/** Aspetto sempre valido, qualunque cosa arrivi; oltre `level` si torna al primo elemento. */
export function cleanLook(look, level = 99, slot = 0) {
  const out = {};
  for (const k in PARTS) {
    const o = look && typeof look === 'object' ? PARTS[k].find((q) => q.id === look[k]) : null;
    out[k] = o && (o.lv || 1) <= level ? o.id : PARTS[k][k === 'fur' || k === 'suit' ? slot % 4 : 0].id;
  }
  return out;
}
export const EMOTES = [{ id: 'ciao', name: 'Ciao' }, { id: 'balla', name: 'Balla' }, { id: 'brinda', name: 'Cin cin' }, { id: 'pancia', name: 'Tamburo di pancia' }];
