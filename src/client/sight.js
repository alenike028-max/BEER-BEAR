/** Quali stanze si vedono da un punto, guardando attraverso porte e arcate. Il resto non si disegna. */
import { S, COLS, ROWS, D, W, DOOR_W } from '../shared/constants.js';
const G = DOOR_W / 2 + .1, SIDE = { n: [0, -1, 's'], s: [0, 1, 'n'], w: [-1, 0, 'e'], e: [1, 0, 'w'] };
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
/** Estremi del varco sul lato `s` della stanza r, o null se c'è un muro. */
function gap(r, s, e, open) {
  if (e === 'wall' || !e || (e === 'secret' && !open)) return null; const h = s === 'n' || s === 's', m = (h ? r.cx : r.cz), w = e === 'open' ? S / 2 : G, l = (h ? r.cz : r.cx) + (s === 's' || s === 'e' ? S / 2 : -S / 2);
  return h ? [m - w, l, m + w, l] : [l, m - w, l, m + w];
}
/** Restringe lo spicchio [a, b] (null = giro completo) al varco g visto da x, z. Torna undefined se resta vuoto. */
function clip(w, g, x, z) {
  const qx = Math.max(g[0], Math.min(x, g[2])), qz = Math.max(g[1], Math.min(z, g[3])); if (Math.hypot(x - qx, z - qz) < .7) return w; // sulla soglia si vede tutto
  let a = [g[0] - x, g[1] - z], b = [g[2] - x, g[3] - z]; if (cross(a, b) < 0) [a, b] = [b, a]; if (!w) return [a, b];
  if (cross(w[0], a) < 0) a = w[0]; if (cross(b, w[1]) < 0) b = w[1]; return cross(a, b) > 0 && a[0] * b[0] + a[1] * b[1] > -1e9 && cross(w[0], b) > 0 && cross(a, w[1]) > 0 ? [a, b] : undefined;
}
/** Insieme delle stanze visibili da (x, z) entro `far` metri, o null se conviene disegnarle tutte. */
export function sight(lv, edge, x, z, far = 32) {
  const at = (c, r) => lv.rooms[r * COLS + c], out = new Set(), open = lv.secret?.open;
  const go = (r, w, n) => {
    out.add(r); if (n > 14) return;
    for (const s in SIDE) {
      const [dx, dz] = SIDE[s], c2 = r.c + dx, r2 = r.r + dz; if (c2 < 0 || r2 < 0 || c2 >= COLS || r2 >= ROWS) continue;
      const g = gap(r, s, edge(r, s), open); if (!g) continue;
      if (n && (dx ? (x - g[0]) * dx : (z - g[1]) * dz) > .7) continue; // da un punto si va solo allontanandosi
      if (Math.hypot(x - Math.max(g[0], Math.min(x, g[2])), z - Math.max(g[1], Math.min(z, g[3]))) > far) continue;
      const v = clip(w, g, x, z); if (v !== undefined) go(at(c2, r2), v, n + 1);
    }
  };
  if (x >= 0 && x < W && z >= 0 && z < D) { go(at(x / S | 0, z / S | 0), null, 0); return out; }
  if (z < D) return null; const f = lv.rooms.find(r => r.steps === 0), v = clip(null, gap(f, 's', 'door'), x, z); go(f, v, 1); return out;
}
/** Un punto, con un po' di margine, sta in una stanza visibile? Il cortile si vede solo se si vede l'ingresso. */
export function inSight(lv, set, x, z, pad = .8) {
  if (!set) return true; const yard = set.out ??= lv.rooms.some(r => r.steps === 0 && set.has(r)); for (const dx of [-pad, pad]) for (const dz of [-pad, pad]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= D ? yard : set.has(lv.rooms[(Z / S | 0) * COLS + (X / S | 0)])) return true; } return false;
}
