/** Stanza segreta: una per notte dalla seconda in poi, chiusa da una bottigliera finta. Si apre a panciate o con SPINGI. */
import { S, COLS, ROWS, fwd } from './constants.js';
export const NAME = 'Stanza segreta';
const DIR = { n: [0, -1, 2], s: [0, 1, 0], w: [-1, 0, 3], e: [1, 0, 1] };
/** Sceglie la stanza e chiude i suoi passaggi, senza isolare nessun'altra. Cambia `edges`; torna { c, r, x, z, rot, vert } o null. */
export function carve(rnd, edges, key, { fc, inA }) {
  const id = (c, r) => r * COLS + c, front = id(fc, ROWS - 1), near = (c, r) => Object.values(DIR).map(([dx, dz, rot]) => ({ c: c + dx, r: r + dz, dx, dz, rot })).filter(q => q.c >= 0 && q.r >= 0 && q.c < COLS && q.r < ROWS), type = (c, r, q) => edges.get(key(id(c, r), id(q.c, q.r)));
  const list = []; for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) if (!inA(c, r) && !near(c, r).some(q => type(c, r, q) === 'open' || id(q.c, q.r) === front)) list.push([rnd(), c, r]);
  for (const [, c, r] of list.sort((a, b) => a[0] - b[0])) {
    const me = id(c, r), seen = new Set([front]), line = [[fc, ROWS - 1]];
    for (const [a, b] of line) for (const q of near(a, b)) { const k = id(q.c, q.r); if (k !== me && !seen.has(k) && type(a, b, q) !== 'wall') { seen.add(k); line.push([q.c, q.r]); } }
    if (seen.size < COLS * ROWS - 1) continue;
    const ways = near(c, r).filter(q => type(c, r, q) === 'door' && !inA(q.c, q.r)); if (!ways.length) continue;
    const w = ways[rnd() * ways.length | 0]; for (const q of near(c, r)) edges.set(key(me, id(q.c, q.r)), q.rot === w.rot ? 'secret' : 'wall');
    return { c, r, x: (c + .5 + w.dx / 2) * S, z: (r + .5 + w.dz / 2) * S, rot: w.rot, vert: !!w.dx, cx: (c + .5) * S, cz: (r + .5) * S };
  }
  return null;
}
export const LOOT = ['oro', 'liquore', 'liquore', 'cassa', 'fusto'];
/** L'orso p, con una spinta larga `range`, sfonda la bottigliera? */
export function hits(p, s, range, cone) { const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz), [fx, fz] = fwd(p.yaw); return d < Math.min(range, 4) && (d < .9 || (dx * fx + dz * fz) / d >= Math.min(cone, .35)); }
/** Toglie il passaggio chiuso dal livello: uguale su server e client. */
export function unlock(level) { level.secret.open = true; level.colliders = level.colliders.filter(c => !c.gate); }
