/** Il "caos": attrezzi da usare, birre agitate, carrello, barile mimo, buttafuori ed eventi a sorpresa. `r` è sempre la Room. */
import * as K from './constants.js';
import { segBlocked, moveCircle } from './physics.js';
import * as Boss from './boss.js';
import * as Modes from './modes.js';
import * as Brews from './brews.js';
import { facing, nearCart } from './reach.js';

const { ITEMS, fwd, D } = K;
const r2 = (v) => Math.round(v * 100) / 100, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inHouse = (p) => p.z < D - 0.2 && p.x > 0 && p.x < K.W;
export const EVENTS = {
  blackout: { name: 'Blackout', desc: 'Salta la corrente: restate vicini alle torce.', secs: 22 },
  karaoke: { name: 'Karaoke', desc: 'Attira il Mastro. Ballate lì davanti per le mance, o staccatelo a panciate.', secs: 26 },
  tubo: { name: 'Tubo rotto', desc: 'La birra allaga la stanza: non correte.', secs: 20 },
};

export function setup(r) {
  const X = r.level.doorX, spot = () => { const q = r.level.rooms[r.rnd() * r.level.rooms.length | 0]; return r.nav.pos(r.nav.cell({ x: q.cx + (r.rnd() - .5) * 6, z: q.cz + (r.rnd() - .5) * 6 })); };
  r.evt = null; r.evtCd = 75 + r.rnd() * 40;
  r.addItem('carrello', X - 4, D + 3.4, { yaw: 0, cargo: [] });
  r.addItem('estintore', X + 3.4, D + 1.6, { ch: 6 });
  for (let i = 0; i < 2; i++) { const p = spot(); r.addItem('estintore', p.x, p.z, { ch: 6 }); }
  const base = { yaw: 0, stun: 0, path: null, repath: 0, cd: 0, wind: 0 };
  const inner = () => { let p, n = 0; do p = spot(); while (Math.hypot(p.x - X, p.z - D) < 12 && n++ < 20); return p; };
  for (let i = 0; i < (r.night >= 4 ? 2 : 1); i++) r.monsters.push({ ...base, type: 'mimo', mode: 'finto', gift: true, near: 0, ...inner(), yaw: r.rnd() * 6 });
  if (r.night >= 2) r.monsters.push({ ...base, type: 'buttafuori', mode: 'wander', mem: 0, ...inner() });
  if (!r.lesson) for (let n = r.mode === 'duello' ? 2 : 1; n > 0; n--) for (const k of Brews.KINDS) { const p = inner(); r.addItem(k, p.x, p.z); } // in fondo: il resto della notte non cambia
}

// ------------------------------------------------------------------- attrezzi
/** Tasto R: usa ciò che hai in mano, oppure il carrello che hai davanti. */
export function use(r, p) {
  if (p.ride) return void (p.ride = 0);
  if (p.cds.use > 0) return; const it = r.items.get(p.held);
  if (it?.kind === 'estintore') return spray(r, p, it);
  if (it) {
    const secs = K.SHAKE[it.kind]; if (!secs || it.fuse > 0) return;
    p.cds.use = .5; it.fuse = secs; it.dirty = true; it.last = p.id; r.ev('shake', { x: p.x, z: p.z, id: p.id, k: it.kind }); return;
  }
  const c = facing(p, [...r.items.values()].filter(i => i.kind === 'carrello'), 2.4, r.cols); if (!c) return;
  p.cds.use = .3;
  if (c.cargo.length) { const g = r.items.get(c.cargo.at(-1)); unload(r, g); if (g) { g.by = [p.id]; g.last = p.id; p.held = g.id; g.dirty = true; r.ev('grab', { x: g.x, z: g.z, k: g.kind }); } return; }
  if (!c.by.includes(p.id) && !rider(r, c)) { p.ride = c.id; r.ev('ride', { x: c.x, z: c.z, id: p.id }); }
}
export const rider = (r, c) => [...r.players.values()].find(p => p.ride === c.id);
/** Posa nel carrello davanti a p l'oggetto che ha in mano. */
export function stow(r, p) {
  const it = r.items.get(p.held), c = it && nearCart(p, r.items, it, r.cols); if (!c || rider(r, c)) return false;
  r.drop(p); if (it.by.length) return true; it.cart = c.id; c.cargo.push(it.id); it.vx = it.vz = it.vy = 0; it.dirty = true; r.ev('stow', { x: c.x, z: c.z, k: it.kind }); return true;
}
export function unload(r, it) { const c = it && r.items.get(it.cart); if (c) c.cargo = c.cargo.filter(i => i !== it.id); if (it) { it.cart = 0; it.dirty = true; } }

