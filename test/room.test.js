import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';

const setup = (n = 1) => {
  const sent = []; const r = new Room('TEST', (id, m) => sent.push([id, m]), 42);
  for (let i = 0; i < n; i++) r.join('p' + i, 'Orso' + i);
  r.msg('p0', { t: 'start' }); r.monsters = [];
  return { r, sent, p: r.players.get('p0'), q: r.players.get('p1') };
};
const run = (r, s) => { for (let i = 0; i < s * 20; i++) r.tick(); };
// in cortile non ci sono ostacoli: yaw 0 guarda verso il locale (-z)
const give = (r, p, kind) => { const it = r.addItem(kind, p.x, p.z - 1); r.msg(p.id, { t: 'grab' }); assert.equal(p.held, it.id); return it; };

test('un oggetto posato nel furgone conta per la quota', () => {
  const { r, p } = setup(); const it = give(r, p, 'cassa'), z = r.level.zone;
  p.x = r.level.doorX; p.z = z.z0 + 2.2; it.x = p.x; it.z = p.z - 1; run(r, 1);
  r.msg('p0', { t: 'grab' }); run(r, 1);
  assert.ok(it.loaded); assert.equal(Math.round(r.litres), 12); assert.equal(Math.round(r.money), 15);
});
test('lanciare un oggetto fragile contro un muro lo rovina e fa rumore', () => {
  const { r, p } = setup(); p.x = 2; p.z = 46.2; const it = r.addItem('insegna', 2, 45.8); it.vz = -9; run(r, 1);
  assert.ok(it.value < 220 || !r.items.has(it.id));
});
test('premere un oggetto contro il muro non lo consuma', () => {
  const { r, p } = setup(); p.x = r.level.doorX + 3; p.z = 46.2; p.yaw = 0;
  const it = r.addItem('gramofono', p.x, 45.7); r.msg('p0', { t: 'grab' }); run(r, 1); const v = it.value; run(r, 20);
  assert.equal(p.held, it.id); assert.equal(it.value, v);
});
test('bere ubriaca, cura, consuma litri; troppo fa collassare', () => {
  const { r, p } = setup(); const it = give(r, p, 'fusto'); p.hp = 50;
  r.msg('p0', { t: 'drink' }); assert.ok(p.drunk > 10 && p.hp > 50 && it.litres === 29);
  r.msg('p0', { t: 'drink' }); assert.equal(it.litres, 29, 'serve un attimo tra un sorso e l\'altro');
  let fell = false; for (let i = 0; i < 12; i++) { run(r, 1.2); r.msg('p0', { t: 'drink' }); fell ||= p.down > 0; }
  assert.ok(fell); assert.equal(p.held, 0);
  p.drunk = 40; run(r, 60); assert.equal(p.drunk, 0);
});
test('svuotare un boccale lo fa sparire dalle mani', () => {
  const { r, p } = setup(); give(r, p, 'boccale'); r.msg('p0', { t: 'drink' }); assert.equal(p.held, 0);
});
test('i pesanti si portano in due, i leggeri no', () => {
  const { r, p, q } = setup(2); q.x = p.x; q.z = p.z; const it = give(r, p, 'fusto'); r.msg('p1', { t: 'grab' }); assert.equal(it.by.length, 2);
  r.msg('p0', { t: 'grab' }); r.msg('p1', { t: 'grab' }); r.remove(it);
  give(r, p, 'trofeo'); r.msg('p1', { t: 'grab' }); assert.equal(q.held, 0);
});
test('chi si scollega lascia l\'oggetto e passa il comando', () => {
  const { r, p } = setup(2); const it = give(r, p, 'cassa'); r.leave('p0');
  assert.deepEqual(it.by, []); assert.equal(r.host, 'p1'); run(r, 1);
});
test('morte in due: il peluche nel furgone rianima', () => {
  const { r, p, q } = setup(2); r.kill(q); assert.equal(q.alive, false); run(r, .2);
  const toy = [...r.items.values()].find(i => i.owner === 'p1'), z = r.level.zone;
  toy.x = z.x0 + 1; toy.z = z.z0 + 1; run(r, .5); assert.ok(q.alive); assert.ok(p.alive);
});
test('da soli c\'è una vita di scorta, poi si perde', () => {
  const { r, p } = setup(); r.kill(p); assert.ok(p.alive); run(r, .2); assert.equal(r.phase, 'playing');
  r.kill(p); run(r, .2); assert.equal(r.phase, 'over'); r.msg('p0', { t: 'start' }); assert.equal(r.night, 1); assert.equal(r.phase, 'playing');
});
test('il clacson chiude la notte solo a quota raggiunta; poi si compra', () => {
  const { r, p } = setup(); r.msg('p0', { t: 'horn' }); assert.equal(r.phase, 'playing');
  r.money = 9999; r.litres = 999; r.msg('p0', { t: 'horn' }); assert.equal(r.phase, 'shop'); assert.equal(r.night, 2);
  r.msg('p0', { t: 'buy', id: 'forza' }); assert.equal(r.up.forza, 1); r.msg('p0', { t: 'buy', id: '__proto__' }); assert.ok(p);
});
test('tempo scaduto senza quota: si perde', () => { const { r } = setup(); r.time = .1; run(r, .3); assert.equal(r.phase, 'over'); });
test('messaggi malformati o imbroglioni non rompono niente', () => {
  const { r, p } = setup(); const x = p.x;
  for (const m of [null, 3, {}, { t: 'in' }, { t: 'in', x: NaN, z: 'a', yaw: 0, pitch: 0 }, { t: 'spell', id: 'constructor' }, { t: 'buy' }]) r.msg('p0', m);
  assert.equal(p.x, x); r.msg('p0', { t: 'in', x: x + 10, z: p.z, yaw: 0, pitch: 0, vol: 1e9 }); assert.ok(p.x - x < 3); assert.equal(p.vol, 1);
  run(r, 1); assert.ok(Number.isFinite(p.x));
});
const arena = (type) => { // salone d'ingresso, senza altri mostri
  const { r, p } = setup(); r.t = 100; const c = r.nav.pos(r.nav.cell({ x: r.level.doorX, z: 43.5 })); p.x = c.x; p.z = c.z;
  const m = { type, x: c.x, z: c.z - 1.6, yaw: 0, stun: 0, path: null, repath: 0, mode: 'wander', cd: 0, heard: 0, wait: 0 };
  r.monsters = [m]; return { r, p, m };
};
test('lo gnomo è fermo se guardato e attacca se gli dai le spalle', () => {
  const { r, p, m } = arena('gnomo'); p.yaw = 0; const z = m.z; run(r, 3); assert.equal(m.z, z);
  p.yaw = Math.PI; run(r, 3); assert.ok(p.hp < 100);
});
test('il mastro birraio va verso il rumore del microfono', () => {
  const { r, p, m } = arena('mastro'); Object.assign(m, r.nav.pos(r.nav.cell({ x: r.level.doorX, z: 34 })));
  r.msg('p0', { t: 'in', x: p.x, z: p.z, yaw: 0, pitch: 0, vol: .9 }); run(r, .1); assert.equal(m.mode, 'hunt'); run(r, 3); assert.ok(p.hp < 100);
});
test('il procione ruba e la panciata gli fa mollare il bottino', () => {
  const { r, p, m } = arena('procione'); const it = r.addItem('trofeo', m.x, m.z); run(r, .2); assert.equal(m.carry, it.id);
  p.x = m.x; p.z = m.z + 1; p.yaw = 0; r.msg('p0', { t: 'throw' }); assert.equal(m.carry, 0);
});
test('10 minuti di gioco caotico con 4 orsi senza errori', () => {
  const r = new Room('X', () => {}, 7); for (let i = 0; i < 4; i++) r.join('b' + i, 'b');
  r.msg('b0', { t: 'start' }); let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const t0 = performance.now(); let max = 0;
  for (let k = 0; k < 12000; k++) {
    for (const p of r.players.values()) {
      if (rnd() < .02) p.g2 = rnd() * 6.28; const y = p.g2 || 0;
      r.msg(p.id, { t: 'in', x: p.x - Math.sin(y) * .25, z: p.z - Math.cos(y) * .25, yaw: y, pitch: 0, vol: rnd() < .01 ? .8 : 0 });
      if (rnd() < .05) r.msg(p.id, { t: ['grab', 'throw', 'drink', 'boo', 'horn', 'use'][rnd() * 6 | 0] }); if (rnd() < .01) r.msg(p.id, { t: 'spell', id: rnd() < .5 ? 'luce' : 'spingi' });
    }
    if (r.phase !== 'playing') r.msg('b0', { t: 'start' });
    const a = performance.now(); r.tick(); max = Math.max(max, performance.now() - a);
    for (const m of r.monsters) assert.ok(Number.isFinite(m.x) && m.x > 0 && m.x < 45 && m.z > 0 && m.z < 45.5, m.type + JSON.stringify([m.x, m.z]));
    for (const i of r.items.values()) assert.ok(Number.isFinite(i.x + i.y + i.z));
  }
  console.log('ms medi/tick', ((performance.now() - t0) / 12000).toFixed(3), 'max', max.toFixed(1));
});
test('il colpo del mastro si schiva allontanandosi durante il caricamento', () => {
  const { r, p, m } = arena('mastro'); m.z = p.z - 1.2; run(r, .1); assert.ok(m.wind > 0); assert.equal(p.hp, 100); p.z += 3; p.x += 1; run(r, 1); assert.equal(p.hp, 100);
  const b = arena('mastro'); b.m.z = b.p.z - 1.2; run(b.r, 1); assert.ok(b.p.hp < 100);
});
test('premi, aspetto ed emote', () => {
  const { r, p, sent } = setup(2); assert.ok(p.look.fur); r.kill(p); r.players.get('p1').st.sorsi = 4; r.time = .01; r.msg('p1', { t: 'emote', id: 'balla' }); r.msg('p1', { t: 'emote', id: 'boh' }); run(r, .1);
  assert.equal(sent.filter(([i, m]) => i === 'p0' && m.ev?.some(e => e.e === 'emote')).length, 1); assert.equal(r.result.awards.find(a => a.title === 'Spugna ufficiale').name, 'Orso1');
  r.msg('p1', { t: 'look', look: { fur: 'x', hat: 'corona' } }); assert.equal(r.players.get('p1').look.hat, 'corona');
});

