import test from 'node:test';
import assert from 'node:assert/strict';
process.env.DEV_DB = '1';
const { cleanLook, PARTS, VAN, BEAR } = await import('../src/shared/looks.js'), { advance } = await import('../src/shared/goals.js'), { Room } = await import('../src/shared/room.js');
const { handle } = await import('../src/api/handler.js');
const call = async (method, path, body, cookie) => { const r = await handle({ method, path, body, cookie, ip: '3.3.3.3', origin: 'https://g.it', host: 'g.it', secure: true }); return { ...r, c: r.cookie?.split(';')[0] }; };

test('il furgone fa parte dell\'aspetto e ha sempre un valore valido', () => {
  assert.equal(Object.keys(PARTS).length, Object.keys(BEAR).length + Object.keys(VAN).length);
  const old = cleanLook({ fur: 'miele', hat: 'lana' }); for (const k in VAN) assert.equal(old[k], VAN[k][0].id, 'chi aveva già un orso parte dal furgone di serie');
  for (const k in VAN) { assert.equal(new Set(VAN[k].map(o => o.id)).size, VAN[k].length); assert.ok(VAN[k].filter(o => o.lv === 1).length > 1, 'si sceglie già al primo livello'); assert.equal(cleanLook({ [k]: '<script>' })[k], VAN[k][0].id); }
  assert.equal(cleanLook({ roof: 'specchi' }, 8).roof, 'botti'); assert.equal(cleanLook({ roof: 'specchi' }, 9).roof, 'specchi'); assert.equal(cleanLook({ paint: 'oro' }, 50, 0, []).paint, 'rosso');
});
test('obiettivi del furgone', () => {
  assert.deepEqual(advance({ pendolare: 9 }, { win: true, sorsi: 1 }).won, ['pendolare']); assert.deepEqual(advance({ pendolare: 9 }, { win: true, prova: true, sorsi: 1 }).won, []);
  assert.ok(advance({}, { win: true, sorsi: 1, carichi: 15 }).won.includes('strapieno')); assert.ok(!advance({}, { win: true, sorsi: 1, carichi: 14 }).won.includes('strapieno')); assert.ok(!advance({}, { win: false, carichi: 20 }).won.includes('strapieno'));
  assert.ok(advance({ cacciatore: 4, re: 1 }, { boss: 're', sorsi: 1 }).won.includes('cacciatore'));
});
test('tutti vedono il furgone del capo e sanno chi suona', () => {
  const sent = [], r = new Room('A', (id, m) => sent.push([id, m]), 5); r.join('a', 'A', { paint: 'notte', horn: 'nave' }); r.join('b', 'B', { paint: 'zucca', horn: 'mucca' });
  const meta = () => sent.filter(([id, m]) => id === 'b' && m.t === 'meta').at(-1)[1]; assert.equal(meta().players.find(p => p.id === meta().host).look.paint, 'notte'); assert.equal(meta().players[1].look.horn, 'mucca');
  r.msg('a', { t: 'start' }); const b = r.players.get('b'), T = r.level.truck; b.x = T.x; b.z = T.z - 4; const evs = []; r.ev = (e, d) => evs.push([e, d]); r.msg('b', { t: 'horn' }); assert.equal(evs.find(([e]) => e === 'horn')[1].id, 'b');
  r.leave('a'); assert.equal(meta().host, 'b', 'se il capo esce, il furgone è di chi resta');
});
test('l\'account salva il furgone e controlla cosa è sbloccato', async () => {
  const s = await call('POST', 'signup', { name: 'Autista', password: 'luppolo-forte', look: { paint: 'bottiglia', roof: 'trofeo' } }); assert.deepEqual([s.body.user.look.paint, s.body.user.look.roof], ['bottiglia', 'botti']);
  const l = await call('POST', 'look', { look: { ...s.body.user.look, deco: 'bolle', horn: 'yodel' } }, s.c); assert.deepEqual([l.body.user.look.deco, l.body.user.look.horn], ['bolle', 'classico']); assert.equal((await call('GET', 'me', null, s.c)).body.user.look.deco, 'bolle');
});
