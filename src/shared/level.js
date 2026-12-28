import { S, COLS, ROWS, W, D, WALL_T, WALL_H, DOOR_W, ITEMS, VENUES, TINTS, BOSSES, bossOf, venueOf } from './constants.js';
import { mulberry, resolve } from './physics.js';
import { Nav } from './nav.js';
import * as Secret from './secret.js';

// [larghezza, profondità, altezza]
export const FURN = {
  bancone: [2.8, 0.9, 1.1], bottigliera: [2.2, 0.5, 2.3], tavolo: [1.3, 1.3, 0.8], biliardo: [2.6, 1.5, 0.9],
  botte: [1.6, 1.6, 2.1], tino: [1.8, 1.8, 2.9], scaffale: [2.4, 0.9, 2.8], casse: [1.4, 1.4, 1.6],
  pallet: [1.4, 1.4, 0.6], cucina: [2.0, 0.75, 0.95], frigo: [0.95, 0.8, 2.1], wc: [0.6, 0.75, 0.9],
  scrivania: [1.7, 0.8, 0.8], divano: [2.1, 0.95, 0.85], jukebox: [1.0, 0.7, 1.7], slot: [0.8, 0.7, 1.8],
  console: [2.2, 0.9, 1.2], cassone: [1.1, 0.9, 2.4], cubo: [1.6, 1.6, 0.7], cuccetta: [2.0, 0.95, 1.9], timone: [1.0, 0.8, 1.7], baule: [1.3, 0.8, 0.9],
  trono: [1.5, 1.1, 2.7], armatura: [0.8, 0.8, 2.2], camino: [2.4, 0.8, 2.6], tavolata: [2.9, 1.6, 0.85],
};
const R = (name, wall, mid, floor = 0) => ({ name, wall, mid, floor });
const ROOMS = {
  bar: [
    R('Sala', ['divano', 'jukebox', 'tavolo', 'slot'], ['tavolo', 'tavolo']),
    R('Bancone', ['bottigliera', 'bottigliera', 'frigo'], ['bancone'], 'legno'),
    R('Biliardo', ['divano', 'slot', 'jukebox'], ['biliardo'], 'moquette'),
    R('Cucina', ['cucina', 'frigo', 'cucina'], ['tavolo'], 'piastrelle'),
    R('Cantina', ['botte', 'casse', 'bottigliera'], ['pallet', 'pallet'], 'pietra'),
    R('Sala giochi', ['slot', 'slot', 'jukebox'], ['slot', 'slot'], 'moquette'),
    R('Bagno', ['wc', 'wc'], [], 'piastrelle'),
  ],
  birreria: [
    R('Sala dei tini', ['tino', 'tino', 'botte'], ['tino', 'tino'], 'piastrelle'),
    R('Barricaia', ['botte', 'botte', 'botte'], ['botte', 'botte'], 'pietra'),
    R('Salone', ['divano', 'bottigliera'], ['tavolo', 'tavolo'], 'legno'),
    R('Imbottigliamento', ['casse', 'pallet', 'scaffale'], ['bancone'], 'cemento'),
    R('Mescita', ['bottigliera', 'frigo'], ['bancone'], 'legno'),
    R('Ufficio', ['scrivania', 'scaffale', 'divano'], [], 'moquette'),
    R('Dispensa del malto', ['pallet', 'casse', 'scaffale'], ['pallet'], 'cemento'),
  ],
  magazzino: [
    R('Corsia', ['scaffale', 'scaffale', 'casse'], ['scaffale']),
    R('Corsia', ['scaffale', 'scaffale', 'pallet'], ['casse', 'casse']),
    R('Deposito botti', ['botte', 'botte', 'pallet'], ['botte', 'botte'], 'pietra'),
    R('Zona pallet', ['pallet', 'casse', 'pallet'], ['pallet', 'pallet'], 'cemento'),
    R('Cella frigo', ['frigo', 'frigo', 'frigo'], ['casse'], 'piastrelle'),
    R('Ufficio', ['scrivania', 'scaffale', 'divano'], [], 'moquette'),
    R('Spogliatoio', ['frigo', 'divano', 'wc'], ['tavolo'], 'piastrelle'),
  ],
  discoteca: [
    R('Pista', ['cassone', 'cassone', 'divano'], ['cubo', 'cubo'], 'pista'),
    R('Console', ['cassone', 'cassone', 'slot'], ['console'], 'pista'),
    R('Privé', ['divano', 'divano', 'frigo'], ['tavolo'], 'moquette'),
    R('Bar luminoso', ['bottigliera', 'bottigliera', 'frigo'], ['bancone'], 'pista'),
    R('Guardaroba', ['scaffale', 'scrivania', 'casse'], ['tavolo', 'tavolo'], 'moquette'),
    R('Magazzino casse', ['cassone', 'casse', 'pallet'], ['casse', 'pallet'], 'cemento'),
    R('Toilette', ['wc', 'wc'], [], 'piastrelle'),
  ],
  castello: [
    R('Salone dei banchetti', ['camino', 'armatura', 'botte'], ['tavolata']),
    R('Armeria', ['armatura', 'armatura', 'baule'], ['casse'], 'pietra'),
    R('Cripta delle botti', ['botte', 'botte', 'baule'], ['botte', 'botte'], 'pietra'),
    R('Cucine reali', ['cucina', 'camino', 'cucina'], ['tavolo'], 'piastrelle'),
    R('Biblioteca', ['scaffale', 'scaffale', 'scrivania'], ['tavolo'], 'moquette'),
    R('Sala dei tini', ['tino', 'botte', 'armatura'], ['tino', 'tino'], 'pietra'),
    R('Tesoreria', ['baule', 'baule', 'armatura'], ['baule', 'baule'], 'pietra'),
  ],
  nave: [
    R('Ponte', ['timone', 'divano', 'baule'], ['tavolo', 'tavolo']),
    R('Cabina', ['cuccetta', 'cuccetta', 'baule'], [], 'moquette'),
    R('Sala macchine', ['tino', 'casse', 'botte'], ['tino', 'tino'], 'cemento'),
    R('Cambusa', ['cucina', 'frigo', 'scaffale'], ['casse'], 'piastrelle'),
    R('Stiva', ['casse', 'pallet', 'botte'], ['casse', 'pallet'], 'cemento'),
    R('Bar di bordo', ['bottigliera', 'bottigliera', 'jukebox'], ['bancone'], 'legno'),
    R('Casinò', ['slot', 'slot', 'slot'], ['biliardo'], 'moquette'),
  ],
};

