import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import * as Grip from '../src/shared/grip.js';
import { D } from '../src/shared/constants.js';
const setup = (n = 1) => { const sent = [], r = new Room('T', (id, m) => sent.push([id, m]), 42); for (let i = 0; i < n; i++) r.join('p' + i, 'O' + i); r.msg('p0', { t: 'start' }); r.monsters = []; r.guests = []; r.evtCd = 1e9; r.t = 100; return { r, sent, p: r.players.get('p0'), q: r.players.get('p1') }; };
const foe = (r, type, x, z, o = {}) => { const m = { type, x, z, yaw: 0, stun: 0, path: null, repath: 0, mode: 'wander', cd: 0, wind: 0, mem: 0, near: 0, heard: 0, wait: 0, ...o }; r.monsters = [m]; return m; };
const run = (r, s, f) => { for (let i = 0; i < s * 20; i++) { r.tick(); f?.(); } };
const far = (r) => { const q = [...r.level.rooms].sort((a, b) => a.cz - b.cz)[0]; return r.nav.pos(r.nav.cell({ x: q.cx, z: q.cz })); };
test('il buttafuori ti trascina davvero fino alla porta, senza salti, e ti lancia in cortile', () => {
  const { r, p } = setup(), c = far(r); Object.assign(p, c); const m = foe(r, 'buttafuori', c.x, c.z - 1, {}); assert.ok(Grip.grab(r, p, 'porta', m));
  let big = 0, ox = p.x, oz = p.z, high = 0, t = 0; const seen = new Set();
  run(r, 12, () => { big = Math.max(big, Math.hypot(p.x - ox, p.z - oz)); ox = p.x; oz = p.z; if (p.grip) { t += .05; seen.add(p.grip.k); high = Math.max(high, Grip.pack(r, p)[2]); assert.ok(p.grip.k === 'volo' || Math.hypot(p.x - m.x, p.z - m.z) < 1.8); } });
  assert.deepEqual([...seen], ['porta', 'lancia', 'volo']); assert.ok(big < 1.6, 'salto di ' + big); assert.ok(high > 1.5); assert.ok(t < 9, 'dura ' + t); assert.ok(p.z > D + 2 && p.alive); assert.equal(p.st.fuori, 1); assert.equal(p.grip, null); assert.ok(!m.grab);
});
test('nella presa non ci si muove, ma a furia di strattoni ci si libera', () => {
  const { r, p } = setup(), c = far(r); Object.assign(p, c); const m = foe(r, 'buttafuori', c.x, c.z - 1); Grip.grab(r, p, 'porta', m); run(r, .2); const x = p.x; r.msg('p0', { t: 'in', x: p.x + 1, z: p.z, yaw: 0, pitch: 0 }); assert.equal(p.x, x);
  for (let i = 0; i < Grip.FREE.porta; i++) { r.msg('p0', { t: 'throw' }); r.msg('p0', { t: 'throw' }); run(r, .1); } assert.equal(p.grip, null); assert.ok(m.stun > 0 && !m.grab); assert.equal(p.st.fuori, 0);
});
test('un amico ti libera con la panciata', () => {
  const { r, p, q } = setup(2), c = far(r); Object.assign(p, c); const m = foe(r, 'mastro', c.x, c.z - .9); Grip.grab(r, p, 'gola', m); Object.assign(q, { x: m.x, z: m.z + 1.2, yaw: 0 }); r.msg('p1', { t: 'throw' }); run(r, .1); assert.equal(p.grip, null); assert.ok(!m.grab);
});
test('ogni presa finisce da sola e chi esce non lascia il mostro bloccato', () => {
  for (const [k, type] of [['gola', 'mastro'], ['morso', 'mimo'], ['faccia', 'gnomo']]) { const { r, p } = setup(), c = far(r); Object.assign(p, c); const m = foe(r, type, c.x, c.z - .9); assert.ok(Grip.grab(r, p, k, m)); run(r, 2.6); assert.notEqual(p.grip?.k, k); assert.ok(!m.grab, k); assert.ok(p.alive && Number.isFinite(p.x)); }
  const { r, p } = setup(2), c = far(r); Object.assign(p, c); const m = foe(r, 'buttafuori', c.x, c.z - 1); Grip.grab(r, p, 'porta', m); r.leave('p0'); run(r, .2); assert.ok(!m.grab);
});
test('lo stato delle prese arriva a tutti', () => { const { r, p, sent } = setup(2), c = far(r); Object.assign(p, c); foe(r, 'mastro', c.x, c.z - .9); Grip.grab(r, p, 'gola', r.monsters[0]); sent.length = 0; r.tick(); const s = sent.find(([id, m]) => id === 'p1' && m.t === 's')[1]; assert.equal(s.p[0].gr[0], 'gola'); assert.equal(s.p[0].gr[1], 0); assert.equal(s.m[0].gb, 'gola'); });