test('il segnale arriva a tutti, con un limite di frequenza e senza tipi inventati', () => {
  const { r, sent } = setup(2); sent.length = 0;
  r.msg('p0', { t: 'ping', x: 10, z: 10, k: 'constructor' }); r.msg('p0', { t: 'ping', x: 11, z: 10 }); run(r, .2);
  const pings = sent.flatMap(([id, m]) => (m.ev || []).filter(e => e.e === 'ping').map(e => [id, e]));
  assert.deepEqual(pings.map(([id]) => id).sort(), ['p0', 'p1']);
  assert.ok(!JSON.stringify(pings).includes('constructor'));
});
test('i contatti per la voce arrivano solo al compagno giusto e con un limite', () => {
  const sent = [], r = new Room('V', (id, m) => sent.push([id, m]), 3); for (const i of ['a', 'b', 'c']) r.join(i, i); sent.length = 0;
  r.msg('a', { t: 'rtc', to: 'b', d: { hi: 1 } }); assert.deepEqual(sent, [['b', { t: 'rtc', from: 'a', d: { hi: 1 } }]]);
  for (const m of [{ to: 'a', d: {} }, { to: 'x', d: {} }, { to: 'b' }, { to: 'b', d: { s: 'x'.repeat(13000) } }]) r.msg('a', { t: 'rtc', ...m }); assert.equal(sent.length, 1);
  for (let i = 0; i < 500; i++) r.msg('a', { t: 'rtc', to: 'b', d: {} }); assert.ok(sent.length < 140);
});
