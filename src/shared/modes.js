/** Le modalità di squadra: orso traditore, due furgoni, rissa da bar. `r` è sempre la Room. La notte normale non passa da qui. */
import * as Grip from './grip.js';
import * as K from './constants.js';
import { segBlocked } from './physics.js';
import * as Chaos from './chaos.js';
import { KINDS, is } from './brews.js';

const { ITEMS, D } = K, r2 = (v) => Math.round(v * 100) / 100, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const VOTE = 25, VOTES = [310, 150], SABO = 35, THEFT = 60, BACK = 8, RING = { from: 12.5, to: 2.8, wait: 15, shrink: 105, burn: 9 };
export const points = (t) => Math.round(t.m) + Math.round(t.l) * 10;
const list = (r) => [...r.players.values()];

/** Mette ogni orso nella squadra più piccola. */
export function join(r, p) { const n = [0, 1].map(t => list(r).filter(o => o !== p && o.team === t).length); p.team = n[1] < n[0] ? 1 : 0; p.wins ||= 0; }
export const canStart = (r) => r.players.size >= K.MODES[r.mode].min && (r.mode !== 'duello' || [0, 1].every(t => list(r).some(p => p.team === t)));

export function setup(r) {
  r.teams = [{ m: 0, l: 0 }, { m: 0, l: 0 }]; r.vote = null; r.votes = [...VOTES]; r.traitor = null; r.sabo = 20; r.end = 0; r.ring = 0; r.rain = 8;
  for (const p of r.players.values()) { p.out = false; p.back = 0; }
  if (r.mode === 'rissa') { r.monsters = []; r.evt = null; r.evtCd = 1e9; r.ring = RING.from; const A = r.level.arena; for (const s of [-1, 1]) r.addItem('estintore', A.cx + s * 2.4, A.cz, { ch: 4 }); }
  else Chaos.setup(r);
  if (r.mode === 'duello') r.addItem('carrello', r.level.trucks[1].x + 3, D + 3.4, { yaw: 0, cargo: [] });
}
/** Al via: si sceglie il traditore, e lo sa solo lui. */
export function begin(r) {
  if (r.mode !== 'traditore') return; const l = list(r); r.traitor = l[r.rnd() * l.length | 0].id;
  for (const p of l) r.send(p.id, { t: 'ruolo', r: p.id === r.traitor ? 'traditore' : 'onesto' });
}
export function spot(r, p, i) {
  const L = r.level; if (r.mode === 'rissa') { const A = L.arena, a = Math.PI / 4 + i * Math.PI / 2, x = A.cx + Math.sin(a) * 6.4, z = A.cz + Math.cos(a) * 6.4, q = r.nav.pos(r.nav.cell({ x, z })); return { ...q, yaw: Math.atan2(-(A.cx - q.x), -(A.cz - q.z)) }; }
  if (r.mode === 'duello') return { x: L.trucks[p.team || 0].x + (i % 2 ? .8 : -.8), z: D + 2.6, yaw: 0 };
  return null;
}

// ------------------------------------------------------------------- colpi tra orsi
export function hit(r, p, o, how) {
  if (r.mode === 'duello') { if (o.team !== p.team && o.held) { const it = r.drop(o); if (it) { it.soft = true; it.vy = 2; } } return; }
  if (r.mode === 'rissa' && how) knock(r, o, how === 'panciata' ? (10 + p.drunk * .08) * (is(p, 'gigante') ? 1.6 : 1) : 6, p, how);
}
export function knock(r, o, dmg, p, how) {
  if (!o.alive || o.hurtCd > 0) return; o.hurtCd = .45; if (is(o, 'gigante')) dmg /= 2; o.hp -= dmg; o.st.botte++; r.drop(o); r.ev('hurt', { x: o.x, z: o.z, id: o.id, k: 'orso', by: p?.id, how, v: Math.round(dmg) });
  if (o.hp <= 0) { if (p && p !== o) p.st.ko++; r.kill(o); }
}
export function kill(r, p) { p.alive = false; if (r.mode === 'duello') p.back = BACK; }

