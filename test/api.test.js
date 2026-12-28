import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DEV_DB = '1';
const { handle } = await import('../src/api/handler.js');
const { db } = await import('../src/api/db.js');
const call = async (method, path, body, cookie, extra = {}) => { const r = await handle({ method, path, body, cookie, ip: '1.1.1.1', origin: 'https://gioco.it', host: 'gioco.it', secure: true, ...extra }); return { ...r, c: r.cookie?.split(';')[0] }; };
const P = 'luppolo-forte';

test('registrazione, accesso, aspetto, uscita', async () => {
  const a = await call('POST', 'signup', { name: 'Ugo_1', password: P }); assert.equal(a.status, 200); assert.match(a.cookie, /HttpOnly; SameSite=Lax.*Secure/); assert.ok(a.body.recovery);
  assert.equal((await call('POST', 'signup', { name: 'uGO_1', password: P })).status, 409);
  assert.equal((await call('GET', 'me', null, a.c)).body.user.name, 'Ugo_1'); assert.equal((await call('GET', 'me')).body.user, null);
  const l = await call('POST', 'look', { look: { fur: 'miele', hat: 'corona', face: '<script>' } }, a.c); assert.deepEqual([l.body.user.look.fur, l.body.user.look.hat, l.body.user.look.face], ['miele', 'berretto', 'nessuno'], 'la corona è di livello 12');
  assert.equal((await call('POST', 'login', { name: 'ugo_1', password: 'sbagliata' })).status, 401); assert.equal((await call('POST', 'login', { name: 'nessuno', password: 'sbagliata' })).status, 401);
  assert.equal((await call('POST', 'login', { name: 'UGO_1', password: P })).status, 200);
  await call('POST', 'logout', {}, a.c); assert.equal((await call('GET', 'me', null, a.c)).body.user, null);
});
test('password e token non sono mai in chiaro nel database', async () => {
  const q = await db(); const dump = JSON.stringify([await q('select * from users'), await q('select * from sessions')]); assert.ok(!dump.includes(P));
  const s = await call('POST', 'login', { name: 'ugo_1', password: P }); assert.ok(!JSON.stringify(await q('select * from sessions')).includes(s.c.slice(3)));
});
test('recupero: cambia password e chiude le altre sessioni', async () => {
  const a = await call('POST', 'signup', { name: 'Pina', password: P });
  assert.equal((await call('POST', 'recover', { name: 'pina', recovery: 'no', password: 'nuova-password' })).status, 401);
  const r = await call('POST', 'recover', { name: 'pina', recovery: a.body.recovery, password: 'nuova-password' }); assert.equal(r.status, 200);
  assert.equal((await call('GET', 'me', null, a.c)).body.user, null); assert.equal((await call('POST', 'recover', { name: 'pina', recovery: a.body.recovery, password: 'ancora-una' })).status, 401);
});
test('risultati limitati e classifica', async () => {
  const a = await call('POST', 'signup', { name: 'Furbo', password: P }); const r = await call('POST', 'result', { win: true, night: 1e9, litres: 1e9, money: NaN }, a.c);
  assert.equal(r.body.user.best, 50); assert.equal(r.body.user.litres, 800); assert.equal((await call('POST', 'result', { win: true, night: 9 }, a.c)).body.gained, 0); assert.equal((await call('GET', 'top')).body.top[0].name, 'Furbo');
});
test('input rotti, origini estranee e troppi tentativi', async () => {
  for (const b of [null, [], 'x', {}, { name: 5, password: {} }, { name: 'a b', password: P }, { name: 'ab', password: P }, { name: 'Valido', password: 'corta' }]) assert.equal((await call('POST', 'signup', b)).status, 400);
  assert.equal((await call('POST', 'signup', { name: 'Evil', password: P }, '', { origin: 'https://evil.it' })).status, 403); assert.equal((await call('POST', 'logout', {}, '', { origin: undefined })).status, 403);
  assert.equal((await call('GET', '__proto__')).status, 404); assert.equal((await call('POST', 'look', { look: {} })).status, 401);
  let s; for (let i = 0; i < 12; i++) s = (await call('POST', 'login', { name: 'furbo', password: 'tentativo' }, '', { ip: '9.9.9.9' })).status; assert.equal(s, 429);
});
test('cancellare l\'account toglie tutto', async () => {
  const a = await call('POST', 'signup', { name: 'Addio', password: P }, '', { ip: '3.3.3.3' }); assert.equal((await call('POST', 'delete', { password: 'no' }, a.c)).status, 401);
  assert.equal((await call('POST', 'delete', { password: P }, a.c)).status, 200); assert.equal((await call('GET', 'me', null, a.c)).body.user, null);
});
test('due browser si trovano con il codice', async () => {
  const { code, key } = (await call('POST', 'rooms', { name: 'Ugo', open: true })).body; assert.match(code, /^[A-Z]{4}$/);
  assert.equal((await call('GET', 'rooms')).body.rooms[0].code, code); assert.equal((await call('POST', 'rooms/ZZZZ/join', { offer: 'o' })).status, 404);
  const { ticket } = (await call('POST', `rooms/${code.toLowerCase()}/join`, { offer: 'OFF' })).body; assert.equal((await call('POST', `rooms/${code}/wait`, { ticket })).body.answer, null);
  assert.equal((await call('POST', `rooms/${code}/poll`, { key: 'finta' })).status, 403); assert.deepEqual((await call('POST', `rooms/${code}/poll`, { key, players: 1, open: true })).body.offers, [{ ticket, offer: 'OFF' }]);
  assert.equal((await call('POST', `rooms/${code}/poll`, { key, players: 4, open: true })).body.offers.length, 0);
  await call('POST', `rooms/${code}/answer`, { key, ticket, answer: 'ANS' }); assert.equal((await call('POST', `rooms/${code}/wait`, { ticket })).body.answer, 'ANS');
  assert.equal((await call('GET', 'rooms')).body.rooms.length, 0); assert.equal((await call('POST', `rooms/${code}/join`, { offer: 'x' })).status, 409);
  await call('POST', `rooms/${code}/close`, { key }); assert.equal((await call('POST', `rooms/${code}/wait`, { ticket })).status, 404);
});

test('la variabile del database si trova anche con un prefisso', async () => {
  const { findUrl } = await import('../src/api/db.js');
  assert.equal(findUrl({ STORAGE_DATABASE_URL: 'postgres://a' }), 'postgres://a'); assert.equal(findUrl({ DATABASE_URL: 'postgres://b', X_POSTGRES_URL: 'postgres://a' }), 'postgres://b');
  assert.equal(findUrl({ ALTRO_DATABASE_URL: 'mysql://x', PATH: '/bin' }), undefined);
});

test('la diagnosi del database distingue assente, vuota e formato sbagliato', async () => {
  const { whyNoDb, findUrl } = await import('../src/api/db.js'); assert.equal(whyNoDb({ PATH: 'x' }), 'assente'); assert.equal(whyNoDb({ DATABASE_URL: '' }), 'vuota'); assert.equal(whyNoDb({ DATABASE_URL: 'https://x' }), 'formato');
  assert.equal(findUrl({ DATABASE_URL: ' "postgresql://a" ' }), 'postgresql://a'); assert.equal(findUrl({ POSTGRES_PRISMA_URL: 'postgres://p' }), 'postgres://p');
});
