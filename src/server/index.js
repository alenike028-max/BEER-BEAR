import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Room } from '../shared/room.js';
import { TICK } from '../shared/constants.js';
import { serve } from '../api/handler.js';

const DIST = fileURLToPath(new URL('../../dist/web', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const ABC = 'BCDFGHLMNPRSTVZ', MAX_ROOMS = 60;

/** p2p: come su Vercel, le partite girano tra i browser e qui restano solo pagine e API. */
export function createServer({ p2p = process.env.P2P === '1' } = {}) {
  const rooms = new Map(); let nextId = 1;
  const server = http.createServer(async (req, res) => {
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (url.startsWith('/api/')) return serve(req, res, url.slice(5), !p2p);
      if (url === '/salute') return res.end('ok');
      const file = normalize(join(DIST, url === '/' ? 'index.html' : url));
      if (!file.startsWith(DIST + sep)) throw 0;
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(body);
    } catch { res.writeHead(404).end('Non trovato'); }
  });
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 });
  const newCode = () => { let c; do c = Array.from({ length: 4 }, () => ABC[Math.random() * ABC.length | 0]).join(''); while (rooms.has(c)); return c; };

  wss.on('connection', (ws) => {
    if (wss.clients.size > MAX_ROOMS * 5) return ws.close(1013);
    const id = 'p' + nextId++; let entry = null, tokens = 80, last = Date.now();
    ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
    const send = (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
    ws.on('message', (raw) => {
      const now = Date.now(); tokens = Math.min(80, tokens + (now - last) * 0.06); last = now; // ~60 messaggi/s
      if (--tokens < 0) return;
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (entry) return entry.room.msg(id, m);
      if (m.t !== 'join') return;
      let code = String(m.code || '').toUpperCase();
      if (!code) {
        if (rooms.size >= MAX_ROOMS) return send({ t: 'err', msg: 'Server pieno, riprova tra poco.' });
        code = newCode(); const e = { sockets: new Map() };
        e.room = new Room(code, (pid, msg) => { const s = e.sockets.get(pid); if (s?.readyState === 1 && s.bufferedAmount < 1e6) s.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); }, Math.random() * 1e9 | 0);
        rooms.set(code, e);
      }
      const e = rooms.get(code); if (!e) return send({ t: 'err', msg: 'Nessuna stanza con questo codice.' });
      if (e.sockets.size >= 4) return send({ t: 'err', msg: 'La squadra è già al completo (4 orsi).' });
      entry = e; e.sockets.set(id, ws); send({ t: 'you', id }); e.room.join(id, m.name, m.look);
    });
    ws.on('close', () => {
      if (!entry) return; entry.sockets.delete(id); entry.room.leave(id);
      if (!entry.sockets.size) rooms.delete(entry.room.code);
    });
  });
  let prev = performance.now(), acc = 0;
  const loop = setInterval(() => {
    const now = performance.now(); acc = Math.min(0.25, acc + (now - prev) / 1000); prev = now;
    while (acc >= TICK) { acc -= TICK; for (const e of rooms.values()) try { e.room.tick(TICK); } catch (err) { console.error('tick', e.room.code, err); } }
  }, 10);
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
  server.on('close', () => { clearInterval(loop); clearInterval(beat); });
  return { server, rooms, stop: () => { for (const c of wss.clients) c.terminate(); server.close(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  const game = createServer();
  game.server.listen(port, () => console.log(`BEER BEAR pronto su http://localhost:${port}`));
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { game.stop(); process.exit(0); }); // l'hosting riavvia così
}