// ------------------------------------------------------------------- furgoni
export function load(r, it, lt) { const t = r.teams[it.tk]; it.lt = lt; t.m += it.value; t.l += lt; }
export function steal(r, it, p) { const t = r.teams[it.tk]; t.m = Math.max(0, t.m - it.value); t.l = Math.max(0, t.l - (it.lt || 0)); it.loaded = false; p.st.furti++; r.ev('furto', { x: r2(it.x), z: r2(it.z), id: p.id, k: it.kind, tk: it.tk }); }

// ------------------------------------------------------------------- traditore
/** Tasto G: vicino al furgone fa sparire un pezzo caricato, altrove provoca un guaio che sembra un imprevisto. */
export function sabotage(r, p) {
  if (r.mode !== 'traditore' || p.id !== r.traitor || p.out || r.vote || r.sabo > 0) return;
  const T = r.level.truck, full = p.alive && Math.hypot(p.x - T.x, p.z - T.z) < 6 ? [...r.items.values()].filter(i => i.loaded) : [], best = full[r.rnd() * full.length | 0];
  if (best) { r.money = Math.max(0, r.money - best.value); r.litres = Math.max(0, r.litres - (best.lt || 0)); r.remove(best); }
  else { if (r.evt) return; const k = ['blackout', 'tubo', 'karaoke'].filter(e => e !== r.lastEvt); Chaos.start(r, k[r.rnd() * k.length | 0]); }
  r.sabo = best ? THEFT : SABO; p.st.sabotaggi++; r.send(p.id, { t: 'sabo', k: best ? best.kind : 'evt', cd: r.sabo });
}
const voters = (r) => list(r).filter(p => !p.out);
export function callVote(r) {
  r.vote = { t: VOTE, by: {} }; let i = 0;
  for (const p of voters(r)) { Grip.free(r, p); const it = r.drop(p); if (it) it.soft = true; p.ride = 0; p.down = 0; p.dance = 0; const s = r.level.spawn[i++]; p.x = s.x; p.z = s.z; r.send(p.id, { t: 'tp', x: s.x, z: s.z, yaw: 0 }); }
  for (const m of r.monsters) { if (m.mode === 'hunt') { m.mode = 'wander'; m.goal = null; } m.wind = 0; } r.ev('riunione');
}
export function ballot(r, p, id) { if (!r.vote || p.out || p.id in r.vote.by || !(id === null || r.players.has(id) && !r.players.get(id).out && id !== p.id)) return; r.vote.by[p.id] = id; }
function closeVote(r) {
  const n = new Map(); for (const [who, id] of Object.entries(r.vote.by)) if (r.players.has(who)) n.set(id, (n.get(id) || 0) + 1); r.vote = null;
  const top = [...n].sort((a, b) => b[1] - a[1]), out = top.length && top[0][0] !== null && top[0][1] > (top[1]?.[1] || 0) ? r.players.get(top[0][0]) : null;
  if (!out) return r.ev('voto', { id: null }); r.ev('voto', { id: out.id, bad: out.id === r.traitor });
  if (out.id === r.traitor) return finish(r, voters(r).filter(p => p !== out), 'scoperto');
  for (const it of [...r.items.values()]) if (it.owner === out.id) r.remove(it); out.out = true; out.alive = false;
}

