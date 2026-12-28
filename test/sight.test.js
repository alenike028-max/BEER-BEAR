import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLevel } from '../src/shared/level.js';
import { sight, inSight } from '../src/client/sight.js';
import { S, COLS, ROWS, D } from '../src/shared/constants.js';
import { mulberry, segBlocked } from '../src/shared/physics.js';
const edgeOf = (lv) => (r, s) => { if (s === 'n' || s === 'w') return r.sides[s]; const o = lv.rooms.find(q => q.c === r.c + (s === 'e' ? 1 : 0) && q.r === r.r + (s === 's' ? 1 : 0)); return o ? o.sides[s === 's' ? 'n' : 'w'] : s === 's' && r.steps === 0 ? 'door' : 'wall'; };
test('nessuna stanza in vista viene nascosta, e quasi tutte le altre sì', () => {
  const rnd = mulberry(9); let hid = 0, tot = 0, rays = 0;
  for (let i = 0; i < 40; i++) {
    const lv = generateLevel(500 + i * 31, 1 + i % 12, 1), E = edgeOf(lv), walls = [...lv.walls, ...lv.colliders.filter(c => c.gate)];
    for (let k = 0; k < 25; k++) {
      const out = k % 6 === 5, x = out ? lv.doorX + (rnd() - .5) * 16 : .3 + rnd() * (S * COLS - .6), z = out ? D + .5 + rnd() * 14 : .3 + rnd() * (D - .6), set = sight(lv, E, x, z, 99);
      for (let j = 0; j < 120; j++) { const X = .4 + rnd() * (S * COLS - .8), Z = .4 + rnd() * (D - .8); if (segBlocked(x, z, X, Z, walls)) continue; rays++; assert.ok(set.has(lv.rooms[(Z / S | 0) * COLS + (X / S | 0)]), `livello ${i} da ${x.toFixed(1)},${z.toFixed(1)} a ${X.toFixed(1)},${Z.toFixed(1)}`); assert.ok(inSight(lv, set, X, Z)); }
      tot += COLS * ROWS; hid += COLS * ROWS - set.size;
    }
  }
  assert.ok(rays > 5000, 'prove ' + rays); assert.ok(hid / tot > .6, 'nascoste ' + (hid / tot).toFixed(2));
});
