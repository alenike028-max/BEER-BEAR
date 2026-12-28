import { Room } from '../shared/room.js';
import { TICK } from '../shared/constants.js';
import { api } from './account.js';

const wait = (ms) => new Promise(r => setTimeout(r, ms));
/** Orologio in un worker: così la partita non si ferma se il capo squadra cambia scheda. */
function ticker(cb) {
  let stop = null, h = 0; const plain = () => { if (!h) h = setInterval(cb, 16); };
  try { const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], { type: 'text/javascript' })), w = new Worker(url); w.onmessage = cb; w.onerror = () => { w.terminate(); plain(); }; stop = () => w.terminate(); } catch { plain(); }
  return () => { stop?.(); clearInterval(h); };
}
function runRoom(code, send, day, guide) {
  const room = new Room(code, send, Math.random() * 1e9 | 0, day, guide), c = { room, paused: false }; let prev = performance.now(), acc = 0;
  c.stop = ticker(() => { const n = performance.now(); acc = Math.min(.5, acc + (n - prev) / 1000); prev = n; if (c.paused) { acc = 0; return; } while (acc >= TICK) { acc -= TICK; room.tick(TICK); } }); return c;
}
/** Da soli: la simulazione gira qui nel browser. */
export function connectLocal(me, onMsg, day = null, guide = false) {
  const c = runRoom('SOLO', (id, m) => onMsg(JSON.parse(JSON.stringify(m))), day, guide); onMsg({ t: 'you', id: 'io' }); c.room.join('io', me.name, me.look);
  return Object.assign(c, { solo: true, send: (m) => c.room.msg('io', m), close: () => c.stop() });
}
/** Server dedicato (Node), quando c'è. */
export function connectServer(cfg, me, code, onMsg, onClose) {
  const base = cfg.server ? cfg.server.replace(/^http/, 'ws').replace(/\/$/, '') : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`, ws = new WebSocket(base + '/ws');
  ws.onopen = () => ws.send(JSON.stringify({ t: 'join', name: me.name, look: me.look, code })); ws.onmessage = (e) => onMsg(JSON.parse(e.data)); ws.onclose = () => onClose('Connessione persa. Riprova.');
  return { send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, close: () => { ws.onclose = null; ws.close(); } };
}

// ------------------------------------------------------------- da browser a browser
const gathered = (pc) => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
/** Chi crea la squadra fa girare la partita e manda lo stato agli altri tre. */
export async function hostPeer(cfg, me, open, onMsg, onClose) {
  const { code, key } = await api('rooms', { name: me.name, open }), peers = new Map(); let n = 1, live = true, fails = 0;
  const c = runRoom(code, (id, m) => { if (id === 'io') return onMsg(JSON.parse(JSON.stringify(m))); const p = peers.get(id); if (p?.ch.readyState !== 'open') return; if (p.ch.bufferedAmount > 3e6) return drop(id); p.ch.send(JSON.stringify(m)); });
  const drop = (id) => { const p = peers.get(id); if (!p) return; peers.delete(id); c.room.leave(id); try { p.pc.close(); } catch { /* già chiuso */ } };
  c.open = open; onMsg({ t: 'you', id: 'io' }); c.room.join('io', me.name, me.look);
  async function accept({ ticket, offer }) {
    const pc = new RTCPeerConnection({ iceServers: cfg.ice }), id = 'p' + n++;
    pc.ondatachannel = ({ channel: ch }) => {
      ch.onmessage = (e) => {
        if (typeof e.data !== 'string' || e.data.length > 16384) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return;
        if (peers.has(id)) return c.room.msg(id, m); if (m.t !== 'join') return;
        if (c.room.players.size >= 4) return ch.send(JSON.stringify({ t: 'err', msg: 'La squadra è già al completo (4 orsi).' }));
        peers.set(id, { pc, ch }); ch.send(JSON.stringify({ t: 'you', id })); c.room.join(id, m.name, m.look);
      }; ch.onclose = () => drop(id);
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') drop(id); };
    await pc.setRemoteDescription({ type: 'offer', sdp: offer }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    await api(`rooms/${code}/answer`, { key, ticket, answer: pc.localDescription.sdp });
  }
  (async () => { while (live) { try { const r = await api(`rooms/${code}/poll`, { key, players: c.room.players.size, phase: c.room.phase, night: c.room.night, open: c.open }); fails = 0; for (const o of r.offers) accept(o).catch(() => {}); } catch (e) { if (++fails > 8 && !peers.size && live) { c.close(); onClose(e.message); } } await wait(c.room.phase === 'playing' ? 4000 : 1500); } })();
  const bye = () => c.close(); addEventListener('pagehide', bye);
  return Object.assign(c, { host: true, send: (m) => c.room.msg('io', m), close() { if (!live) return; live = false; removeEventListener('pagehide', bye); c.stop(); for (const id of [...peers.keys()]) drop(id); api(`rooms/${code}/close`, { key }, { keepalive: true }).catch(() => {}); } });
}
export async function joinPeer(cfg, me, code, onMsg, onClose) {
  const pc = new RTCPeerConnection({ iceServers: cfg.ice }), ch = pc.createDataChannel('g'); let live = true;
  const end = (m) => { if (!live) return; live = false; pc.close(); onClose(m); };
  try {
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); const { ticket } = await api(`rooms/${code}/join`, { offer: pc.localDescription.sdp });
    const opened = new Promise((ok) => { ch.onopen = ok; }); let answer = null; for (let i = 0; i < 30 && !answer; i++) { await wait(700); answer = (await api(`rooms/${code}/wait`, { ticket })).answer; }
    if (!answer) throw new Error('Il capo squadra non risponde. Riprova.'); await pc.setRemoteDescription({ type: 'answer', sdp: answer });
    if (await Promise.race([opened.then(() => true), wait(14000)]) !== true) throw new Error('Collegamento diretto non riuscito: una delle due reti lo blocca. Provate a cambiare chi crea la squadra, o un\'altra rete.');
  } catch (e) { live = false; pc.close(); throw e; }
  ch.onmessage = (e) => onMsg(JSON.parse(e.data)); ch.onclose = () => end('Il capo squadra è uscito.'); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end('Connessione persa. Riprova.'); };
  const bye = () => { live = false; pc.close(); }; addEventListener('pagehide', bye);
  ch.send(JSON.stringify({ t: 'join', name: me.name, look: me.look })); return { send: (m) => { if (ch.readyState === 'open') ch.send(JSON.stringify(m)); }, close() { live = false; removeEventListener('pagehide', bye); pc.close(); } };
}
