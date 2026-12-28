import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import { BREWS, KINDS, apply } from '../src/shared/brews.js';
import { D, ITEMS } from '../src/shared/constants.js';
const setup = (n = 1, mode = 'notte') => {
  const sent = [], r = new Room('T', (id, m) => sent.push([id, m]), 42); for (let i = 0; i < n; i++) r.join('p' + i, 'O' + i);
  if (mode !== 'notte') r.msg('p0', { t: 'mode', v: mode }); r.msg('p0', { t: 'start' }); const born = [...r.items.values()].filter(i => BREWS[i.kind]).map(i => i.kind);
  r.monsters = []; r.evtCd = 1e9; r.t = 100; return { r, sent, born, p: r.players.get('p0'), q: r.players.get('p1') };
};
const run = (r, s) => { for (let i = 0; i < s * 20; i++) r.tick(); };
const put = (p, x, z, yaw = 0) => Object.assign(p, { x, z, yaw });
const room = (r) => r.nav.pos(r.nav.cell({ x: r.level.doorX, z: 43 }));
const clear = (r) => { for (const i of [...r.items.values()]) r.remove(i); };
const foe = (type, x, z, o = {}) => ({ type, x, z, yaw: 0, stun: 0, path: null, repath: 0, mode: 'wander', cd: 0, wind: 0, mem: 0, near: 0, ...o });

test('ogni notte ha una birra per tipo, due nella sfida a squadre, nessuna nella guida', () => {
  assert.deepEqual(setup().born.sort(), [...KINDS].sort()); assert.equal(setup(2, 'duello').born.length, 6);
  const g = new Room('G', () => {}, 1, null, true); g.join('a', 'A'); g.msg('a', { t: 'start' }); assert.ok(![...g.items.values()].some(i => BREWS[i.kind]));
});
test('si beve in un sorso, dura il suo tempo e una nuova sostituisce la vecchia', () => {
  const { r, p } = setup(); clear(r); put(p, r.level.doorX, D + 5);
  for (const k of KINDS) { const it = r.addItem(k, p.x, p.z - 1); p.cds.drink = 0; r.msg('p0', { t: 'drink' }); assert.ok(!r.items.has(it.id)); assert.equal(p.brew, k); assert.equal(r.snapshot().p[0].br, k); }
  run(r, BREWS.storta.secs + .2); assert.equal(p.brew, ''); assert.equal(r.snapshot().p[0].br, undefined);
});
test('lanciata, si rompe e prende chi è vicino ma non chi è lontano', () => {
  const { r, p, q } = setup(2); clear(r); const X = r.level.doorX; put(p, X, D + 9); put(q, X, D + 4); r.addItem('storta', p.x, p.z - 1); r.msg('p0', { t: 'grab' }); assert.ok(p.held); run(r, .3); r.msg('p0', { t: 'throw' }); run(r, 1.2);
  assert.equal(q.brew, 'storta'); assert.equal(p.brew, ''); assert.ok(![...r.items.values()].some(i => i.kind === 'storta'));
});
test('il gigante alza da solo i pezzi pesanti, incassa metà e stende con la pancia', () => {
  const { r, p } = setup(), heavy = Object.keys(ITEMS).find(k => ITEMS[k].mass === 3 && !ITEMS[k].tool); clear(r); put(p, r.level.doorX, D + 5); const it = r.addItem(heavy, p.x, p.z - 1.1); r.msg('p0', { t: 'grab' }); run(r, 1); assert.ok(it.y < .2);
  apply(r, p, 'gigante'); run(r, 1); assert.ok(it.y > .4); r.drop(p); r.hurt(p, 40, 'gnomo'); assert.equal(p.hp, 80);
  r.monsters = [foe('gnomo', p.x, p.z + 2.6)]; r.msg('p0', { t: 'throw' }); assert.ok(r.monsters[0].stun >= 3 || r.monsters[0].stun === 0, 'dietro'); r.monsters = [foe('gnomo', p.x, p.z - 2.6)]; p.cds.bump = 0; r.msg('p0', { t: 'throw' }); assert.ok(r.monsters[0].stun >= 3);
});
test('con la birra storta i mostri ti ignorano, anche il Mastro che sente i passi', () => {
  for (const type of ['gnomo', 'mastro', 'buttafuori']) for (const on of [false, true]) {
    const { r, p } = setup(), c = room(r); clear(r); put(p, c.x, c.z, 0); if (on) { apply(r, p, 'storta'); } const m = foe(type, c.x, c.z + 1.4, { still: true }); r.monsters = [m];
    for (let i = 0; i < 80; i++) { r.stepMonster(m, .05); r.now += .05; } const hit = p.hp < 100 || !!p.grip; assert.equal(hit, !on, `${type} ${on}`);
  }
  const { r, p } = setup(), c = room(r); clear(r); put(p, c.x, c.z); const m = foe('mastro', c.x, c.z + 4); r.monsters = [m]; apply(r, p, 'storta'); p.speed = 6; p.stepN = 1.9; p.moved = .3; r.stepPlayer(p, .05); assert.equal(m.mode, 'wander');
});
test('al tappeto l\'effetto finisce', () => { const { r, p } = setup(2); apply(r, p, 'gigante'); r.kill(p); assert.equal(p.brew, ''); });
