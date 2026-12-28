import { Room } from '../shared/room.js';
import { TICK } from '../shared/constants.js';
export function connectRemote(name, code, onMsg, onClose) {
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => ws.send(JSON.stringify({ t: 'join', name, code }));
  ws.onmessage = (e) => onMsg(JSON.parse(e.data)); ws.onclose = () => onClose();
  return { send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, close: () => { ws.onclose = null; ws.close(); } };
}
/** Da soli la stessa simulazione gira qui nel browser. */
export function connectLocal(name, onMsg) {
  const room = new Room('SOLO', (id, m) => onMsg(JSON.parse(JSON.stringify(m))), Math.random() * 1e9 | 0);
  onMsg({ t: 'you', id: 'io' }); room.join('io', name);
  let prev = performance.now(), acc = 0;
  const h = setInterval(() => { const n = performance.now(); acc = Math.min(.25, acc + (n - prev) / 1000); prev = n; if (conn.paused) { acc = 0; return; } while (acc >= TICK) { acc -= TICK; room.tick(TICK); } }, 16);
  const conn = { room, paused: false, send: (m) => room.msg('io', m), close: () => clearInterval(h) }; return conn;
}
