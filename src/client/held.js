/** Visto da dentro: dove finisce la telecamera quando un mostro ti ha preso. */
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export class Held {
  constructor() { this.k = ''; this.t = 0; this.w = 0; this.roll = 0; this.dark = 0; this.eye = 0; this.back = 0; this.tug = 0; }
  /** Il giocatore segue la presa; torna vero se i comandi di movimento vanno ignorati. */
  move(me, p, dt) {
    const k = p.gr?.[0] || ''; if (k !== this.k) { this.k = k; this.t = 0; } this.t += dt; if (!k || k === 'faccia') return false;
    const q = 1 - Math.exp(-dt * 16); me.x += (p.x - me.x) * q; me.z += (p.z - me.z) * q; me.vx = me.vz = me.ix = me.iz = 0; me.speed = 0; return true;
  }
  /** Sposta la telecamera sopra a quella normale. at = posizione del mostro che tiene. */
  view(cam, me, p, at, dt, t, calm) {
    const k = p.gr?.[0] || '', on = !!k, h = p.gr?.[2] || 0, C = calm ? .25 : 1; this.w = damp(this.w, on ? 1 : 0, on ? 12 : 6, dt); this.tug = Math.max(0, this.tug - dt * 4);
    const sway = Math.sin(t * 11) * .05 * C, look = (y, s) => { if (!at) return; const yaw = Math.atan2(-(at.x - me.x), -(at.z - me.z)); me.yaw += turn(me.yaw, yaw) * Math.min(1, dt * s); me.pitch = damp(me.pitch, y, s, dt); };
    let roll = 0, eye = 1.5, dark = 0, jit = 0, back = 0;
    if (k === 'porta') { eye = .5 + Math.abs(Math.sin(t * 9)) * .07 * C; roll = .32 * C + sway; look(.62, 5); dark = .25; jit = .02; } // sei per terra e lo vedi di spalle, che tira
    else if (k === 'lancia') { eye = 2.25; roll = 1.1 * C; me.pitch = damp(me.pitch, -.35, 6, dt); dark = .2; jit = .025; }
    else if (k === 'volo') { eye = 1.15 + h; roll = Math.sin(Math.min(1, this.t / .9) * Math.PI * 2) * 1.5 * C; dark = .12; }
    else if (k === 'gola') { eye = 1.5 + h * Math.min(1, this.t * 4); roll = sway * 2; look(-.2, 9); back = .5; dark = .2 + this.t * .3; jit = .035; }
    else if (k === 'morso') { eye = .75; roll = Math.sin(t * 19) * .3 * C; me.pitch = damp(me.pitch, -1.1, 8, dt); dark = .93; jit = .07; }
    else if (k === 'faccia') { roll = Math.sin(t * 13) * .16 * C; me.pitch = damp(me.pitch, .05, 5, dt); dark = .4; jit = .045; }
    else if (k === 'urlo') { look(.1, 9); back = .55; dark = .2; jit = .06; }
    this.eye = on ? damp(this.eye || me.eye, eye, 13, dt) : damp(this.eye, me.eye, 9, dt); this.roll = damp(this.roll, roll, 12, dt); this.dark = damp(this.dark, dark, on ? 10 : 4, dt);
    this.back = damp(this.back, back, 12, dt); if (this.w > .01) { cam.position.x += Math.sin(me.yaw) * this.back; cam.position.z += Math.cos(me.yaw) * this.back; const j = (jit + this.tug * .06) * C, r = () => (Math.random() - .5) * 2 * j; cam.position.y += (this.eye - cam.position.y) * this.w + r(); cam.position.x += r(); cam.position.z += r(); cam.rotation.z += this.roll; if (k) { cam.rotation.x = me.pitch; cam.rotation.y = me.yaw; } }
    return this.dark;
  }
}
/** Che cosa scrivere mentre sei preso. */
export const HELP = { porta: 'Ti sta portando fuori', gola: 'Ti ha preso per il collo', morso: 'Sei nel barile', faccia: 'Lo Gnomo ti è saltato in faccia' };
