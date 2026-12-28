import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import { generateLevel } from '../src/shared/level.js';
import { BOSSES, bossOf } from '../src/shared/constants.js';
import * as Boss from '../src/shared/boss.js';

const setup = (n = 5, crew = 1) => {
  const evs = [], r = new Room('BOSS', (id, m) => { if (id === 'p0' && m.ev) evs.push(...m.ev); }, 7);
  for (let i = 0; i < crew; i++) r.join('p' + i, 'Orso' + i);
  r.msg('p0', { t: 'from', n }); r.msg('p0', { t: 'start' }); const b = Boss.alive(r); r.monsters = r.monsters.filter(m => m.boss); r.t = 20;
  return { r, b, evs, p: r.players.get('p0'), a: r.level.arena };
};
const run = (r, s) => { for (let i = 0; i < s * 20; i++) r.tick(); };
const act = (r, b, k) => { Object.assign(b, { mode: 'lotta', act: k, wind: .05, cd: 9, daze: 0 }); };

test('ogni cinque notti c\'è un boss, con la sua sala libera e le birre da lanciare', () => {
  assert.deepEqual([4, 5, 10, 15, 20].map(bossOf), [null, 're', 'capitano', 'dj', 're']);
  for (let s = 1; s < 60; s++) { const l = generateLevel(s * 77, 5 * (1 + s % 3), 1), A = l.arena; assert.equal(l.rooms.filter(r => r.arena).length, 4); assert.ok(l.items.filter(i => ['cassa', 'bottiglia'].includes(i.kind) && i.x > A.x0 && i.x < A.x1 && i.z > A.z0 && i.z < A.z1).length >= 4, 'seme ' + s); }
});
test('col boss in piedi il furgone non parte; a terra lascia la corona e si va', () => {
  const { r, b, p, evs } = setup(); r.money = 1e5; r.litres = 1e4; p.x = r.level.doorX; p.z = 53; r.msg('p0', { t: 'horn' }); assert.equal(r.phase, 'playing');
  Boss.hit(r, b, 1e4, p); run(r, .1); assert.ok(evs.some(e => e.e === 'bossko')); assert.ok([...r.items.values()].some(i => i.kind === 'corona'));
  r.msg('p0', { t: 'horn' }); assert.equal(r.phase, 'shop'); assert.ok(r.result.prova && r.result.bossDown); assert.equal(r.night, 6);
});
test('dorme finché non si entra, poi si sveglia', () => {
  const { r, b, p, a } = setup(); run(r, 3); assert.equal(b.mode, 'dorme'); p.x = a.cx - 5; p.z = a.cz - 5; run(r, .2); assert.equal(b.mode, 'lotta');
});
test('la carica contro il muro lo stordisce, e stordito incassa di più', () => {
  const { r, b, p, a } = setup(); p.x = a.cx - 5; p.z = a.cz - 5; act(r, b, 'carica'); b.x = a.x0 + 3; b.z = a.cz; // tra due porte, sempre muro
   b.yaw = Math.PI / 2; b.wind = .01; r.tick(); run(r, 1); assert.ok(b.daze > 0);
  const h = b.hp; Boss.hit(r, b, 10, p); assert.equal(h - b.hp, 16);
});
test('birra agitata e panciate fanno male al boss, ma non lo spostano né lo bloccano', () => {
  const { r, b, p, a } = setup(); b.mode = 'lotta'; b.cd = 9; const h = b.hp; r.addItem('cassa', b.x + 1, b.z, { fuse: .05 }); run(r, .2); assert.ok(b.hp < h - 25); assert.equal(b.stun, 0);
  const h2 = b.hp; p.x = b.x; p.z = b.z + 1.6; p.yaw = 0; r.msg('p0', { t: 'throw' }); assert.equal(h2 - b.hp, 4);
});
test('l\'onda del DJ risparmia chi balla e stende chi sta fermo', () => {
  for (const balla of [true, false]) { const { r, b, p, a } = setup(15); b.x = a.cx + 5; b.z = a.cz + 2; p.x = a.cx + 5; p.z = a.cz + 6; act(r, b, 'onda'); if (balla) p.dance = r.now + 9; const h = p.hp; run(r, 1.2); assert.equal(p.hp === h, balla); }
});
test('ogni mossa di ogni boss finisce e il boss resta nei muri', () => {
  for (const [i, k] of Object.keys(BOSSES).entries()) { const { r, b, p, a } = setup(5 * (i + 1)); for (const m of [...BOSSES[k].moves, 'pestone']) { p.hp = 999; p.alive = true; p.down = 0; p.x = a.cx - 4; p.z = a.cz - 4; act(r, b, m); run(r, 3.2); assert.notEqual(b.act, m, m); assert.ok(b.x > 0 && b.x < 45 && b.z > 0 && b.z < 45); } }
});
test('la partenza da un\'altra notte la sceglie solo il capo, e solo tra quelle previste', () => {
  const r = new Room('X', () => {}, 3); r.join('a', 'A'); r.join('b', 'B'); r.msg('b', { t: 'from', n: 5 }); assert.equal(r.night, 1); r.msg('a', { t: 'from', n: 7 }); assert.equal(r.night, 1); r.msg('a', { t: 'from', n: 10 }); assert.equal(r.night, 10); assert.equal(r.up.forza, 2); r.msg('a', { t: 'from', n: 1 }); assert.equal(r.up.forza, 0);
});
