/** I boss: ogni cinque notti uno occupa la sala grande e il furgone non parte finché non è a terra. `r` è sempre la Room. */
import * as Grip from './grip.js';
import * as K from './constants.js';
import { segBlocked, moveCircle } from './physics.js';
import { spill } from './chaos.js';

const { fwd, BOSSES } = K, R = 0.75;
const r2 = (v) => Math.round(v * 100) / 100, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const yawTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
export const inArena = (r, p, m = 0) => { const a = r.level.arena; return !!a && p.x > a.x0 - m && p.x < a.x1 + m && p.z > a.z0 - m && p.z < a.z1 + m; };
export const alive = (r) => r.monsters.find(m => m.boss);

export function setup(r) {
  r.shots = []; r.bossDown = false; const k = r.level.boss; if (!k) return;
  // nelle notti dei boss il locale è più tranquillo: il pericolo è lui
  r.monsters = r.monsters.filter((m, i) => m.type !== 'buttafuori' && r.monsters.findIndex(o => o.type === m.type) === i);
  const a = r.level.arena, max = Math.round(BOSSES[k].hp * (.65 + .35 * r.crew) * (1 + .3 * Math.floor((r.night - 5) / 15)));
  r.monsters.push({ type: k, boss: true, x: a.cx + 2.4, z: a.cz + 2.4, yaw: 0, stun: 0, cd: 1.5, wind: 0, daze: 0, hp: max, max, mode: 'dorme', act: '', t: 0, away: 0, last: '' });
}

/** Colpo al boss. Stordito, incassa molto di più. */
export function hit(r, m, dmg, p) {
  if (m.hp <= 0) return; if (m.mode === 'dorme') wake(r, m);
  const v = Math.round(dmg * (m.daze > 0 ? 1.6 : 1)); m.hp -= v; r.ev('bosshit', { x: r2(m.x), z: r2(m.z), v, id: p?.id });
  if (m.hp > 0) return;
  r.monsters = r.monsters.filter(o => o !== m); r.shots = []; r.bossDown = true; for (const o of r.players.values()) if (o.alive && o.drunk >= 50) o.st.brillo = 1;
  r.addItem('corona', m.x, m.z, { y: 1.4, soft: true }); r.ev('bossko', { x: r2(m.x), z: r2(m.z), k: m.type });
}
function wake(r, m) { m.mode = 'lotta'; m.cd = 1.8; r.ev('boss', { x: r2(m.x), z: r2(m.z), k: m.type }); }

const front = (m, o) => { const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz) || .01, [fx, fz] = fwd(m.yaw); return { d, dx: dx / d, dz: dz / d, cos: (dx * fx + dz * fz) / d }; };
const strike = (r, m, p, dmg, push) => { const f = front(m, p); if (r.hurt(p, dmg, m.type) || push > 11) { if (push < 9) r.shove(p, f.dx * push, f.dz * push); else Grip.fly(r, p, f.dx, f.dz, push * .42, { h: push * .1 }); } };
const foes = (r) => [...r.players.values()].filter(p => p.alive && inArena(r, p, 1.5));

