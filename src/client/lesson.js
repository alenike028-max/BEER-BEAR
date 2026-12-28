import { STEPS } from '../shared/guide.js';
import { D } from '../shared/constants.js';
import { Nav } from '../shared/nav.js';
import { segBlocked } from '../shared/physics.js';
const $ = (id) => document.getElementById(id);
/** Cartello della prima notte guidata e strada verso la prossima cosa da fare. */
export class Lesson {
  constructor(inp) { this.inp = inp; this.key = ''; }
  start(lv) { this.lv = lv; this.nav = new Nav(lv.colliders, { x: lv.doorX, z: D - 1 }); this.key = ''; this.i = -1; this.wait = 0; }
  /** Vero quando comincia un passo nuovo. */
  show(g) {
    const el = $('lesson'); el.hidden = !g; if (!g) { this.key = ''; return false; }
    const mode = this.inp.mode, key = g.i + mode; if (key === this.key) return false; const next = g.i !== this.i, first = this.i < 0; this.key = key; this.i = g.i;
    const { t, s } = STEPS[g.i], txt = (typeof s === 'string' ? s : s[mode]).replace(/\{([^}]+)\}/g, (_, k) => { const [a, b] = k.split('|'); return `<kbd>${b && mode === 'touch' ? b : this.inp.kbd(a)}</kbd>`; });
    el.innerHTML = `<h2>${t}</h2><p>${txt}</p><div class="pegs" role="img" aria-label="Passo ${g.i + 1} di ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i < g.i ? 'ok' : i === g.i ? 'now' : ''}"></i>`).join('')}</div>`;
    if (next) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); this.wait = .4; } return next && !first;
  }
  /** Punti della scia fino all'obiettivo, oppure niente se non è il momento. Tiene aggiornato anche `aim`, il cartello "Di qua". */
  lead(dt, me, g) {
    if (g?.x == null) { this.aim = null; return []; } this.look = (this.look || 0) - dt; this.wait -= dt; const go = this.wait <= 0; if (!go && this.look > 0 && this.aim) return [];
    const way = this.way(me, g), sees = (q) => !segBlocked(me.x, me.z, q.x, q.z, this.lv.colliders, 1.3), far = Math.hypot(g.x - me.x, g.z - me.z); this.look = .3;
    // se l'obiettivo è dietro un muro, il cartello sta sull'ultimo punto della strada che si vede
    let n = 0; while (n < way.length && sees(way[n])) n++; this.aim = sees(g) || !way.length ? { x: g.x, z: g.z, m: far } : { ...way[Math.max(0, n - 1)], m: way.length * .5 + 1 };
    if (!go) return []; this.wait = 2.6; return way.length < 3 ? [] : way.slice(0, 44);
  }
  /** La strada a piedi, un punto ogni mezzo metro. */
  way(me, g) {
    const out = (p) => p.z > D - .3, door = { x: this.lv.doorX, z: D - .8 }, yard = { x: door.x, z: D + 1.2 }, a = out(me), b = out(g), pts = [me];
    if (!a) pts.push(...(this.nav.path(me, b ? door : g) || [])); if (a !== b) pts.push(...(a ? [yard, door, ...(this.nav.path(door, g) || [])] : [yard])); pts.push(g);
    const res = []; let left = 1.1; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = Math.hypot(q.x - p.x, q.z - p.z); for (; left < l; left += .5) res.push({ x: p.x + (q.x - p.x) * left / l, z: p.z + (q.z - p.z) * left / l }); left -= l; }
    return res;
  }
}
