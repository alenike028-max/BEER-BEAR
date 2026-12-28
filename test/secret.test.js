import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLevel } from '../src/shared/level.js';
import { Nav } from '../src/shared/nav.js';
import { Room } from '../src/shared/room.js';
import { unlock, LOOT } from '../src/shared/secret.js';
import { D } from '../src/shared/constants.js';
const nav = (l) => new Nav(l.colliders, { x: l.doorX, z: D - 1 }), inside = (n, s) => { const q = n.pos(n.cell({ x: s.cx, z: s.cz })); return Math.hypot(q.x - s.cx, q.z - s.cz) < 1; };

test('la stanza segreta è chiusa finché non si sfonda, e le altre restano raggiungibili', () => {
  let found = 0; for (let i = 0; i < 120; i++) {
    const l = generateLevel(1000 + i * 77, 2 + i % 14, 1 + i % 4); if (!l.secret) continue; found++;
    const n = nav(l); assert.equal(inside(n, l.secret), false); assert.ok(!l.items.some(o => Math.hypot(o.x - l.secret.cx, o.z - l.secret.cz) < 4));
    for (const r of l.rooms) if (!r.secret) assert.ok(n.path({ x: r.cx + 2, z: r.cz + 2 }, { x: l.doorX, z: D - 1 }), r.name);
    for (const r of l.rooms) assert.ok(r.out, 'via d\'uscita da ' + r.name); unlock(l); assert.equal(inside(nav(l), l.secret), true);
  } assert.ok(found > 105, 'trovate ' + found);
});
test('niente stanza segreta alla prima notte e nelle modalità di squadra', () => { assert.equal(generateLevel(5, 1).secret, null); for (const m of ['duello', 'rissa', 'traditore']) assert.equal(generateLevel(5, 4, 3, m).secret, null); });
test('la panciata apre, il bottino compare una volta sola e si può prendere', () => {
  const out = [], r = new Room('ABCD', (id, m) => out.push(m)); r.join('a', 'A', {}); r.night = 3; do r.newLevel(); while (!r.level.secret); r.phase = 'playing'; r.monsters = [];
  const s = r.level.secret, p = r.players.get('a'), n = r.items.size, d = [[0, 1], [1, 0], [0, -1], [-1, 0]][s.rot];
  Object.assign(p, { x: s.x + d[0] * 1.3, z: s.z + d[1] * 1.3, yaw: Math.atan2(d[0], d[1]) + Math.PI }); r.msg('a', { t: 'throw' }); assert.ok(!s.open, 'di spalle non si apre');
  p.cds.bump = 0; p.yaw += Math.PI; r.msg('a', { t: 'throw' }); assert.ok(s.open); assert.equal(r.items.size, n + LOOT.length); assert.equal(r.snapshot().so, 1); assert.ok(r.events.some(e => e.e === 'segreta'));
  p.cds.bump = 0; r.msg('a', { t: 'throw' }); assert.equal(r.items.size, n + LOOT.length);
  for (const o of [...r.items.values()].slice(-LOOT.length)) assert.ok(r.nav.path(p, o), o.kind);
  const oro = [...r.items.values()].find(i => i.kind === 'oro'); assert.equal(oro.value, 350); p.x = oro.x + .8; p.z = oro.z; p.yaw = Math.PI / 2; r.msg('a', { t: 'grab' }); assert.equal(p.held, oro.id);
});