function spray(r, p, it) {
  if (it.ch <= 0) { p.cds.use = .6; r.ev('empty', { x: p.x, z: p.z, id: p.id }); return; }
  p.cds.use = .4; it.ch--; it.dirty = true; const [fx, fz] = fwd(p.yaw); r.ev('spray', { x: r2(p.x), z: r2(p.z), id: p.id, yaw: r2(p.yaw), n: it.ch }); r.noise(p.x, p.z, .35);
  r.push(p, 4, 5, .72, 1.6);
  let d = 2.3; while (d > .4 && segBlocked(p.x, p.z, p.x + fx * d, p.z + fz * d, r.cols)) d -= .3;
  spill(r, p.x + fx * d, p.z + fz * d, .95, 22, 1);
}
export function spill(r, x, z, rad, t, foam = 0) { const q = { x: r2(x), z: r2(z), r: rad, t }; if (foam) q.f = 1; r.puddles.push(q); if (r.puddles.length > 40) r.puddles.shift(); r.pd = true; }

/** Birra agitata: scoppia dovunque sia, anche in mano. */
export function boom(r, it) {
  const { x, z, kind } = it, R = K.BLAST[kind]; r.remove(it); r.ev('boom', { x: r2(x), z: r2(z), k: kind, r: R }); r.noise(x, z, 1);
  const from = (o) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || .01; return d > R || segBlocked(x, z, o.x, o.z, r.cols, 1) ? null : { d, k: 1 - d / R * .6, dx: dx / d, dz: dz / d }; };
  for (const p of r.players.values()) { const h = p.alive && from(p); if (!h) continue; p.ride = 0; r.shove(p, h.dx * 13 * h.k, h.dz * 13 * h.k); if (r.mode === 'rissa') Modes.knock(r, p, 34 * h.k, r.players.get(it.last), 'scoppio'); if (p.alive && h.d < R * .5 && p.down <= 0) { p.hp = Math.max(5, p.hp - 8); r.fall(p, 1.5); } }
  for (const m of [...r.monsters]) { const h = from(m); if (!h) continue; if (m.boss) { Boss.hit(r, m, { bottiglia: 26, cassa: 42, fusto: 70 }[kind] * (.6 + .4 * h.k), r.players.get(it.last)); continue; } m.stun = Math.max(m.stun, 2 + R * .5); m.wind = 0; m.path = null; moveCircle(m, h.dx * 1.6 * h.k, h.dz * 1.6 * h.k, .45, r.cols); if (m.carry) r.releaseCarry(m); if (m.type === 'mimo') cough(r, m); r.ev('mhit', { x: m.x, z: m.z, k: m.type }); }
  for (const o of [...r.items.values()]) { if (o.loaded || o.cart || o.by.length) continue; const h = from(o); if (!h) continue; const m = ITEMS[o.kind].mass; o.vx += h.dx * 9 * h.k / m; o.vz += h.dz * 9 * h.k / m; o.vy = 3 / m; r.damage(o, 5.5 * h.k); }
  for (let i = 0; i < Math.round(R - 1); i++) spill(r, x + (r.rnd() - .5) * R, z + (r.rnd() - .5) * R, .9, 25);
}

