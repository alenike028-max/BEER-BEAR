/** Clienti fantasma: chiedono una birra precisa. Serviti aiutano, ignorati si arrabbiano. `r` è sempre la Room. */
import * as Grip from './grip.js';
import { ITEMS, D } from './constants.js';
import { segBlocked } from './physics.js';
import { facing } from './reach.js';
import * as Brews from './brews.js';
export const GUESTS = {
  ragioniere: { name: 'Ragionier Spuma', help: 'lascia una mancia nell\'incasso', color: '#9fc4cc' },
  nonna: { name: 'Nonna Luppola', help: 'addormenta i mostri e cura gli orsi', color: '#b9a9c6' },
  facchino: { name: 'Facchino Ettore', help: 'porta un pezzo di valore nel furgone', color: '#a3bfae' },
};
export const PATIENCE = 120, FURY = 40, RANGE = 2.6;
const EASY = ['boccale', 'bottiglia', 'cassa'], HARD = [...EASY, 'liquore', ...Brews.KINDS];
const r2 = (v) => Math.round(v * 100) / 100, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** s: 0 aspetta che arrivi qualcuno, 1 ha ordinato, 2 è arrabbiato. */
export const waiting = (g) => g.s > 0;
export const pack = (r) => r.guests.map(g => ({ k: g.k, x: r2(g.x), z: r2(g.z), yaw: r2(g.yaw), s: g.s, o: g.o || undefined, t: Math.ceil(g.t), st: g.stun > 0 ? 1 : 0 }));

export function setup(r) {
  r.guests = []; const L = r.level, far = L.rooms.filter(q => !q.arena && Math.hypot(q.cx - L.doorX, q.cz - D) > 10), kinds = Object.keys(GUESTS);
  for (let n = r.night < 3 ? 2 : 3; n > 0; n--) {
    const [k] = kinds.splice(r.rnd() * kinds.length | 0, 1), [q] = far.splice(r.rnd() * far.length | 0, 1); if (!q) return;
    const p = r.nav.pos(r.nav.cell({ x: q.cx + (r.rnd() < .5 ? -2.4 : 2.4), z: q.cz + (r.rnd() < .5 ? -2.4 : 2.4) })); r.guests.push({ k, x: p.x, z: p.z, yaw: r.rnd() * 6, s: 0, o: '', t: 0, stun: 0, cd: 0, path: null, repath: 0 });
  }
}
const A = (r, it) => { const a = r.level.arena; return a && it.x > a.x0 && it.x < a.x1 && it.z > a.z0 && it.z < a.z1; };
const free = (r, k) => [...r.items.values()].some(i => i.kind === k && !i.loaded && !(i.fuse > 0) && !A(r, i));
/** Sceglie qualcosa che nel locale c'è davvero. Falso se non resta niente da chiedere. */
function order(r, g, again = false) {
  const l = (r.night < 2 ? EASY : HARD).filter(k => free(r, k) && !r.guests.some(o => o !== g && o.o === k)); if (!l.length) return false;
  g.o = l[r.rnd() * l.length | 0]; r.ev('ordine', { x: r2(g.x), z: r2(g.z), k: g.k, o: g.o, again: again ? 1 : 0 }); return true;
}
function leave(r, g, why) { r.guests = r.guests.filter(o => o !== g); r.ev('addio', { x: r2(g.x), z: r2(g.z), k: g.k, why }); }

