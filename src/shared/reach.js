import { ITEMS, fwd } from './constants.js';
import { segBlocked } from './physics.js';
/** L'oggetto che l'orso p raggiunge guardando avanti, o null. Con `team` si può prendere anche dal furgone avversario. Usata uguale da server e client. */
export function reach(p, items, cols, filter = () => true, team = -1) {
  const [fx, fz] = fwd(p.yaw); let best = null, bs = 1e9;
  for (const it of items) {
    if ((it.loaded && (team < 0 || it.tk === team)) || it.cart || !filter(it)) continue;
    const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz), r = ITEMS[it.kind].r;
    if (d > 2.1 + r) continue;
    const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1; if (dot < 0.45 && d > 0.7 + r) continue;
    if (segBlocked(p.x, p.z, it.x, it.z, cols, 0.7)) continue;
    const s = d * (1.6 - dot); if (s < bs) { bs = s; best = it; }
  }
  return best;
}
/** Il punto più vicino che p ha davanti, entro `range`: carrelli, barili mimo. */
export function facing(p, list, range, cols) {
  const [fx, fz] = fwd(p.yaw); let best = null, bd = range;
  for (const o of list) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d >= bd || d > .8 && (dx * fx + dz * fz) / d < .5 || segBlocked(p.x, p.z, o.x, o.z, cols, .7)) continue; bd = d; best = o; }
  return best;
}
/** Carrello con posto per l'oggetto `it` tenuto da p: massimo 4 pezzi e 7 di peso. */
export function nearCart(p, items, it, cols) {
  if (it.kind === 'carrello') return null; const w = (c) => c.cargo.reduce((a, i) => a + (ITEMS[items.get(i)?.kind]?.mass || 0), 0);
  return facing(p, [...items.values()].filter(c => c.kind === 'carrello' && c.cargo.length < 4 && w(c) + ITEMS[it.kind].mass <= 7), 2.4, cols);
}
