import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DEV_DB = '1';
const { today, daily, score, isDay } = await import('../src/shared/daily.js'), { Room } = await import('../src/shared/room.js');
const { handle } = await import('../src/api/handler.js'), { db } = await import('../src/api/db.js');
const call = async (method, path, body, cookie) => { const r = await handle({ method, path, body, cookie, ip: '1.1.1.1', origin: 'https://g.it', host: 'g.it', secure: true }); return { ...r, c: r.cookie?.split(';')[0] }; };
const user = async (name) => (await call('POST', 'signup', { name, password: 'luppolo-forte' })).c;

test('il giorno cambia a mezzanotte italiana, anche con l\'ora legale', () => {
  assert.equal(today(Date.parse('2026-12-28T22:59:00Z')), '2026-12-28'); assert.equal(today(Date.parse('2026-12-28T23:01:00Z')), '2026-12-29'); assert.equal(today(Date.parse('2026-07-01T22:01:00Z')), '2026-07-02');
  assert.ok(isDay('2026-12-28')); for (const d of ['2026-13-40', 'x', null, 5]) assert.ok(!isDay(d));
});
test('stessa sfida per tutti, diversa ogni giorno, boss la domenica', () => {
  assert.deepEqual(daily('2026-12-28'), daily('2026-12-28')); const seeds = new Set(), nights = new Set();
  for (let i = 0; i < 60; i++) { const d = daily(today(Date.parse('2026-12-01T12:00:00Z') + i * 864e5)); seeds.add(d.seed); nights.add(d.night); assert.equal(d.night % 5 === 0, new Date(d.day + 'T12:00:00Z').getUTCDay() === 0); }
  assert.equal(seeds.size, 60); assert.ok(nights.size > 7);
});
const room = (day) => { const r = new Room('SOLO', () => {}, Math.random() * 1e9 | 0, daily(day)); r.join('io', 'Ugo'); return r; }, shape = (r) => JSON.stringify([r.seed, r.night, [...r.items.values()].map(i => [i.kind, i.x, i.z]), r.monsters.map(m => [m.type, m.x, m.z])]);
test('due giocatori trovano la stessa partita, e chi riprova pure', () => {
  const a = room('2026-12-28'), b = room('2026-12-28'); assert.equal(shape(a), shape(b)); const first = shape(a);
  a.msg('io', { t: 'start' }); assert.equal(a.phase, 'playing'); for (let i = 0; i < 40; i++) a.tick(.05);
  a.money = 2000; a.litres = 100; a.time = 100; a.finish(true); assert.equal(a.phase, 'over', 'niente officina: è una notte sola'); assert.equal(a.result.score, 2000 + 1000 + 200); assert.equal(a.result.prova, false); assert.equal(a.result.day, '2026-12-28');
  a.msg('io', { t: 'from', n: 15 }); a.msg('io', { t: 'start' }); assert.equal(a.phase, 'playing'); assert.equal(shape(a), first);
});
test('chi perde fa zero punti', () => assert.equal(score({ win: false, money: 5000, litres: 90, secs: 10 }), 0));
test('classifica del giorno: vale il punteggio migliore, il server rifà i conti', async () => {
  const a = await user('Ada'), b = await user('Bruno'), d = today(), send = (c, o) => call('POST', 'day', { day: d, win: true, ...o }, c), q = await db();
  assert.equal((await call('POST', 'day', { day: d, win: true })).status, 401); assert.equal((await send(a, { day: '2020-01-01' })).status, 400); assert.equal((await send(a, { day: null })).status, 400);
  const r = await send(a, { money: 1000, litres: 50, secs: 60, score: 9e9 }); assert.equal(r.body.score, 1620); assert.equal(r.body.rank, 1); assert.ok(r.body.gained > 0); assert.equal(r.body.user.nights, 0, 'la sfida non tocca la classifica generale');
  await q('update users set last_result = null'); const w = await send(a, { money: 100, litres: 10, secs: 0 }); assert.equal(w.body.best, 1620); assert.ok(w.body.gained < r.body.gained, 'il premio pieno è uno al giorno');
  await send(b, { money: 1e9, litres: 1e9, secs: 1e9 }); await q('update users set last_result = null'); assert.equal((await send(a, { win: false })).body.best, 1620);
  const t = (await call('GET', 'day', null, a)).body; assert.deepEqual(t.top.map(x => x.name), ['Bruno', 'Ada']); assert.equal(t.mine.rank, 2); assert.equal(t.day, d); assert.ok(t.top[0].score <= 12000 + 8000 + 1440); assert.equal((await call('GET', 'day')).body.mine, null);
  await call('POST', 'delete', { password: 'luppolo-forte' }, b); assert.equal((await call('GET', 'day')).body.top.length, 1);
});