// ------------------------------------------------------------------- ogni passo
/** Ritorna true se il tempo è fermo (votazione in corso). */
export function frozen(r, dt) {
  if (!r.vote) return false; r.vote.t -= dt; for (const p of r.players.values()) p.moved = 0;
  if (r.vote.t <= 0 || voters(r).every(p => p.id in r.vote.by)) closeVote(r); return true;
}
export function step(r, dt) {
  const l = list(r);
  if (r.mode === 'traditore') {
    r.sabo = Math.max(0, r.sabo - dt); const good = l.filter(p => p.id !== r.traitor), bad = l.filter(p => p.id === r.traitor);
    if (!bad.length) return finish(r, good, 'fuga'); if (good.every(p => !p.alive)) return finish(r, bad, 'morti');
    if (r.time <= 0) return r.quotaMet() ? finish(r, good, 'quota') : finish(r, bad, 'tempo');
    if (r.votes.length && r.time <= r.votes[0]) { r.votes.shift(); if (voters(r).length >= 3) callVote(r); } return;
  }
  if (r.mode === 'duello') {
    for (const p of l) if (!p.alive && (p.back -= dt) <= 0) { r.spawn(p, l.indexOf(p)); r.ev('revive', { x: p.x, z: p.z, id: p.id }); }
    const [a, b] = r.teams.map(points), side = [0, 1].map(t => l.filter(p => p.team === t)); if (!side[0].length || !side[1].length) return finish(r, l, 'fuga');
    if (r.time <= 0) finish(r, a === b ? [] : side[a > b ? 0 : 1], a === b ? 'pari' : 'punti'); return;
  }
  const A = r.level.arena, el = K.MODES.rissa.time - r.time; r.ring = RING.from - (RING.from - RING.to) * Math.max(0, Math.min(1, (el - RING.wait) / RING.shrink));
  for (const p of l) if (p.alive && Math.hypot(p.x - A.cx, p.z - A.cz) > r.ring) { p.burn = (p.burn || 0) + dt; if (p.burn > .5) { p.burn = 0; p.hp -= RING.burn / 2; r.ev('scotta', { x: r2(p.x), z: r2(p.z), id: p.id }); if (p.hp <= 0) r.kill(p); } } else p.burn = 0;
  for (const it of r.items.values()) { // la roba tirata fa male
    const v = Math.hypot(it.vx, it.vz); if (it.by.length || v < 3.4 || it.y > 2) continue;
    for (const o of l) if (o.alive && o.id !== it.last && o.hurtCd <= 0 && dist(o, it) < .55 + ITEMS[it.kind].r) { knock(r, o, 5 + ITEMS[it.kind].mass * 6, r.players.get(it.last), 'lancio'); r.shove(o, it.vx * .6, it.vz * .6); it.vx *= -.25; it.vz *= -.25; it.dirty = true; r.damage(it, v); break; }
  }
  if ((r.rain -= dt) <= 0 && [...r.items.values()].length < 26) { // piove birra
    r.rain = 7; const a = r.rnd() * 6.28, d = 1 + r.rnd() * Math.max(1.5, r.ring - 2), q = r.nav.pos(r.nav.cell({ x: A.cx + Math.sin(a) * d, z: A.cz + Math.cos(a) * d })), k = ['bottiglia', 'bottiglia', 'cassa', 'cassa', 'liquore', 'trofeo', 'estintore', KINDS[r.rnd() * 3 | 0], KINDS[r.rnd() * 3 | 0]][r.rnd() * 9 | 0];
    r.addItem(k, q.x, q.z, { y: 3, soft: true, ...(k === 'estintore' ? { ch: 3 } : {}) }); r.ev('pioggia', { x: r2(q.x), z: r2(q.z), k });
  }
  const up = l.filter(p => p.alive); if (up.length > 1 && r.time > 0) return; if ((r.end += dt) < 1.6 && r.time > 0) return;
  up.sort((a, b) => b.hp - a.hp); finish(r, up.length > 1 && Math.round(up[0].hp) === Math.round(up[1].hp) ? [] : up.slice(0, 1), up.length > 1 ? 'tempo' : up.length ? 'ultimo' : 'pari');
}
export function finish(r, win, why) {
  for (const p of win) p.wins++; const T = r.players.get(r.traitor);
  r.result = { mode: r.mode, why, winners: win.map(p => p.id), win: false, prova: true, night: 1, venue: r.level.name, quota: r.level.quota, money: Math.round(r.money), litres: Math.round(r.litres), awards: r.awards(), stats: r.tally(), gain: 0,
    traitor: r.mode === 'traditore' ? { id: r.traitor, name: T?.name || 'Chi è uscito', n: T?.st.sabotaggi || 0 } : undefined, teams: r.mode === 'duello' ? r.teams.map(t => ({ m: Math.round(t.m), l: Math.round(t.l), s: points(t) })) : undefined };
  r.phase = 'over'; r.meta();
}
/** Pezzo di stato per i client. Il traditore non compare mai qui. */
export function pack(r) { return { te: r.mode === 'duello' ? r.teams.map(points) : undefined, ri: r.mode === 'rissa' ? r2(r.ring) : undefined, ou: r.mode === 'traditore' ? list(r).filter(p => p.out).map(p => p.id) : undefined, vo: r.vote ? { t: Math.ceil(r.vote.t), d: Object.keys(r.vote.by) } : undefined }; }
