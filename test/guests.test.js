import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import * as G from '../src/shared/guests.js';
import { segBlocked } from '../src/shared/physics.js';

const setup = (seed = 7, night = 1, n = 1) => {
  const evs = [], r = new Room('T', () => {}, seed); for (let i = 0; i < n; i++) r.join('p' + i, 'O' + i);
  if (night > 1) { r.night = night; r.newLevel(); } r.phase = 'playing'; r.evtCd = 1e9; const ev = r.ev.bind(r); r.ev = (e, d) => { evs.push([e, d]); ev(e, d); };
  return { r, evs, p: r.players.get('p0'), has: (e) => evs.filter(q => q[0] === e).map(q => q[1]) };
};
const calm = (r) => { r.monsters = []; };
const run = (r, s) => { for (let i = 0; i < s * 20; i++) r.tick(); };
/** Mette p davanti a un cliente del tipo voluto, che ordina `o`. */
const seat = (o = 'boccale', k = 'ragioniere', s = 1, q = setup()) => {
  const { r, p } = q; calm(r); const g = r.guests[0]; r.guests = [g]; g.k = k; g.s = s; g.o = o; g.t = G.PATIENCE;
  for (const [dx, dz] of [[0, 1.8], [0, -1.8], [1.8, 0], [-1.8, 0]]) if (!segBlocked(g.x + dx, g.z + dz, g.x, g.z, r.cols)) { p.x = g.x + dx; p.z = g.z + dz; p.yaw = Math.atan2(dx, dz); break; }
  const hold = (kind) => { const it = r.addItem(kind, p.x, p.z); it.by = ['p0']; it.last = 'p0'; p.held = it.id; return it; }; return { ...q, g, hold };
};

test('ogni notte ci sono clienti raggiungibili, mai all\'ingresso o nella sala del boss', () => {
  for (let s = 1; s < 25; s++) for (const n of [1, 4, 5]) {
    const { r } = setup(s, n); assert.equal(r.guests.length, n < 3 ? 2 : 3); assert.equal(new Set(r.guests.map(g => g.k)).size, r.guests.length);
    for (const g of r.guests) { assert.ok(r.nav.path(g, { x: r.level.doorX, z: 44 }).length, 'ci si arriva'); const a = r.level.arena; assert.ok(!a || !(g.x > a.x0 && g.x < a.x1 && g.z > a.z0 && g.z < a.z1)); }
  }
  const { r } = setup(); r.phase = 'lobby'; r.join('b', 'B'); r.msg('p0', { t: 'mode', v: 'duello' }); assert.equal(r.guests.length, 0); assert.equal(new Room('G', () => {}, 1, null, true).guests.length, 0);
});
test('ordina quando ti vede, e solo cose che ci sono', () => {
  const { r, p, g, has } = seat('', 'ragioniere', 0); r.tick(); assert.equal(g.s, 1); const o = has('ordine')[0]; assert.equal(o.o, g.o); assert.ok([...r.items.values()].some(i => i.kind === g.o));
  for (const i of [...r.items.values()]) if (i.kind === o.o) r.remove(i); r.tick(); assert.equal(has('ordine').length, 2); assert.notEqual(g.o, o.o, 'se finisce, cambia idea');
  for (const i of [...r.items.values()]) r.remove(i); r.tick(); assert.equal(r.guests.length, 0); assert.equal(has('addio')[0].why, 'niente'); assert.ok(p.alive);
});
test('servito con E: consuma la birra e ringrazia', () => {
  const { r, p, g, hold, has } = seat(), wrong = hold('bottiglia'); r.msg('p0', { t: 'grab' }); assert.equal(r.guests.length, 1); assert.equal(p.held, 0, 'quella sbagliata si posa e basta'); r.remove(wrong);
  const it = hold('boccale'), m = r.money; r.msg('p0', { t: 'grab' }); assert.equal(r.guests.length, 0); assert.ok(!r.items.has(it.id)); assert.equal(p.held, 0); assert.equal(r.money - m, 135); assert.equal(p.st.serviti, 1); assert.equal(has('servito')[0].k, g.k);
});
test('vale anche lanciargliela, ma non quella che era già lì', () => {
  const { r, g } = seat(); r.addItem('boccale', g.x + .5, g.z); r.tick(); assert.equal(r.guests.length, 1);
  r.addItem('boccale', g.x + .4, g.z, { last: 'p0' }); r.tick(); assert.equal(r.guests.length, 0);
});
test('Nonna addormenta e cura, il Facchino carica il pezzo migliore', () => {
  const q = seat('boccale', 'nonna'); q.r.monsters = [{ type: 'mastro', x: 1, z: 1, stun: 0, mode: 'hunt', wind: 0, cd: 0 }]; q.p.hp = 20; q.hold('boccale'); q.r.msg('p0', { t: 'grab' }); assert.equal(q.r.monsters[0].stun, 15); assert.equal(q.p.hp, 70);
  const f = seat('boccale', 'facchino'), n = [...f.r.items.values()].filter(i => i.loaded).length; f.hold('boccale'); f.r.msg('p0', { t: 'grab' }); const up = [...f.r.items.values()].filter(i => i.loaded); assert.equal(up.length, n + 1); assert.equal(f.has('servito')[0].what, up[0].kind); assert.ok(f.r.money > 100); assert.equal(f.p.st.carichi, 0);
});
test('ignorato si arrabbia, insegue, e si calma in tre modi', () => {
  const q = seat(), { r, p, g, has } = q; g.t = .1; run(r, .3); assert.equal(g.s, 2); assert.equal(has('furia').length, 1); q.hold('cassa'); run(r, 6); assert.ok(p.hp < 100 && p.hp >= 5); assert.equal(p.held, 0, 'fa cadere quello che porti'); assert.ok(p.alive);
  p.hp = 6; for (let i = 0; i < 20; i++) { g.cd = 0; p.hurtCd = 0; run(r, .5); } assert.ok(p.alive, 'non manda al tappeto');
  r.push(p, 60, 1, -1, 1.2, 'panciata'); if (!segBlocked(p.x, p.z, g.x, g.z, r.cols)) assert.ok(g.stun > 2); g.x = p.x; g.z = p.z - 1; g.path = null; r.msg('p0', { t: 'spell', id: 'luce' }); assert.equal(r.guests.length, 0); assert.equal(has('addio')[0].why, 'luce');
  const s = seat('boccale', 'ragioniere', 2); s.hold('boccale'); const m = s.r.money; s.r.msg('p0', { t: 'grab' }); assert.equal(s.r.guests.length, 0); assert.equal(s.r.money, m, 'fa pace, ma niente mancia');
  const t = seat('boccale', 'nonna', 2); t.g.t = .1; run(t.r, .3); assert.equal(t.has('addio')[0].why, 'stanco');
});