/** Carrello: porta il carico, scarica da solo nel furgone e soffre gli schianti. Ritorna true se l'oggetto è sul carrello. */
export function aboard(r, it) {
  const c = r.items.get(it.cart); if (!c) { it.cart = 0; it.y = .6; it.dirty = true; return false; }
  const i = c.cargo.indexOf(it.id), [fx, fz] = fwd(c.yaw), a = (i % 2 ? -.27 : .27), y = .5 + (i >> 1) * .42;
  it.x = c.x + fx * a; it.z = c.z + fz * a; it.y = y; it.yaw = c.yaw; it.vx = it.vz = it.vy = 0; if (c.dirty) it.dirty = true; return true;
}
export function stepCart(r, c, dt, impact) {
  const z = r.level.trucks.map(t => t.zone).find(q => c.x > q.x0 && c.x < q.x1) || r.level.zone; c.cd = Math.max(0, (c.cd || 0) - dt);
  if (c.cargo.length && !c.cd && c.x > z.x0 && c.x < z.x1 && c.z > z.z0 - .4 && c.z < z.z1) { const g = r.items.get(c.cargo[0]); c.cargo.shift(); c.cd = .3; if (g) { g.cart = 0; g.last = c.last; g.fuse = 0; r.load(g); } }
  if (impact > 3.4 && !c.cd) {
    c.cd = .8; r.ev('clang', { x: r2(c.x), z: r2(c.z) }); r.noise(c.x, c.z, .7);
    for (const id of [...c.cargo]) { const g = r.items.get(id); if (g) r.damage(g, impact * .6); }
    const p = rider(r, c); if (p) { p.ride = 0; r.fall(p, 1.3); }
  }
  if (!c.by.length && Math.hypot(c.vx, c.vz) > 3) for (const m of [...r.monsters]) if (m.boss) { if (!c.cd && dist(m, c) < 1.4) { c.cd = 1; Boss.hit(r, m, 30, r.players.get(c.last)); } } else if (m.stun <= 0 && dist(m, c) < 1) { m.stun = 1.8; if (m.carry) r.releaseCarry(m); if (m.type === 'mimo') cough(r, m); r.ev('mhit', { x: m.x, z: m.z, k: m.type }); }
}

// ------------------------------------------------------------------- barile mimo
/** Preso a panciate prima che morda, sputa quello che ha mangiato. */
export function cough(r, m) {
  if (m.mode !== 'finto') return; m.mode = 'via'; m.goal = null;
  if (!m.gift) return; m.gift = false; const k = ['liquore', 'trofeo', 'cassa'][r.rnd() * 3 | 0], a = r.rnd() * 6.28;
  const it = r.addItem(k, m.x, m.z, { y: .8, vx: Math.cos(a) * 2, vz: Math.sin(a) * 2, soft: true }); r.ev('cough', { x: r2(m.x), z: r2(m.z), k: it.kind });
}
export function bite(r, m, p) {
  m.mode = 'caccia'; m.t = 6; m.cd = 1.3; m.path = null; m.yaw = Math.atan2(-(p.x - m.x), -(p.z - m.z)); r.ev('bite', { x: r2(m.x), z: r2(m.z) });
  if (r.hurt(p, Math.min(34, 18 + r.night * 2), 'mimo')) { const d = dist(p, m) || 1; r.shove(p, (p.x - m.x) / d * 7, (p.z - m.z) / d * 7); }
}
export function stepMimo(r, m, dt, hard) {
  if (m.mode === 'finto') {
    const p = [...r.players.values()].find(o => o.alive && !o.sneak && !Brews.is(o, 'storta') && dist(o, m) < 1.1 && !segBlocked(o.x, o.z, m.x, m.z, r.cols));
    m.near = p ? m.near + dt : 0; if (m.near > 1) { m.near = 0; bite(r, m, p); } return;
  }
  if (m.mode === 'caccia') {
    const p = r.prey(m, 12); if ((m.t -= dt) <= 0 || !p) { m.mode = 'via'; m.goal = null; return; }
    if (dist(p, m) < 1.15) { if (m.cd <= 0) { bite(r, m, p); m.mode = 'via'; m.goal = null; } return; }
    r.go(m, p, 4.4 * hard, dt); return;
  }
  if (!m.goal) { const far = r.level.rooms.filter(q => Math.hypot(q.cx - m.x, q.cz - m.z) > 9), q = far[r.rnd() * far.length | 0] || r.level.rooms[0]; m.goal = r.nav.pos(r.nav.cell({ x: q.cx + (r.rnd() - .5) * 5, z: q.cz + (r.rnd() - .5) * 5 })); m.path = null; m.t = 14; }
  if ((m.t -= dt) <= 0 || r.go(m, m.goal, 4.6, dt)) { m.mode = 'finto'; m.goal = null; m.path = null; }
}

