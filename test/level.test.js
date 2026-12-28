import { unlock } from '../src/shared/secret.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLevel } from '../src/shared/level.js';
import { Nav } from '../src/shared/nav.js';
import { moveCircle, segBlocked } from '../src/shared/physics.js';
import { ITEMS, W, D } from '../src/shared/constants.js';

test('ogni stanza e ogni oggetto si raggiungono dalla porta', () => {
  const venues = new Set();
  for (let s = 1; s <= 400; s++) {
    const l = generateLevel(s * 7919, 1 + s % 12, 1 + s % 4), nav = new Nav(l.colliders, { x: l.doorX, z: 44 });
    venues.add(l.venue);
    const door = { x: l.doorX, z: 44 };
    for (const it of l.items) {
      const p = nav.path(door, it);
      assert.ok(p, `seed ${s}: ${it.kind}`);
      const e = p[p.length - 1];
      assert.ok(Math.hypot(e.x - it.x, e.z - it.z) < 1.5, `seed ${s}: ${it.kind} lontano dal percorso`);
    }
    const open = l.secret ? (unlock(l), new Nav(l.colliders, door)) : nav; for (const r of l.rooms) { const g = { x: r.cx + 3.2, z: r.cz }, e = open.path(door, g).at(-1); assert.ok(Math.hypot(e.x - g.x, e.z - g.z) < 2.5, `seed ${s} stanza ${r.name}`); }
  }
  assert.equal(venues.size, 6);
});
test('in mappa c\'è almeno il doppio delle quote', () => {
  for (let s = 1; s <= 60; s++) {
    const l = generateLevel(s * 31, 1 + s % 16, 1 + s % 4);
    const L = l.items.reduce((a, i) => a + ITEMS[i.kind].litres, 0), M = l.items.reduce((a, i) => a + ITEMS[i.kind].value, 0);
    assert.ok(L >= l.quota.litres * 2 && M >= l.quota.money * 2, `seed ${s}: ${L}/${l.quota.litres} ${M}/${l.quota.money}`);
  }
});
test('stesso seme, stesso locale', () => assert.deepEqual(generateLevel(5, 2, 2), generateLevel(5, 2, 2)));
test('i muri fermano anche chi va velocissimo', () => {
  const l = generateLevel(9, 1, 1), p = { x: 4.5, z: 1 };
  assert.ok(moveCircle(p, -30, 0, .2, l.colliders)); assert.ok(p.x > 0);
  assert.ok(segBlocked(1, 1, -3, 1, l.colliders)); assert.ok(W === 45);
});
test('i cartelli portano sempre all\'uscita', () => {
  for (let s = 1; s < 80; s++) { const l = generateLevel(s * 101, s % 9 + 1, 1); for (let r of l.rooms) { let n = 0; while (r.steps > 0) { const [dc, dr] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[r.out]; r = l.rooms.find(q => q.c === r.c + dc && q.r === r.r + dr); assert.ok(r && ++n < 30); } assert.equal(r.out, 's'); } }
});

test('gli oggetti grossi hanno sempre una strada larga fino alla porta', () => {
  let big = 0;
  for (let s = 1; s <= 60; s++) {
    const l = generateLevel(s * 991, 1 + s % 3, 1), wide = new Nav(l.colliders, { x: l.doorX, z: D - 1 }, .7);
    for (const i of l.items) if (ITEMS[i.kind].r > .5) { big++; const n = wide.pos(wide.cell(i)); assert.ok(Math.hypot(n.x - i.x, n.z - i.z) <= .75, `${i.kind} incastrato, seme ${s}`); }
  }
  assert.ok(big > 60, 'gli oggetti grossi ci sono: ' + big);
});