/** Il cliente davanti a p, se sta aspettando qualcosa. Uguale per server e client. */
export const facingGuest = (p, list, cols) => facing(p, list.filter(waiting), RANGE, cols);
/** Tasto E con l'oggetto giusto in mano. */
export function serve(r, p) {
  const it = r.items.get(p.held), g = it && r.guests.length && facingGuest(p, r.guests, r.cols); if (!g || g.o !== it.kind || it.by.length > 1 || it.fuse > 0) return false;
  give(r, g, it, p); return true;
}
function give(r, g, it, p) {
  r.remove(it); if (p) p.st.serviti++; const angry = g.s === 2, e = { x: r2(g.x), z: r2(g.z), k: g.k, o: it.kind, id: p?.id, pace: angry ? 1 : 0 };
  if (!angry && g.k === 'ragioniere') { e.v = 120 + 15 * Math.min(14, r.night); r.money += e.v; }
  if (!angry && g.k === 'nonna') {
    for (const m of r.monsters) if (!m.boss && m.mode !== 'finto') { m.stun = Math.max(m.stun, 15); m.wind = 0; m.path = null; if (m.carry) r.releaseCarry(m); }
    for (const o of r.players.values()) if (o.alive) o.hp = Math.min(r.maxHp(), o.hp + 50);
  }
  if (!angry && g.k === 'facchino') {
    const worth = (i) => i.value + i.litres * 6, l = [...r.items.values()].filter(i => !i.loaded && !i.cart && !i.by.length && !i.owner && !(i.fuse > 0) && !ITEMS[i.kind].tool && !ITEMS[i.kind].brew && !A(r, i) && !r.monsters.some(m => m.carry === i.id) && !r.guests.some(o => o !== g && o.o === i.kind)).sort((a, b) => worth(b) - worth(a));
    if (l[0]) { e.what = l[0].kind; l[0].last = 0; r.load(l[0]); }
  }
  r.guests = r.guests.filter(o => o !== g); r.ev('servito', e);
}
/** Panciata o SPINGI: ferma per un po' chi è arrabbiato. */
export function shove(r, g, secs) { if (g.s !== 2) return; g.stun = Math.max(g.stun, secs + 1.5); g.path = null; r.ev('mhit', { x: g.x, z: g.z, k: g.k }); }
/** LUCE: i clienti arrabbiati svaniscono. */
export function light(r, p) { for (const g of [...r.guests]) if (g.s === 2 && dist(g, p) < 9 && !segBlocked(p.x, p.z, g.x, g.z, r.cols)) leave(r, g, 'luce'); }

export function step(r, dt) {
  for (const g of [...r.guests]) {
    const near = [...r.players.values()].filter(p => p.alive).sort((a, b) => dist(a, g) - dist(b, g))[0], sees = near && dist(near, g) < 7 && !segBlocked(near.x, near.z, g.x, g.z, r.cols);
    if (g.s < 2 && sees) { let a = Math.atan2(-(near.x - g.x), -(near.z - g.z)) - g.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); g.yaw += a * Math.min(1, dt * 5); }
    if (!g.s) { if (sees) { if (order(r, g)) { g.s = 1; g.t = PATIENCE; } else leave(r, g, 'niente'); } continue; }
    // tirata o posata vicino: vale come servita, purché l'abbia portata un orso
    const it = [...r.items.values()].find(i => i.kind === g.o && i.last && !i.by.length && !i.loaded && !i.cart && !(i.fuse > 0) && dist(i, g) < 1.35 && !segBlocked(i.x, i.z, g.x, g.z, r.cols)); if (it) { give(r, g, it, r.players.get(it.last)); continue; }
    if (g.s === 1 && !free(r, g.o) && !order(r, g, true)) { leave(r, g, 'niente'); continue; }
    if (g.grab) continue; g.t -= dt;
    if (g.s === 1) { if (g.t <= 0) { g.s = 2; g.t = FURY; g.cd = 1.5; r.ev('furia', { x: r2(g.x), z: r2(g.z), k: g.k, o: g.o }); r.noise(g.x, g.z, .9); } continue; }
    if (g.t <= 0) { leave(r, g, 'stanco'); continue; }
    g.cd = Math.max(0, g.cd - dt); if (g.stun > 0) { g.stun -= dt; continue; }
    const p = r.prey(g, 60); if (!p || g.cd > 0) continue;
    if (dist(p, g) < 1.2) { // strilla in faccia: cade quello che hai in mano e il Mastro sente
      g.cd = 4; if (r.hurt(p, Math.max(0, Math.min(10, p.hp - 5)), 'cliente')) { Grip.grab(r, p, 'urlo', g); r.noise(p.x, p.z, .8); } continue;
    }
    r.go(g, p, 3.5, dt);
  }
}
