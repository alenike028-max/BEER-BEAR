import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DEV_DB = '1';
const { GOALS, advance, runOf, doneOf, cleanGoals, cleanRun } = await import('../src/shared/goals.js'), { PARTS, cleanLook } = await import('../src/shared/looks.js');
const { Room } = await import('../src/shared/room.js'), Boss = await import('../src/shared/boss.js');
const { handle } = await import('../src/api/handler.js'), { db } = await import('../src/api/db.js'), { today } = await import('../src/shared/daily.js');
const call = async (method, path, body, cookie) => { const r = await handle({ method, path, body, cookie, ip: '2.2.2.' + Math.floor(Math.random() * 250), origin: 'https://g.it', host: 'g.it', secure: true }); return { ...r, c: r.cookie?.split(';')[0] }; };
const user = async (name) => (await call('POST', 'signup', { name, password: 'luppolo-forte' })).c;

test('ogni obiettivo sblocca un pezzo che esiste, e viceversa', () => {
  for (const g of GOALS) assert.equal(PARTS[g.part].find(o => o.id === g.item)?.goal, g.id, g.id);
  for (const p in PARTS) for (const o of PARTS[p]) if (o.goal) assert.ok(GOALS.some(g => g.id === o.goal && g.item === o.id && g.part === p), o.id);
  assert.equal(cleanLook({ hat: 'cono' }, 50, 0, []).hat, 'berretto'); assert.equal(cleanLook({ hat: 'cono' }, 1, 0, ['cacciato']).hat, 'cono'); assert.equal(cleanLook({ hat: 'cono' }).hat, 'cono', 'in partita gli altri vedono quello che indossi');
});
test('conti e traguardi', () => {
  const ok = (p, r) => advance(p, r).won; assert.deepEqual(ok({}, { win: true, sorsi: 0, carichi: 4 }), ['sobrio']); assert.deepEqual(ok({}, { win: true, sorsi: 1, carichi: 5 }), ['velluto']); assert.deepEqual(ok({}, { win: true, prova: true, carichi: 9, night: 12 }), []);
  assert.deepEqual(ok({}, { boss: 're', sorsi: 2, brillo: 1 }), ['re', 'coraggio'], 'conta anche se poi si perde'); assert.deepEqual(ok({}, { win: true, night: 10, sorsi: 1 }), ['veterano']);
  let p = {}; for (let i = 0; i < 3; i++) p = advance(p, { sorsi: 20 }).goals; assert.equal(p.spugna, 50); assert.deepEqual(ok(p, { sorsi: 20 }), [], 'si vince una volta sola');
  p = {}; for (const d of ['2026-01-01', '2026-01-01', '2026-01-02', '2025-12-01', '2026-01-03', '2026-01-04']) p = advance(p, { win: true, sorsi: 1, day: d }).goals; assert.equal(p.fisso, 4); assert.deepEqual(ok(p, { win: true, sorsi: 1, day: '2026-01-05' }), ['fisso']);
  assert.deepEqual(ok({}, { mode: 'traditore', traitor: true, won: true }), ['gioco']); assert.deepEqual(ok({}, { mode: 'traditore', won: true }), []); assert.deepEqual(ok({ rissoso: 2 }, { mode: 'rissa', won: true }), ['rissoso']); assert.deepEqual(ok({ ladro: 9 }, { mode: 'duello', furti: 1 }), ['ladro']);
});
test('dati rotti non rompono niente', () => {
  for (const x of [null, 5, [], 'x', { sorsi: 1e99, carichi: NaN, mode: '__proto__', boss: {}, win: 'si' }]) { const r = advance(x, x); assert.ok(r.won.length < 2); cleanRun(x); cleanGoals(x); } assert.deepEqual(cleanGoals({ spugna: 999, finto: 3, giorno: '<b>' }), { spugna: 50 });
});
test('la partita passa i dati giusti a ognuno', () => {
  const r = new Room('A', () => {}, 5); r.join('a', 'A'); r.join('b', 'B'); r.msg('a', { t: 'from', n: 5 }); r.msg('a', { t: 'start' }); const [a, b] = [...r.players.values()], m = Boss.alive(r); a.drunk = 80; b.drunk = 10; a.st.sorsi = 7; m.daze = 1; Boss.hit(r, m, 1e5, a);
  r.finish(false, 'morti'); assert.deepEqual(advance({}, runOf(r.result, 'a')).won, ['re', 'coraggio']); assert.deepEqual(advance({}, runOf(r.result, 'b')).won, ['re']); assert.equal(advance({}, runOf(r.result, 'a')).goals.spugna, 7);
  const f = new Room('B', () => {}, 5); f.join('a', 'A'); f.join('b', 'B'); f.msg('a', { t: 'mode', v: 'rissa' }); f.msg('a', { t: 'start' }); f.players.get('b').alive = false; for (let i = 0; i < 60 && f.phase === 'playing'; i++) f.tick(.05); assert.equal(advance({}, runOf(f.result, 'a')).goals.rissoso, 1); assert.equal(advance({}, runOf(f.result, 'b')).goals.rissoso, undefined);
});
test('con l\'account i progressi stanno sul server, anche per partite ravvicinate', async () => {
  const a = await user('Mira'); assert.equal((await call('POST', 'look', { look: { hat: 'reale' } }, a)).body.user.look.hat, 'berretto');
  let r = (await call('POST', 'result', { win: false, night: 5, run: { boss: 're', sorsi: 3 } }, a)).body; assert.deepEqual(r.won, ['re']); assert.ok(r.gained > 0); r = (await call('POST', 'result', { run: { mode: 'rissa', won: true, sorsi: 3 } }, a)).body; assert.equal(r.gained, 0); assert.equal(r.user.goals.rissoso, 1); assert.equal(r.user.goals.spugna, 6);
  assert.equal((await call('POST', 'look', { look: { hat: 'reale' } }, a)).body.user.look.hat, 'reale'); assert.equal((await call('GET', 'me', null, a)).body.user.look.hat, 'reale');
  const q = await db(); await q('update users set last_result = null'); const d = (await call('POST', 'day', { day: today(), win: true, money: 900, litres: 9, secs: 9, run: { sorsi: 1, day: '2099-01-01' } }, a)).body; assert.equal(d.user.goals.fisso, 1); assert.equal(d.user.goals.giorno, today());
});
test('amici: richiesta, accettazione, presenza, inviti, rimozione', async () => {
  const [a, b, c] = [await user('Alce'), await user('Birba'), await user('Cirillo')], P = (p, o, k) => call('POST', 'friends/' + p, o, k), L = async (k) => (await call('GET', 'friends', null, k)).body;
  assert.equal((await call('GET', 'friends')).status, 401); assert.equal((await P('add', { name: 'Nessuno9' }, a)).status, 404); assert.equal((await P('add', { name: 'alce' }, a)).status, 400); assert.equal((await P('add', { name: { x: 1 } }, a)).status, 404);
  assert.deepEqual((await P('add', { name: 'BIRBA' }, a)).body.sent, ['Birba']); assert.equal((await P('add', { name: 'Birba' }, a)).status, 409); await P('ping', {}, b);
  assert.deepEqual([(await L(a)).friends, (await L(b)).asks, (await L(b)).friends], [[], ['Alce'], []], 'prima del sì non si vede chi è in linea');
  await P('add', { name: 'Alce' }, b); assert.deepEqual((await L(a)).friends, [{ name: 'Birba', level: 1, on: 'menu' }]); assert.equal((await L(b)).friends[0].on, 'via');
  const { code, key } = (await call('POST', 'rooms', { name: 'Birba' })).body; await P('ping', { code }, b); assert.equal((await L(a)).friends[0].code, undefined, 'una squadra su invito non mostra il codice');
  assert.equal((await P('invite', { name: 'Alce', code }, c)).status, 403); assert.equal((await P('invite', { name: 'Alce', code: 'ZZZZ' }, b)).status, 404); assert.equal((await P('invite', { name: 'Alce', code }, b)).status, 200); assert.deepEqual((await L(a)).invites, [{ name: 'Birba', code }]);
  await P('dismiss', {}, a); assert.deepEqual((await L(a)).invites, []); await call('POST', `rooms/${code}/poll`, { key, players: 2, open: true }); assert.equal((await L(a)).friends[0].code, code); await P('ping', { code, playing: true }, b); assert.equal((await L(a)).friends[0].on, 'gioca');
  await P('away', {}, b); assert.equal((await L(a)).friends[0].on, 'via'); await P('invite', { name: 'Alce', code }, b); await P('remove', { name: 'Birba' }, a); assert.deepEqual([(await L(a)).friends, (await L(a)).invites, (await L(b)).friends], [[], [], []]);
  await P('add', { name: 'Alce' }, c); await call('POST', 'delete', { password: 'luppolo-forte' }, c); assert.deepEqual((await L(a)).asks, [], 'chi cancella l\'account sparisce');
});
test('chi crea un account porta con sé gli obiettivi del browser', async () => {
  const r = await call('POST', 'signup', { name: 'Trasloco', password: 'luppolo-forte', look: { hat: 'cono' }, goals: { cacciato: 99, x: 1 } }); assert.deepEqual(r.body.user.goals, { cacciato: 3 }); assert.equal(r.body.user.look.hat, 'cono');
});
