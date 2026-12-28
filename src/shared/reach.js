import { ITEMS, fwd } from './constants.js';
import { segBlocked } from './physics.js';
/** L'oggetto che l'orso p raggiunge guardando avanti, o null. Usata uguale da server e client. */
export function reach(p, items, cols, filter = () => true) {
  const [fx, fz] = fwd(p.yaw); let best = null, bs = 1e9;
  for (const it of items) {
    if (it.loaded || !filter(it)) continue;
    const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz), r = ITEMS[it.kind].r;
    if (d > 2.1 + r) continue;
    const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1; if (dot < 0.45 && d > 0.7 + r) continue;
    if (segBlocked(p.x, p.z, it.x, it.z, cols, 0.7)) continue;
    const s = d * (1.6 - dot); if (s < bs) { bs = s; best = it; }
  }
  return best;
}