/** Ogni mossa: `wind` secondi di preavviso, poi `go` parte e `run` va avanti finché ritorna true. */
const MOVES = {
  pestone: { wind: .6, go(r, m) { const [fx, fz] = fwd(m.yaw); r.ev('slam', { x: r2(m.x + fx * 1.2), z: r2(m.z + fz * 1.2), k: m.type }); for (const p of foes(r)) { const f = front(m, p); if (f.d < 3 && (f.d < 1.4 || f.cos > .15)) strike(r, m, p, 24, 9); } m.t = .5; }, run: (r, m, dt) => (m.t -= dt) <= 0 },
  lancio: {
    wind: .75,
    go(r, m) {
      const l = foes(r), n = m.hp < m.max / 2 ? 4 : 3, a = r.level.arena; m.t = .8;
      const free = [...r.items.values()].filter(i => K.SHAKE[i.kind] && !i.loaded && inArena(r, i)).length;
      for (let i = 0; i < n; i++) {
        const p = l[i % Math.max(1, l.length)] || m, q = i < l.length ? 0 : 3.4, c = (v, lo, hi) => Math.max(lo + 1, Math.min(hi - 1, v));
        const s = { x: r2(c(p.x + (r.rnd() - .5) * 2 * q, a.x0, a.x1)), z: r2(c(p.z + (r.rnd() - .5) * 2 * q, a.z0, a.z1)), t: 1.05 + i * .22, whole: i === n - 1 && free < 6 };
        r.shots.push(s); r.ev('lancio', { x: s.x, z: s.z, fx: r2(m.x), fz: r2(m.z), s: r2(s.t), k: m.type });
      }
    }, run: (r, m, dt) => (m.t -= dt) <= 0,
  },
  carica: {
    wind: .95, aim: .35, go(r, m) { m.t = 1.5; m.hitp = []; r.ev('carica', { x: r2(m.x), z: r2(m.z) }); },
    run(r, m, dt) {
      const [fx, fz] = fwd(m.yaw), s = 10.5 * dt, ox = m.x, oz = m.z; moveCircle(m, fx * s, fz * s, R, r.cols); m.mv = 1;
      for (const p of foes(r)) if (!m.hitp.includes(p.id) && dist(p, m) < 1.5) { m.hitp.push(p.id); strike(r, m, p, 28, 12); }
      if ((m.x - ox) * fx + (m.z - oz) * fz < s * .45) { m.daze = 4; r.ev('schianto', { x: r2(m.x + fx * R), z: r2(m.z + fz * R) }); r.noise(m.x, m.z, 1); return true; }
      return (m.t -= dt) <= 0 || !inArena(r, m, -.4);
    },
  },
  idrante: { // getto di birra che ti insegue: ci si ripara dietro muri e pilastro
    wind: .8, go(r, m) { m.t = 2.4; m.n = 0; r.ev('getto', { x: r2(m.x), z: r2(m.z) }); },
    run(r, m, dt) {
      const t = near(r, m); if (t) m.yaw += Math.max(-.72 * dt, Math.min(.72 * dt, turn(m.yaw, yawTo(m, t))));
      for (const p of foes(r)) { const f = front(m, p); if (f.d < 10 && f.cos > 1 - .035 - .25 / (f.d + 1) ** 2 && !segBlocked(m.x, m.z, p.x, p.z, r.cols, 1.2)) { r.hurt(p, 10, m.type); r.shove(p, f.dx * 1.6, f.dz * 1.6); } }
      if ((m.n -= dt) <= 0) { m.n = .55; const [fx, fz] = fwd(m.yaw); let d = 9; while (d > 1.5 && segBlocked(m.x, m.z, m.x + fx * d, m.z + fz * d, r.cols, 1.2)) d -= .5; spill(r, m.x + fx * d, m.z + fz * d, .9, 14); }
      return (m.t -= dt) <= 0;
    },
  },
  ancora: { wind: 1.15, go(r, m) { r.ev('ancora', { x: r2(m.x), z: r2(m.z) }); for (const p of foes(r)) if (dist(p, m) < 5) strike(r, m, p, 30, 13); m.t = 1.2; }, run: (r, m, dt) => (m.t -= dt) <= 0 },
  onda: { // l'onda del DJ non tocca chi balla o chi sta al riparo
    wind: 1.7, go(r, m) { m.t = 1.5; m.rad = 0; m.hitp = []; r.ev('onda', { x: r2(m.x), z: r2(m.z) }); },
    run(r, m, dt) { m.rad += 9.5 * dt; for (const p of foes(r)) if (!m.hitp.includes(p.id) && dist(p, m) < m.rad) { m.hitp.push(p.id); if (p.dance > r.now || segBlocked(m.x, m.z, p.x, p.z, r.cols, 1.2)) r.ev('ritmo', { x: r2(p.x), z: r2(p.z), id: p.id }); else { strike(r, m, p, 22, 9); if (p.alive && p.down <= 0) r.fall(p, 1.2); } } return (m.t -= dt) <= 0; },
  },
};
const near = (r, m) => foes(r).sort((a, b) => dist(a, m) - dist(b, m))[0];

export function step(r, m, dt) {
  m.mv = 0; const a = r.level.arena;
  if (m.mode === 'dorme') { if (foes(r).some(p => inArena(r, p, -.6))) wake(r, m); return; }
  if (m.daze > 0) { m.daze -= dt; return; }
  const M = MOVES[m.act], t = near(r, m);
  if (m.wind > 0) { if (t && m.wind > (M.aim || .12)) m.yaw += turn(m.yaw, yawTo(m, t)) * Math.min(1, dt * 9); if ((m.wind -= dt) > 0) return; M.go(r, m); return; }
  if (M) { if (M.run(r, m, dt)) { m.last = m.act; m.act = ''; m.cd = m.hp < m.max / 2 ? 1.1 : 1.7; } return; }
  m.cd = Math.max(0, m.cd - dt); m.away = t ? 0 : m.away + dt;
  const go = t || (m.away > 3 && Math.hypot(a.cx + 2.4 - m.x, a.cz + 2.4 - m.z) > .5 ? { x: a.cx + 2.4, z: a.cz + 2.4 } : null); if (!go) return;
  const d = dist(go, m); m.yaw += turn(m.yaw, yawTo(m, go)) * Math.min(1, dt * 5);
  if (t && m.cd <= 0) {
    const l = BOSSES[m.type].moves.filter(k => k !== m.last), k = d < 2.6 && m.last !== 'pestone' ? 'pestone' : l[r.rnd() * l.length | 0];
    m.act = k; m.wind = MOVES[k].wind; r.ev('mossa', { x: r2(m.x), z: r2(m.z), k, w: m.type }); return;
  }
  if (!t || d > 2.2) { const s = (t ? 2.5 : 2) * dt; moveCircle(m, (go.x - m.x) / d * s, (go.z - m.z) / d * s, R, r.cols); m.mv = 1; }
}
/** Barili in volo: dove cadono c'è un cerchio rosso. L'ultimo spesso resta intero, da agitare e tirargli addosso. */
export function stepShots(r, dt) {
  for (const s of r.shots) {
    if ((s.t -= dt) > 0) continue; r.ev('schiocco', { x: s.x, z: s.z }); r.noise(s.x, s.z, .8);
    for (const p of r.players.values()) if (p.alive && dist(p, s) < 1.5 && r.hurt(p, 17, r.level.boss)) { const d = dist(p, s) || .01; r.shove(p, (p.x - s.x) / d * 6, (p.z - s.z) / d * 6); }
    if (s.whole) r.addItem('cassa', s.x, s.z, { soft: true }); else spill(r, s.x, s.z, .9, 14);
  }
  if (r.shots.length) r.shots = r.shots.filter(s => s.t > 0);
}
