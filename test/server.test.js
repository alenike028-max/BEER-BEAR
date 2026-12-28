import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createServer } from '../src/server/index.js';

const client = async (port) => {
  const ws = new WebSocket(`ws://localhost:${port}/ws`), log = []; ws.on('message', d => log.push(JSON.parse(d)));
  await new Promise(r => ws.on('open', r));
  const until = async (f) => { for (let i = 0; i < 200; i++) { const m = log.findLast(f); if (m) return m; await new Promise(r => setTimeout(r, 10)); } throw new Error('timeout'); };
  return { ws, until, send: m => ws.send(typeof m === 'string' ? m : JSON.stringify(m)) };
};
test('due orsi entrano con il codice; codice sbagliato e spazzatura gestiti', async () => {
  const s = createServer(); await new Promise(r => s.server.listen(0, r)); const port = s.server.address().port;
  try {
    const a = await client(port); a.send('{{{'); a.send('null'); a.send({ t: 'join', name: '<b>Ugo' });
    const { code } = await a.until(m => m.t === 'meta'); assert.match(code, /^[A-Z]{4}$/);
    const c = await client(port); c.send({ t: 'join', code: 'AAAA' }); assert.ok((await c.until(m => m.t === 'err')).msg);
    const b = await client(port); b.send({ t: 'join', code: code.toLowerCase(), name: 'Pina' });
    const meta = await a.until(m => m.t === 'meta' && m.players.length === 2); assert.equal(meta.players[0].name, 'bUgo');
    a.send({ t: 'start' }); assert.equal((await b.until(m => m.t === 'meta' && m.phase === 'playing')).host, meta.host);
    a.ws.close(); assert.equal((await b.until(m => m.t === 'meta' && m.players.length === 1)).players[0].name, 'Pina');
    b.ws.close(); await new Promise(r => setTimeout(r, 100)); assert.equal(s.rooms.size, 0);
    assert.equal((await fetch(`http://localhost:${port}/..%2f..%2fpackage.json`)).status, 404);
  } finally { s.stop(); }
});