// ------------------------------------------------------------------- buttafuori
const dancing = (r, p) => p.dance > r.now;
export function stepButtafuori(r, m, dt, hard) {
  m.d = 0; m.mem = Math.max(0, m.mem - dt); const [fx, fz] = fwd(m.yaw), clear = (o) => !segBlocked(m.x, m.z, o.x, o.z, r.cols);
  if (m.wind > 0) {
    if ((m.wind -= dt) > 0) return; const p = r.players.get(m.tgt); m.cd = 1.4;
    if (p?.alive && !dancing(r, p) && !Brews.is(p, 'storta') && dist(p, m) < 1.9) { kick(r, p); Object.assign(m, { cd: 7, tgt: 0, mem: 0, mode: 'done', goal: null }); } return;
  }
  let best = null, bd = 99, party = r.evt?.k === 'karaoke' && dist(r.evt, m) < 7;
  for (const p of r.players.values()) {
    if (!p.alive || !inHouse(p)) continue; const d = dist(p, m); if (d > 11 || !clear(p)) continue;
    if (Brews.is(p, 'storta')) continue; if (dancing(r, p)) { if (d < 7) party = true; continue; } // chi balla è un cliente
    if ((d < 2.4 && !p.sneak || (( p.x - m.x) * fx + (p.z - m.z) * fz) / d > .35 || m.tgt === p.id && m.mem > 0) && d < bd) { bd = d; best = p; }
  }
  if (party) { m.d = 1; m.tgt = 0; m.mem = 0; m.mode = 'balla'; return; }
  if (best && m.cd <= 0) { if (m.tgt !== best.id) r.ev('hey', { x: r2(m.x), z: r2(m.z) }); m.tgt = best.id; m.mem = 2.5; m.mode = 'hunt'; m.goal = { x: best.x, z: best.z }; }
  if (m.mode === 'hunt' && m.mem > 0) {
    if (best && bd < 1.45) { m.wind = .5; m.yaw = Math.atan2(-(best.x - m.x), -(best.z - m.z)); return; }
    r.go(m, m.goal, 4.7 * hard, dt); return;
  }
  m.tgt = 0; r.wander(m, 1.9 * hard, dt);
}
function kick(r, p) {
  r.drop(p); p.ride = 0; p.st.fuori++; p.hp = Math.max(5, p.hp - 10); r.ev('kick', { x: r2(p.x), z: r2(p.z), id: p.id });
  p.x = r.level.doorX; p.z = D + 1.4; r.send(p.id, { t: 'tp', x: p.x, z: p.z, yaw: Math.PI, fly: 1 }); r.shove(p, 0, 13); r.fall(p, 1.5);
}

// ------------------------------------------------------------------- eventi a sorpresa
export function stepEvents(r, dt) {
  const e = r.evt;
  if (!e) {
    if ((r.evtCd -= dt) > 0 || r.time < 25) return;
    const l = Object.keys(EVENTS).filter(k => k !== r.lastEvt && !(k === 'blackout' && r.mod === 'blackout')), k = l[r.rnd() * l.length | 0]; return start(r, k);
  }
  if ((e.t -= dt) <= 0) return stop(r);
  if ((e.n -= dt) > 0) return;
  if (e.k === 'karaoke') {
    e.n = 1; for (const m of r.monsters) if (m.type === 'mastro' && m.stun <= 0 && dist(m, e) < 26 && m.mode !== 'hunt') { m.mode = 'hunt'; m.heard = 6; m.goal = { x: e.x, z: e.z }; m.repath = 0; m.wait = 0; }
    for (const p of r.players.values()) if (p.alive && dancing(r, p) && dist(p, e) < 4.5 && e.tip < 80) { e.tip += 5; r.money += 5; if (r.mode === 'duello') r.teams[p.team].m += 5; r.ev('tip', { x: r2(p.x), z: r2(p.z), v: 5 }); }
  } else if (e.k === 'tubo') { e.n = 1.1; const a = r.rnd() * 6.28, d = Math.sqrt(r.rnd()) * 3.8; spill(r, e.x + Math.cos(a) * d, e.z + Math.sin(a) * d, .85, 24.5); }
}
export function start(r, k) {
  const near = [...r.players.values()].find(p => p.alive && inHouse(p)), l = r.level.rooms.filter(q => !near || Math.hypot(q.cx - near.x, q.cz - near.z) < 20), q = l[r.rnd() * l.length | 0], c = r.nav.pos(r.nav.cell({ x: q.cx, z: q.cz }));
  r.lastEvt = k; r.evt = { k, x: c.x, z: c.z, t: EVENTS[k].secs, n: .5, tip: 0 }; r.ev('evt', { k, x: c.x, z: c.z, room: q.name });
}
export function stop(r) { if (!r.evt) return; r.ev('evtend', { k: r.evt.k, x: r.evt.x, z: r.evt.z }); r.evt = null; r.evtCd = 60 + r.rnd() * 50; }
