import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import { STEPS, HP_MIN } from '../src/shared/guide.js';

function start() {
  const r = new Room('SOLO', () => {}, 7, null, true); r.join('io', 'Prova'); r.msg('io', { t: 'start' });
  const p = r.players.get('io');
  const run = (n = 1) => { for (let i = 0; i < n; i++) r.tick(); };
  const face = (q) => { p.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)); };
  /** Cammina davvero, con i limiti di velocità e i muri del gioco. */
  const walk = (goal, stop = 1.2, sneak = false, until = () => false) => {
    const door = { x: r.level.doorX, z: 44 }, path = []; const out = (q) => q.z > 44.5;
    if (out(p) !== out(goal)) path.push(...(out(p) ? [door] : [...(r.nav.path(p, door) || []), { x: door.x, z: 46.5 }]));
    if (!out(goal)) path.push(...r.nav.path(out(p) ? door : p, goal)); path.push(goal);
    for (let n = 0; n < 2000 && path.length && !until(); n++) {
      const q = path[0], d = Math.hypot(q.x - p.x, q.z - p.z); if (Math.hypot(goal.x - p.x, goal.z - p.z) < stop) break; if (d < .3) { path.shift(); continue; }
      const k = Math.min(d, (sneak ? 1.7 : 3) * .05) / d; r.msg('io', { t: 'in', x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)), pitch: 0, sneak }); run();
    }
    face(goal); run();
  };
  return { r, p, run, walk, face, at: (t) => assert.equal(STEPS[r.guide.i].t, t) };
}

test('la prima notte guidata si completa giocando, passo per passo', () => {
  const { r, p, run, walk, face, at } = start(), T = r.level.truck, bay = { x: T.x, z: T.z - .9 };
  assert.deepEqual(r.level.quota, { litres: 15, money: 120 }); at('Muoviti');
  run(20); at('Muoviti'); walk({ x: p.x + 4, z: p.z + 1 }, .4); at('Entra nel locale');
  walk({ x: T.x, z: 43 }, .5); at('Prendi la birra');
  const take = (kind) => { const it = [...r.items.values()].find(i => i.kind === kind && !i.loaded); walk(it, 1.4); face(it); r.msg('io', { t: 'grab' }); run(); assert.equal(p.held, it.id, `presa: ${kind}`); return it; };
  const load = () => { walk(bay, .3); r.msg('io', { t: 'grab' }); run(30); assert.equal(p.held, 0); };
  take('cassa'); at('Portala al furgone'); load(); at('Bevi un sorso');
  walk(r.guide.to, 1.2); r.msg('io', { t: 'drink' }); run(); at('In punta di zampe');
  walk(r.guide.loot, 1.3, true); at('Prendi il bottino'); assert.notEqual(r.monsters[0].mode, 'hunt', 'in punta di zampe il Mastro non sente');
  const c = r.guide.to; face(c); r.msg('io', { t: 'grab' }); run(); at('Fiuta la strada');
  r.msg('io', { t: 'fiuta' }); run(); at('Carica il bottino'); load(); at('Ferma il ladro');
  const thief = r.monsters.find(m => m.type === 'procione'); assert.ok(thief.carry); run(60); assert.ok(thief.carry, 'aspetta la panciata');
  walk(thief, 1.3); r.msg('io', { t: 'throw' }); run(); at('Riempi il furgone'); run(10);
  take('cassa'); load(); at('Suona il clacson');
  walk({ x: T.x, z: T.z - 4 }, .4); r.msg('io', { t: 'horn' }); run();
  assert.equal(r.phase, 'over'); assert.ok(r.result.win && r.result.guide); assert.equal(r.night, 1);
  r.msg('io', { t: 'start' }); assert.equal(r.phase, 'playing'); at('Muoviti'); assert.equal(r.money, 0);
});

test('nella guida non si perde: niente orologio, niente morte, i pezzi rotti tornano', () => {
  const { r, p, run, at } = start(), t0 = r.time; run(400); assert.equal(r.time, t0);
  for (let i = 0; i < 9; i++) { p.hurtCd = 0; r.hurt(p, 40, 'mastro'); } assert.equal(p.hp, HP_MIN); assert.ok(p.alive);
  r.msg('io', { t: 'salta' }); r.msg('io', { t: 'salta' }); run(); at('Prendi la birra');
  const it = [...r.items.values()].find(i => i.kind === 'cassa'); r.remove(it); run(); assert.ok([...r.items.values()].some(i => i.kind === 'cassa'));
});

test('saltando ogni passo si arriva comunque al clacson', () => {
  const { r, p, run, at } = start(); for (let i = 0; i < 20; i++) { r.msg('io', { t: 'salta' }); run(); } at('Suona il clacson');
  p.x = r.level.truck.x; p.z = r.level.truck.z - 4; r.msg('io', { t: 'horn' }); assert.equal(r.phase, 'over'); assert.ok(r.result.win);
});

test('fuori dalla guida i suoi comandi non fanno niente', () => {
  const r = new Room('SOLO', () => {}, 7); r.join('io', 'Prova'); r.msg('io', { t: 'start' }); r.msg('io', { t: 'salta' }); r.msg('io', { t: 'fiuta' }); r.tick();
  assert.equal(r.guide, undefined); assert.equal(r.phase, 'playing'); assert.ok(r.time < 720);
});
