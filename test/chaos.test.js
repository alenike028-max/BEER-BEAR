import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import * as Chaos from '../src/shared/chaos.js';
import { D } from '../src/shared/constants.js';
const setup = (n = 1) => {
  const sent = [], r = new Room('T', (id, m) => sent.push([id, m]), 42); for (let i = 0; i < n; i++) r.join('p' + i, 'O' + i);
  r.msg('p0', { t: 'start' }); r.monsters = []; r.evtCd = 1e9; r.t = 100; const p = r.players.get('p0'), q = r.players.get('p1');
  const cart = [...r.items.values()].find(i => i.kind === 'carrello'); return { r, sent, p, q, cart };
};
const run = (r, s) => { for (let i = 0; i < s * 20; i++) r.tick(); };
const hold = (r, p, k, x) => { const it = r.addItem(k, p.x, p.z - 1, x); r.msg(p.id, { t: 'grab' }); assert.equal(p.held, it.id); return it; };
const put = (p, x, z, yaw = 0) => Object.assign(p, { x, z, yaw });
const room = (r) => r.nav.pos(r.nav.cell({ x: r.level.doorX, z: 43 }));
const foe = (type, x, z, o = {}) => ({ type, x, z, yaw: 0, stun: 0, path: null, repath: 0, mode: 'wander', cd: 0, wind: 0, mem: 0, near: 0, ...o });

test('la birra agitata scoppia: stordisce i mostri, stende chi è vicino e sparisce', () => {
  const { r, p, q } = setup(2), c = room(r); put(p, r.level.doorX, D + 4); put(q, p.x + 1, p.z); const it = hold(r, p, 'cassa'); r.msg('p0', { t: 'use' }); assert.ok(it.fuse > 0);
  r.monsters = [foe('gnomo', p.x - 1.5, p.z)]; run(r, 3.2); assert.ok(!r.items.has(it.id)); assert.equal(p.held, 0); assert.ok(p.down > 0 && q.down > 0); assert.ok(r.monsters[0].stun > 0); assert.ok(p.hp >= 5 && c);
});
test('il carrello porta quattro pezzi, li scarica da solo nel furgone e resta utilizzabile', () => {
  const { r, p, cart } = setup(); const X = r.level.doorX;
  for (const k of ['cassa', 'trofeo', 'cassa', 'liquore']) { put(p, X, D + 4); Object.assign(cart, { x: X, z: D + 2.6 }); const it = r.addItem(k, X, D + 4.2, { by: ['p0'] }); p.held = it.id; r.msg('p0', { t: 'grab' }); assert.equal(it.cart, cart.id, k); }
  const extra = r.addItem('trofeo', X, D + 4.2, { by: ['p0'] }); p.held = extra.id; r.msg('p0', { t: 'grab' }); assert.ok(!extra.cart); assert.equal(p.held, 0); r.remove(extra);
  const z = r.level.zone; put(p, X, z.z0 - .6, Math.PI); Object.assign(cart, { x: X, z: z.z0 + .5, by: ['p0'] }); p.held = cart.id; run(r, 2);
  assert.equal(cart.cargo.length, 0); assert.equal(Math.round(r.litres), 24); assert.ok(r.money > 200); assert.ok(!cart.loaded && r.items.has(cart.id));
});
test('un amico sale sul carrello, viaggia con lui e scende', () => {
  const { r, p, q, cart } = setup(2); put(p, cart.x, cart.z + 1.2); r.msg('p0', { t: 'grab' }); assert.equal(p.held, cart.id); put(q, cart.x, cart.z - 1.4, Math.PI); r.msg('p1', { t: 'use' }); assert.equal(q.ride, cart.id);
  for (let i = 0; i < 20; i++) { r.msg('p0', { t: 'in', x: p.x + .15, z: p.z, yaw: 0, pitch: 0 }); r.msg('p1', { t: 'in', x: 1, z: 1, yaw: 2, pitch: 0 }); r.tick(); } assert.ok(Math.hypot(q.x - cart.x, q.z - cart.z) < .5); assert.ok(q.x > 5);
  r.msg('p1', { t: 'use' }); assert.equal(q.ride, 0);
});
test('l\'estintore respinge i mostri, fa schiuma e si scarica', () => {
  const { r, p } = setup(); put(p, r.level.doorX, D + 5); hold(r, p, 'estintore', { ch: 2 }); r.monsters = [foe('buttafuori', p.x, p.z - 2.5)]; r.msg('p0', { t: 'use' }); assert.ok(r.monsters[0].stun > 0); assert.ok(r.puddles.some(q => q.f));
  run(r, .5); r.msg('p0', { t: 'use' }); run(r, .5); const n = r.puddles.length; r.msg('p0', { t: 'use' }); assert.equal(r.puddles.length, n);
});
test('il barile mimo morde chi lo raccoglie, ma a panciate sputa un premio', () => {
  let { r, p } = setup(), c = room(r); for (const i of [...r.items.values()]) if (Math.hypot(i.x - c.x, i.z - c.z) < 5) r.remove(i); put(p, c.x, c.z); r.monsters = [foe('mimo', c.x, c.z - 1.3, { mode: 'finto', gift: true })]; r.msg('p0', { t: 'grab' }); assert.ok(p.hp < 100); assert.equal(r.monsters[0].mode, 'caccia');
  assert.equal(p.grip.k, 'morso'); run(r, 3); assert.equal(p.grip, null); put(p, c.x, c.z); p.down = 0;
  p.hp = 100; const m = r.monsters[0] = foe('mimo', c.x, c.z - 1.3, { mode: 'finto', gift: true }), n = r.items.size; r.msg('p0', { t: 'throw' }); assert.equal(r.items.size, n + 1); assert.equal(m.gift, false); assert.equal(p.hp, 100);
  run(r, 20); assert.equal(m.mode, 'finto');
});
test('il buttafuori caccia chi vede, ma non chi balla', () => {
  const { r, p, sent } = setup(), c = room(r); put(p, c.x, c.z); const m = foe('buttafuori', c.x, c.z - 2.5, { yaw: Math.PI }); r.monsters = [m];
  r.msg('p0', { t: 'emote', id: 'balla' }); run(r, 3); assert.ok(p.z < D && m.d === 1); run(r, 9); assert.ok(p.z > D, 'cacciato'); assert.equal(p.st.fuori, 1); assert.ok(p.alive && sent.length);
});
test('gli eventi partono, finiscono e il karaoke si stacca a panciate', () => {
  const { r, p } = setup(); for (const k of Object.keys(Chaos.EVENTS)) { Chaos.start(r, k); run(r, 1); assert.equal(r.snapshot().fx.k, k); run(r, Chaos.EVENTS[k].secs); assert.equal(r.evt, null); }
  assert.ok(r.puddles.length); Chaos.start(r, 'karaoke'); put(p, r.evt.x, r.evt.z); const m0 = r.money; r.msg('p0', { t: 'emote', id: 'balla' }); run(r, 3); assert.ok(r.money > m0); r.msg('p0', { t: 'throw' }); assert.equal(r.evt, null);
});
