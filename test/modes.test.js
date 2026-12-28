import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/shared/room.js';
import { generateLevel } from '../src/shared/level.js';
import * as K from '../src/shared/constants.js';
import * as M from '../src/shared/modes.js';
function room(mode, n, seed = 7) { const msgs = []; const r = new Room('ABCD', (id, m) => msgs.push([id, m]), seed); for (let i = 0; i < n; i++) r.join('p' + i, 'Orso' + i); r.msg('p0', { t: 'mode', v: mode }); r.msg('p0', { t: 'start' }); r.msgs = msgs; r.P = [...r.players.values()]; return r; }
const run = (r, s) => { for (let i = 0; i < s * 20 && r.phase === 'playing'; i++) r.tick(K.TICK); }, calm = (r) => { r.monsters = []; r.evtCd = 1e9; };
const near = (r, p, it) => { const q = r.level.trucks[it.tk]; p.x = it.x; p.z = it.z - 1.3; p.yaw = Math.PI; };

test('ogni modalità vuole abbastanza orsi e la sceglie solo il capo', () => {
  assert.equal(room('traditore', 2).phase, 'lobby'); assert.equal(room('duello', 1).phase, 'lobby'); assert.equal(room('rissa', 1).phase, 'lobby');
  for (const [m, n] of [['traditore', 3], ['duello', 2], ['rissa', 4]]) { const r = room(m, n); assert.equal(r.phase, 'playing', m); assert.equal(Math.round(r.time), K.MODES[m].time); }
  const r = new Room('A', () => {}, 1); r.join('a', 'A'); r.join('b', 'B'); r.msg('b', { t: 'mode', v: 'rissa' }); assert.equal(r.mode, 'notte'); r.msg('a', { t: 'mode', v: '__proto__' }); assert.equal(r.mode, 'notte');
});
test('le mappe delle modalità sono valide e uguali per tutti', () => {
  for (const m of ['traditore', 'duello', 'rissa']) for (let s = 1; s < 25; s++) {
    const a = generateLevel(s * 977, 1, 3, m), b = generateLevel(s * 977, 1, 3, m); assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(a.boss, null); assert.equal(a.trucks.length, m === 'duello' ? 2 : 1);
    if (m === 'rissa') assert.ok(a.items.filter(i => i.x > a.arena.x0 && i.x < a.arena.x1 && i.z > a.arena.z0 && i.z < a.arena.z1).length > 8);
    if (m === 'duello') assert.ok(a.trucks.every(t => t.x - 1.9 > a.yard.x0 && t.x + 1.9 < a.yard.x1));
  }
});
test('traditore: uno solo, lo sa solo lui e non compare nello stato', () => {
  const r = room('traditore', 4), roles = r.msgs.filter(([, m]) => m.t === 'ruolo'); assert.equal(roles.length, 4); const bad = roles.filter(([, m]) => m.r === 'traditore'); assert.equal(bad.length, 1); assert.equal(bad[0][0], r.traitor);
  calm(r); run(r, 2); const seen = JSON.stringify(r.msgs.filter(([, m]) => m.t !== 'ruolo').map(([, m]) => m)); assert.ok(!/tradito|traitor"/.test(seen.replace(/"mode":"traditore"/g, '')));
});
test('traditore: sabota il furgone, ma solo lui e non a raffica', () => {
  const r = room('traditore', 3); calm(r); const bad = r.players.get(r.traitor), good = r.P.find(p => p !== bad), T = r.level.truck; const it = r.addItem('trofeo', T.x, T.z); run(r, 22); assert.ok(it.loaded); assert.equal(r.money, 90);
  for (const p of [bad, good]) { p.x = T.x; p.z = T.z - 4; } r.msg(good.id, { t: 'sabota' }); assert.equal(r.money, 90); r.msg(bad.id, { t: 'sabota' }); assert.equal(r.money, 0); assert.ok(!r.items.has(it.id));
  r.msg(bad.id, { t: 'sabota' }); assert.equal(r.evt, null); run(r, M.THEFT + 1); bad.x = 5; bad.z = 5; r.msg(bad.id, { t: 'sabota' }); assert.ok(r.evt);
});
test('votazione: ferma il gioco, caccia chi ha più voti, scoprire il traditore fa vincere', () => {
  const r = room('traditore', 4); calm(r); const bad = r.players.get(r.traitor), good = r.P.filter(p => p !== bad); r.time = M.VOTES[0]; run(r, .2); assert.ok(r.vote); const t = r.time, x = good[0].x;
  r.msg(good[0].id, { t: 'in', x: x + 1, z: good[0].z, yaw: 0, pitch: 0 }); run(r, 2); assert.equal(r.time, t); assert.equal(good[0].x, x);
  r.msg(good[0].id, { t: 'vota', id: good[0].id }); assert.equal(Object.keys(r.vote.by).length, 0, 'non ci si vota da soli'); r.msg(good[0].id, { t: 'vota', id: 'nessuno' }); assert.equal(Object.keys(r.vote.by).length, 0);
  for (const p of [good[0], good[1], bad]) r.msg(p.id, { t: 'vota', id: good[2].id }); r.msg(good[2].id, { t: 'vota', id: null }); run(r, .2); assert.equal(r.vote, null); assert.ok(good[2].out && !good[2].alive); assert.equal(r.phase, 'playing');
  r.time = M.VOTES[1]; run(r, .2); assert.ok(r.vote); r.msg(good[2].id, { t: 'vota', id: bad.id }); assert.equal(Object.keys(r.vote.by).length, 0, 'chi è fuori non vota'); for (const p of good.slice(0, 2)) r.msg(p.id, { t: 'vota', id: bad.id }); r.msg(bad.id, { t: 'vota', id: null }); run(r, .2);
  assert.equal(r.phase, 'over'); assert.equal(r.result.why, 'scoperto'); assert.deepEqual(r.result.winners.sort(), good.slice(0, 2).map(p => p.id).sort()); assert.equal(r.result.traitor.id, bad.id);
});
test('votazione: in parità o senza voti non esce nessuno', () => {
  const r = room('traditore', 4); calm(r); r.time = M.VOTES[0]; run(r, .2); r.msg('p0', { t: 'vota', id: 'p1' }); r.msg('p1', { t: 'vota', id: 'p0' }); run(r, M.VOTE + 1); assert.equal(r.vote, null); assert.ok(r.P.every(p => !p.out));
});
test('traditore: vince se scade il tempo, perde se si parte con le quote', () => {
  const a = room('traditore', 3); calm(a); a.votes = []; a.time = .2; run(a, 1); assert.deepEqual(a.result.winners, [a.traitor]);
  const b = room('traditore', 3); calm(b); b.money = b.litres = 1e5; const p = b.P.find(o => o.id !== b.traitor); p.x = b.level.truck.x; p.z = b.level.truck.z - 4; b.msg(p.id, { t: 'horn' }); assert.equal(b.result.winners.length, 2); assert.ok(!b.result.winners.includes(b.traitor));
  const c = room('traditore', 3); calm(c); c.leave(c.traitor); run(c, .2); assert.equal(c.result.why, 'fuga'); assert.equal(c.result.winners.length, 2);
});
test('due furgoni: ognuno conta il suo, e dal furgone altrui si ruba', () => {
  const r = room('duello', 4); calm(r); assert.deepEqual(r.P.map(p => p.team), [0, 1, 0, 1]); const [a, b] = r.level.trucks, it = r.addItem('trofeo', a.x, a.z), be = r.addItem('cassa', b.x, b.z); run(r, 1);
  assert.deepEqual(M.pack(r).te, [90, 15 + 120]); const red = r.P[0], blu = r.P[1]; near(r, red, it); r.msg(red.id, { t: 'grab' }); assert.equal(red.held, 0, 'il proprio furgone non si svuota');
  near(r, blu, it); r.msg(blu.id, { t: 'grab' }); assert.equal(blu.held, it.id); assert.equal(M.pack(r).te[0], 0);
  red.x = blu.x; red.z = blu.z - 1.2; red.yaw = Math.PI; r.msg(red.id, { t: 'throw' }); assert.equal(blu.held, 0, 'una panciata fa mollare la refurtiva');
  r.time = .1; run(r, 1); assert.equal(r.result.why, 'punti'); assert.deepEqual(r.result.winners, ['p1', 'p3']); assert.ok(be.loaded);
});
test('due furgoni: chi va al tappeto torna, e i pezzi non si accavallano', () => {
  const r = room('duello', 2); calm(r); const p = r.P[1]; r.kill(p); assert.ok(!p.alive); assert.ok(![...r.items.values()].some(i => i.kind === 'peluche')); run(r, M.BACK + .5); assert.ok(p.alive);
  const T = r.level.trucks[0]; for (let i = 0; i < 6; i++) { r.addItem('trofeo', T.x, T.z - 1); run(r, .3); } const l = [...r.items.values()].filter(i => i.loaded); near(r, p, l[2]); r.msg(p.id, { t: 'grab' }); r.addItem('trofeo', T.x, T.z - 1); run(r, .3); const s = [...r.items.values()].filter(i => i.loaded).map(i => i.slot); assert.equal(new Set(s).size, s.length);
});
test('rissa: panciate, lanci e scoppi fanno male, vince l\'ultimo in piedi', () => {
  const r = room('rissa', 2), [a, b] = r.P, A = r.level.arena; assert.equal(r.monsters.length, 0); assert.ok(r.P.every(p => Math.hypot(p.x - A.cx, p.z - A.cz) < M.RING.from));
  for (const i of [...r.items.values()]) r.remove(i); a.x = A.cx - 4; a.z = A.cz - 3; b.x = a.x; b.z = a.z - 1.2; a.yaw = 0; r.msg(a.id, { t: 'throw' }); assert.ok(b.hp < 92); run(r, 1); const h = b.hp; b.x = a.x; b.z = a.z - 2.5; const c = r.addItem('cassa', a.x, a.z - .8, { by: [a.id], last: a.id }); a.held = c.id; r.msg(a.id, { t: 'throw' }); run(r, .6); assert.ok(b.hp < h, 'la cassa tirata');
  run(r, 1); const h2 = b.hp; b.x = a.x; b.z = a.z - 2; r.addItem('bottiglia', b.x + .5, b.z, { fuse: .05, last: a.id }); run(r, .3); assert.ok(b.hp < h2, 'lo scoppio');
  b.hp = 1; run(r, 1); b.x = a.x; b.z = a.z - 1.2; r.msg(a.id, { t: 'throw' }); assert.ok(!b.alive); run(r, 3); assert.deepEqual(r.result.winners, ['p0']); assert.equal(a.wins, 1); r.msg('p0', { t: 'start' }); assert.equal(r.phase, 'playing'); assert.ok(b.alive);
});
test('rissa: il cerchio si stringe, chi resta fuori brucia, la partita finisce sempre', () => {
  const r = room('rissa', 3); const [a] = r.P; a.x = r.level.arena.x0 - 4; a.hp = 20; run(r, 3); assert.ok(!a.alive); const x = r.ring; r.time = 60; run(r, .2); assert.ok(r.ring < x); run(r, 80); assert.equal(r.phase, 'over'); assert.ok(r.result.winners.length <= 1);
});
test('uscire a metà non blocca nessuna modalità; tornando alla notte tutto è come prima', () => {
  for (const m of ['duello', 'rissa']) { const r = room(m, 2); r.leave('p1'); run(r, 3); assert.equal(r.phase, 'over', m); r.msg('p0', { t: 'mode', v: 'notte' }); assert.equal(r.phase, 'lobby'); r.msg('p0', { t: 'start' }); assert.equal(r.phase, 'playing'); assert.equal(r.level.trucks.length, 1); assert.ok(r.monsters.length >= 3); }
});
