/**
 * Prese: i mostri fanno davvero qualcosa del tuo corpo, invece di spostarti di colpo.
 * porta: il Buttafuori ti trascina all'ingresso; lancia: ti alza sopra la testa; volo: sei in aria;
 * gola: il Mastro ti solleva; morso: sei nel barile; faccia: lo Gnomo ti è saltato addosso; urlo: un cliente furioso.
 */
import { D, fwd } from './constants.js';
import { moveCircle } from './physics.js';

const r2 = (v) => Math.round(v * 100) / 100, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Quanti strattoni servono per liberarsi da soli. */
export const FREE = { porta: 12, gola: 6, morso: 6, faccia: 4 };
const LAST = { lancia: .65, gola: 1.35, morso: 1.25, faccia: 1.7, urlo: .75 };
/** Fermo nella presa: niente passi e niente azioni. Con lo Gnomo in faccia invece si può scappare alla cieca. */
export const stuck = (p) => !!p.grip && p.grip.k !== 'faccia';

export function grab(r, p, k, m) {
  if (!p.alive || p.grip || p.down > 0 && k !== 'porta' || m.grab || dist(p, m) > 4) return false;
  r.drop(p); p.ride = 0; p.dance = 0; p.down = 0; p.grip = { k, m, t: LAST[k] || 0, n: 0, at: 0 }; m.grab = k; m.wind = 0; m.path = null;
  if (k === 'porta') { const l = r.nav.path(m, door(r)) || []; let len = 0, a = m; for (const q of l) { len += dist(a, q); a = q; } p.grip.v = Math.max(4.6, Math.min(9.5, len / 4.5)); p.grip.t = 9; }
  r.ev('presa', { x: r2(p.x), z: r2(p.z), id: p.id, k, m: m.type || m.k }); return true;
}
const door = (r) => ({ x: r.level.doorX, z: D - 1 });
/** In aria per T secondi, con un arco alto h; se c'è un muro ci si sbatte contro. */
export function fly(r, p, dx, dz, d, { T = .7, h = 1.1, fall = 0 } = {}) {
  if (!p.alive || p.grip && p.grip.k !== 'volo') return; const l = Math.hypot(dx, dz) || 1;
  r.drop(p); p.ride = 0; p.dance = 0; p.grip = { k: 'volo', m: null, t: T, T, h, fall, vx: dx / l * d / T, vz: dz / l * d / T, n: 0, at: 0 }; r.ev('volo', { x: r2(p.x), z: r2(p.z), id: p.id });
}
export function free(r, p, stun = 0) {
  const g = p.grip; if (!g) return; p.grip = null; p.budget = 2; if (g.m) { g.m.grab = ''; g.m.path = null; if (stun) g.m.stun = Math.max(g.m.stun || 0, stun); after(r, g); }
  r.send(p.id, { t: 'tp', x: p.x, z: p.z });
}
/** Che cosa fa il mostro quando ha finito con te. */
function after(r, g) {
  const m = g.m; if (g.k === 'morso') Object.assign(m, { mode: 'via', goal: null }); if (g.k === 'gola') m.cd = 1.6; if (g.k === 'urlo') m.cd = 4;
  if (g.k === 'porta' || g.k === 'lancia') Object.assign(m, { cd: 7, tgt: 0, mem: 0, mode: 'done', goal: null });
}
/** Uno strattone: dopo abbastanza colpi la presa cede. */
export function struggle(r, p) {
  const g = p.grip, need = FREE[g?.k]; if (!need || r.now < g.at) return; g.at = r.now + .09; g.n++; r.ev('strattone', { x: r2(p.x), z: r2(p.z), id: p.id });
  if (g.n < need) return; const { k, m } = g; r.ev('libero', { x: r2(p.x), z: r2(p.z), id: p.id, k }); free(r, p, 1.6); if (k === 'faccia') { m.stun = 0; vanish(r, m, p); } r.push(p, 2.2, 5, -1, 0);
}
/** Lo Gnomo si dissolve e ricompare lontano. */
export function vanish(r, m, p) {
  r.ev('svanito', { x: r2(m.x), z: r2(m.z) }); const far = r.level.rooms.filter(q => Math.hypot(q.cx - p.x, q.cz - p.z) > 18), q = far[r.rnd() * far.length | 0] || r.level.rooms[0];
  Object.assign(m, r.nav.pos(r.nav.cell({ x: q.cx + 2.6, z: q.cz + 2.6 })), { mode: 'done', goal: null, path: null, stun: 6, cd: 3 });
}
export function step(r, dt) {
  for (const p of r.players.values()) {
    const g = p.grip; if (!g) continue; const m = g.m;
    if (!p.alive) { free(r, p); continue; }
    if (m && ((m.stun > 0) || !(r.monsters.includes(m) || r.guests.includes(m)))) { r.ev('libero', { x: r2(p.x), z: r2(p.z), id: p.id, k: g.k }); free(r, p); continue; }
    g.t -= dt; HOLD[g.k](r, p, g, m, dt);
  }
  for (const m of [...r.monsters, ...r.guests]) if (m.grab && ![...r.players.values()].some(p => p.grip?.m === m)) { m.grab = ''; m.path = null; } // il giocatore è uscito
}
const ahead = (r, p, m, d) => { const [fx, fz] = fwd(m.yaw); p.x = m.x; p.z = m.z; moveCircle(p, fx * d, fz * d, .25, r.cols); };
const HOLD = {
  porta(r, p, g, m, dt) {
    const at = r.go(m, door(r), g.v, dt); m.mv = 1; const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || .01;
    if (d > 1.05) { moveCircle(p, dx / d * (1.05 - d), dz / d * (1.05 - d), .3, r.cols); if (dist(p, m) > 1.7) ahead(r, p, m, -.6); }
    if (!at && g.t > 0) return;
    if (dist(m, door(r)) > 2) Object.assign(m, door(r)); m.yaw = Math.PI; m.path = null; g.k = m.grab = 'lancia'; g.t = LAST.lancia; r.ev('presa', { x: r2(p.x), z: r2(p.z), id: p.id, k: 'lancia', m: m.type });
  },
  lancia(r, p, g, m) {
    ahead(r, p, m, .3); if (g.t > 0) return; p.st.fuori++; p.hp = Math.max(Math.min(5, p.hp), p.hp - 10); r.ev('kick', { x: r2(p.x), z: r2(p.z), id: p.id }); p.x = r.level.doorX; p.z = D - .6;
    free(r, p); fly(r, p, (r.rnd() - .5) * .3, 1, 5.6, { T: .95, h: 1.7, fall: 1.5 });
  },
  volo(r, p, g, m, dt) {
    const hit = moveCircle(p, g.vx * dt, g.vz * dt, .4, r.cols); if (hit) { const v = g.vx * hit.nx + g.vz * hit.nz; if (v < -3 && !g.hit) { g.hit = 1; r.ev('tonfo', { x: r2(p.x), z: r2(p.z), id: p.id }); r.noise(p.x, p.z, .6); } if (v < 0) { g.vx -= hit.nx * v * 1.25; g.vz -= hit.nz * v * 1.25; } }
    if (g.t > 0) return; free(r, p); r.ev('atterra', { x: r2(p.x), z: r2(p.z), id: p.id }); if (g.fall && p.down <= 0) r.fall(p, g.fall);
  },
  gola(r, p, g, m) { ahead(r, p, m, .85); if (g.t > 0) return; const [fx, fz] = fwd(m.yaw); free(r, p); r.ev('scaglia', { x: r2(m.x), z: r2(m.z) }); fly(r, p, fx, fz, 5, { h: .9, fall: .7 }); },
  morso(r, p, g, m) { ahead(r, p, m, .12); if (g.t > 0) return; const [fx, fz] = fwd(m.yaw); free(r, p); r.ev('sputato', { x: r2(m.x), z: r2(m.z) }); fly(r, p, fx, fz, 4.2, { h: 1.2, fall: .5 }); },
  faccia(r, p, g, m) { const [fx, fz] = fwd(p.yaw); m.x = p.x + fx * .4; m.z = p.z + fz * .4; m.yaw = p.yaw + Math.PI; if (g.t > 0) return; free(r, p); vanish(r, m, p); },
  urlo(r, p, g, m) { m.yaw = Math.atan2(-(p.x - m.x), -(p.z - m.z)); if (g.t > 0) return; const dx = p.x - m.x, dz = p.z - m.z; free(r, p); fly(r, p, dx, dz, 3.4, { T: .55, h: .5 }); },
};
/** Per lo stato: tipo, posto del mostro nell'elenco (clienti da 100 in su), altezza da terra, strattoni fatti. */
export function pack(r, p) {
  const g = p.grip; if (!g) return undefined; const u = g.k === 'volo' ? 1 - g.t / g.T : 0, y = { volo: g.h * 4 * u * (1 - u), lancia: 1.55, gola: .62 }[g.k] || 0;
  const i = g.m ? r.monsters.indexOf(g.m) : -1; return [g.k, i >= 0 ? i : g.m ? 100 + r.guests.indexOf(g.m) : -1, r2(Math.max(0, y)), FREE[g.k] ? r2(g.n / FREE[g.k]) : -1];
}
