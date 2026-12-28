/** Birre speciali: un sorso solo, un effetto alla volta. Se la bottiglia si rompe, l'effetto prende chi è vicino. `r` è sempre la Room. */
import { ITEMS } from './constants.js';
import { segBlocked } from './physics.js';
export const BREWS = {
  gigante: { short: 'Gigante', secs: 20, color: '#ff8a2a', desc: 'Diventi enorme: porti da solo i pezzi pesanti, incassi metà dei danni e le tue panciate stendono. Ma ogni passo rimbomba.' },
  raggi:   { short: 'Raggi X', secs: 25, color: '#35e0ff', desc: 'Vedi mostri, amici e bottino attraverso i muri. Anche i barili che fanno finta.' },
  storta:  { short: 'Storta', secs: 15, color: '#c66bff', desc: 'Cammini al contrario, ma i mostri ti scambiano per uno di loro. I boss no.' },
};
export const KINDS = Object.keys(BREWS), SPLASH = 2.4;
export const is = (p, k) => p.brew === k && p.brewT > 0;
export function apply(r, p, k) { p.brew = k; p.brewT = BREWS[k].secs; r.ev('brew', { x: p.x, z: p.z, id: p.id, k }); }
/** Bottiglia rotta: ne assaggia chi è vicino, anche chi l'ha tirata. */
export function burst(r, it) { for (const p of r.players.values()) if (p.alive && Math.hypot(p.x - it.x, p.z - it.z) < SPLASH && !segBlocked(p.x, p.z, it.x, it.z, r.cols)) apply(r, p, it.kind); }
export function step(r, dt) {
  for (const p of r.players.values()) if (p.brewT > 0 && (p.brewT -= dt) <= 0) { p.brew = ''; p.brewT = 0; r.ev('brewend', { x: p.x, z: p.z, id: p.id }); }
  for (const it of [...r.items.values()]) { // tirata addosso a qualcuno, si rompe
    if (!BREWS[it.kind] || it.loaded || it.cart || it.by.length || Math.hypot(it.vx, it.vz) < 4) continue;
    for (const p of r.players.values()) if (p.alive && p.id !== it.last && Math.hypot(p.x - it.x, p.z - it.z) < .6 + ITEMS[it.kind].r) { it.hitCd = 0; r.damage(it, 9); break; }
  }
}