export function quotas(night, players) {
  const n = Math.min(night, 14), k = (0.7 + 0.3 * players) * (bossOf(night) ? .55 : 1); // nelle notti dei boss si carica meno
  return { money: Math.round((900 + 280 * (n - 1)) * k / 10) * 10, litres: Math.round((70 + 20 * (n - 1)) * k) };
}

export function generateLevel(seed, night = 1, players = 1, mode = 'notte') {
  const rnd = mulberry(seed), pick = (a) => a[rnd() * a.length | 0];
  const venue = mode === 'notte' ? venueOf(night) : Object.keys(VENUES)[mulberry(seed ^ 5)() * 6 | 0], boss = mode === 'notte' ? bossOf(night) : null, special = boss || mode === 'rissa';
  const name = pick(VENUES[venue].names);
  const fc = 1 + (rnd() * 3 | 0), doorX = (fc + .5) * S;

  // --- bordi tra stanze: 'wall' | 'door' | 'open'
  const id = (c, r) => r * COLS + c, edges = new Map();
  const key = (a, b) => a < b ? a + '-' + b : b + '-' + a;
  const nb = (c, r) => [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < COLS && b < ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [a, b] of nb(c, r)) edges.set(key(id(c, r), id(a, b)), 'wall');
  const seen = new Set([id(fc, ROWS - 1)]), stack = [[fc, ROWS - 1]];
  while (stack.length) {
    const [c, r] = stack[stack.length - 1], opts = nb(c, r).filter(([a, b]) => !seen.has(id(a, b)));
    if (!opts.length) { stack.pop(); continue; }
    const [a, b] = pick(opts); seen.add(id(a, b)); edges.set(key(id(c, r), id(a, b)), 'door'); stack.push([a, b]);
  }
  for (const [k, v] of edges) if (v === 'wall' && rnd() < 0.42) edges.set(k, 'door');
  const hall = (c, r) => { // salone 2x2
    const q = [id(c, r), id(c + 1, r), id(c, r + 1), id(c + 1, r + 1)];
    for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3]]) edges.set(key(q[a], q[b]), 'open');
  };
  hall(Math.min(fc, COLS - 2), ROWS - 2);
  const ac = rnd() * (COLS - 1) | 0, ar = rnd() * (ROWS - 3) | 0; hall(ac, ar);
  const arena = special ? { x0: ac * S, x1: (ac + 2) * S, z0: ar * S, z1: (ar + 2) * S, cx: (ac + 1) * S, cz: (ar + 1) * S } : null, inA = (c, r) => !!special && c >= ac && c < ac + 2 && r >= ar && r < ar + 2;
  const ek = [...edges.keys()];
  for (let i = 0; i < 4; i++) edges.set(pick(ek), 'open');
  const secret = mode === 'notte' && night > 1 ? Secret.carve(mulberry(seed ^ 991), edges, key, { fc, inA }) : null, isS = (c, r) => secret?.c === c && secret.r === r;

  // --- muri
  const walls = [], t = WALL_T / 2;
  const seg = (vert, line, a, b) => walls.push(vert ? { x0: line - t, x1: line + t, z0: a, z1: b, h: WALL_H } : { x0: a, x1: b, z0: line - t, z1: line + t, h: WALL_H });
  const wallEdge = (vert, line, start, type) => {
    const m = start + S / 2, g = DOOR_W / 2;
    if (type === 'wall') seg(vert, line, start - t, start + S + t);
    else if (type === 'door' || type === 'secret') { seg(vert, line, start - t, m - g); seg(vert, line, m + g, start + S + t); }
  };
  const doors = [{ x: doorX, z: D, vert: false }];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const type = c === 0 || c === COLS ? 'wall' : edges.get(key(id(c - 1, r), id(c, r)));
    wallEdge(true, c * S, r * S, type);
    if (type === 'door') doors.push({ x: c * S, z: (r + .5) * S, vert: true });
  }
  for (let c = 0; c < COLS; c++) for (let r = 0; r <= ROWS; r++) {
    const type = r === 0 ? 'wall' : r === ROWS ? (c === fc ? 'door' : 'wall') : edges.get(key(id(c, r - 1), id(c, r)));
    wallEdge(false, r * S, c * S, type);
    if (type === 'door' && r < ROWS) doors.push({ x: (c + .5) * S, z: r * S, vert: false });
  }
  if (secret) doors.push({ x: secret.x, z: secret.z, vert: secret.vert });
  const pillars = [];
  for (let c = 1; c < COLS; c++) for (let r = 1; r < ROWS; r++) pillars.push({ x0: c * S - .3, x1: c * S + .3, z0: r * S - .3, z1: r * S + .3, h: WALL_H });

  // --- stanze e arredi
  const rooms = [], furniture = [];
  const put = (kind, x, z, rot) => {
    const [w, d, h] = FURN[kind], sw = rot % 2 ? d : w, sd = rot % 2 ? w : d;
    furniture.push({ kind, x, z, rot, h, x0: x - sw / 2, x1: x + sw / 2, z0: z - sd / 2, z1: z + sd / 2 });
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cx = (c + .5) * S, cz = (r + .5) * S;
    const side = { n: r === 0 ? 'wall' : edges.get(key(id(c, r - 1), id(c, r))), s: r === ROWS - 1 ? 'wall' : edges.get(key(id(c, r), id(c, r + 1))),
      w: c === 0 ? 'wall' : edges.get(key(id(c - 1, r), id(c, r))), e: c === COLS - 1 ? 'wall' : edges.get(key(id(c, r), id(c + 1, r))) };
    const hallRoom = Object.values(side).includes('open');
    // stanze varie: il tipo meno usato finora, mai uguale alle vicine, niente water in mezzo ai saloni
    const near = [rooms[rooms.length - 1], rooms[rooms.length - COLS]].map(q => q?.name), uses = (q) => rooms.filter(o => o.name === q.name).length + (near.includes(q.name) ? 9 : 0) + rnd() * 1.4;
    const type = isS(c, r) ? R(Secret.NAME, ['botte', 'bottigliera', 'baule'], [], 'pietra') : inA(c, r) ? !boss ? R('Ring', ROOMS[venue][0].wall, []) : R(BOSSES[boss].sala, ROOMS[venue][0].wall, [], BOSSES[boss].floor) : r === ROWS - 1 && c === fc ? ROOMS[venue][0] : [...new Map(ROOMS[venue].map(q => [q.name, q])).values()].filter(q => !(hallRoom && q.wall.includes('wc'))).map(q => [uses(q), q]).sort((a, b) => a[0] - b[0])[0][1];
    rooms.push({ c, r, cx, cz, name: type.name, floor: type.floor || ({ magazzino: 'cemento', discoteca: 'pista' }[venue] || 'legno'), arena: inA(c, r), secret: isS(c, r), lit: rnd() < 0.78 || inA(c, r) || isS(c, r) || (r === ROWS - 1 && c === fc), flicker: rnd() < 0.25 && !inA(c, r) });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      if (rnd() < 0.12) continue;
      const kind = pick(type.wall), [w, d] = FURN[kind], a = sz < 0 ? 'n' : 's', b = sx < 0 ? 'w' : 'e';
      const opt = [a, b].filter(q => side[q] !== 'open'); if (!opt.length) continue;
      const q = pick(opt), off = S / 2 - t - 0.06 - d / 2, along = S / 2 - 0.25 - w / 2;
      if (q === 'n' || q === 's') put(kind, cx + sx * along, cz + sz * off, q === 'n' ? 0 : 2);
      else put(kind, cx + sx * off, cz + sz * along, q === 'w' ? 1 : 3);
    }
    if (type.mid.length === 1) put(type.mid[0], cx, cz, rnd() * 2 | 0);
    else if (hallRoom && type.mid[0] === 'tavolo') for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) put('tavolo', cx + x, cz + z, 0);
    else type.mid.forEach((k, i) => put(k, cx + (i ? 1.5 : -1.5), cz, FURN[k][0] > FURN[k][1] ? 1 : 0));
  }

  // nomi unici, così ci si orienta ("Cantina blu")
  const count = {}; for (const r of rooms) { if (r.arena || r.secret) { r.tint = '#ffd23e'; continue; } const n = count[r.name] = (count[r.name] || 0) + 1; const [t, hex] = TINTS[(n - 1 + r.name.length) % TINTS.length]; r.tint = hex; r.name += ' ' + t; }
  // da ogni stanza, il lato che porta fuori per la via più breve
  const by = (c, r) => rooms[r * COLS + c], front = by(fc, ROWS - 1), line = [front]; front.out = 's'; front.steps = 0;
  for (const r of line) for (const [c2, r2, d] of [[r.c + 1, r.r, 'w'], [r.c - 1, r.r, 'e'], [r.c, r.r + 1, 'n'], [r.c, r.r - 1, 's']]) {
    if (c2 < 0 || r2 < 0 || c2 >= COLS || r2 >= ROWS || edges.get(key(id(r.c, r.r), id(c2, r2))) === 'wall') continue;
    const o = by(c2, r2); if (!o.out) { o.out = d; o.steps = r.steps + 1; line.push(o); }
  }
  for (const r of rooms) r.sides = { n: r.r ? edges.get(key(id(r.c, r.r - 1), id(r.c, r.r))) : 'wall', w: r.c ? edges.get(key(id(r.c - 1, r.r), id(r.c, r.r))) : 'wall' };
  const mods = ['niente', 'blackout', 'felice', 'bagnato'], mod = night < 2 || special ? 'niente' : mods[mulberry(seed ^ 77)() * 4 | 0];
  if (mod === 'blackout') for (const r of rooms) r.lit = r === front;

  // --- cortile e furgoni (cassone aperto verso il locale): due nella sfida Rossi contro Blu
  const tz = D + 9, trucks = (mode === 'duello' ? [-4.6, 4.6] : [0]).map(o => ({ x: doorX + o, z: tz, w: 3.4, d: 5.2, zone: { x0: doorX + o - 1.6, x1: doorX + o + 1.6, z0: tz - 2.5, z1: tz + 2.4 } })), truck = trucks[0], zone = truck.zone;
  const body = trucks.flatMap(({ x }) => [
    { x0: x - 1.9, x1: x - 1.7, z0: tz - 2.6, z1: tz + 2.6, h: 2.6 },
    { x0: x + 1.7, x1: x + 1.9, z0: tz - 2.6, z1: tz + 2.6, h: 2.6 },
    { x0: x - 1.9, x1: x + 1.9, z0: tz + 2.5, z1: tz + 4.9, h: 2.4 }]);
  const yard = { x0: doorX - 11, x1: doorX + 11, z1: D + 17 };
  const fence = [
    { x0: yard.x0 - .3, x1: yard.x0, z0: D, z1: yard.z1, h: 2.2 }, { x0: yard.x1, x1: yard.x1 + .3, z0: D, z1: yard.z1, h: 2.2 },
    { x0: yard.x0, x1: yard.x1, z0: yard.z1, z1: yard.z1 + .3, h: 2.2 },
    { x0: yard.x0 - .3, x1: 0, z0: D - .3, z1: D, h: 2.2 }, { x0: W, x1: Math.max(W, yard.x1) + .3, z0: D - .3, z1: D, h: 2.2 }].filter(f => f.x1 > f.x0);
  const gw = DOOR_W / 2, gate = secret ? [secret.vert ? { x0: secret.x - .3, x1: secret.x + .3, z0: secret.z - gw, z1: secret.z + gw, h: 2.6, gate: true } : { x0: secret.x - gw, x1: secret.x + gw, z0: secret.z - .3, z1: secret.z + .3, h: 2.6, gate: true }] : [];
  const colliders = [...walls, ...pillars, ...furniture, ...body, ...fence, ...gate];

  // --- oggetti: sempre almeno il doppio delle quote
  const q = quotas(night, players), items = [], nav = new Nav(colliders, { x: doorX, z: D - 1 }), wide = new Nav(colliders, { x: doorX, z: D - 1 }, .78);
  const place = (kind, inside = false) => {
    const r = ITEMS[kind].r;
    for (let i = 0; i < 80; i++) {
      const rm = pick(rooms); if (rm.arena !== inside || rm.secret) continue; if (rm.r === ROWS - 1 && rm.c === fc && kind !== 'boccale') continue;
      const p = { x: rm.cx + (rnd() - .5) * (S - 1.6), z: rm.cz + (rnd() - .5) * (S - 1.6) };
      const free = { ...p }; if (resolve(free, r + 0.2, colliders)) continue;
      const N = r > .5 ? wide : nav, n = N.pos(N.cell(p)); if (Math.hypot(n.x - p.x, n.z - p.z) > (r > .5 ? .4 : 1.2)) continue; // niente oggetti incastrati
      if (items.some(o => Math.hypot(o.x - p.x, o.z - p.z) < r + ITEMS[o.kind].r + 0.15)) continue;
      items.push({ kind, ...p }); return ITEMS[kind];
    }
    return null;
  };
  let L = 0, M = 0; if (special) for (const k of ['cassa', 'cassa', 'cassa', 'cassa', 'bottiglia', 'bottiglia', 'boccale', ...(boss ? [] : ['bottiglia', 'bottiglia', 'boccale', 'boccale', 'trofeo', 'liquore', 'cassa'])]) for (let i = 0; i < 4 && !place(k, true); i++) ;
  for (const k of ['fusto', 'cassa', 'cassa']) L += place(k)?.litres || 0;
  for (let g = 0; g < 200 && L < q.litres * 2.4; g++) L += place(pick(['fusto', 'fusto', 'cassa', 'cassa', 'cassa', 'bottiglia']))?.litres || 0;
  const loot = ['liquore', 'liquore', 'registratore', 'insegna', 'trofeo', 'gramofono', 'spillatore', 'flipper', 'alambicco'];
  for (let g = 0; g < 200 && M < q.money * 2.4; g++) M += place(pick(loot))?.value || 0;
  for (let i = 0; i < 10; i++) place(i % 2 ? 'boccale' : 'bottiglia');

  return { seed, night, mode, mod, venue, boss, arena, secret, name, rooms, walls, pillars, furniture, doors, colliders, items, trucks, truck, zone, yard, fence, doorX, quota: q,
    spawn: [0, 1, 2, 3].map(i => ({ x: doorX + (i - 1.5) * 1.3, z: D + 2.6 })) };
}
