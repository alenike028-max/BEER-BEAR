import * as THREE from 'three';
import { Parts, MAT } from './parts.js';
import { groundShadow } from './fx.js';

const sh = { m: 'shiny' }, gl = { m: 'gloss' }, gw = { m: 'glow' }, HX = Math.PI / 2, HUES = ['#ff4fa3', '#38e0c8', '#ffb52e', '#8f7bff'];
const TUNE = [523, 0, 523, 587, 659, 0, 659, 587, 523, 587, 659, 523, 392, 0, 392, 0], BASS = [131, 98, 110, 87];

/** Palco del karaoke: cassa con schermo, microfono, sfera a specchi e luci che girano. */
function stage() {
  const root = new THREE.Group(), p = new Parts(); p.cyl(1.15, 1.2, .14, 0, .07, 0, '#3a1626', gl, 36); p.tor(1.17, .025, 0, .13, 0, '#ff4fa3', { ...gw, rx: HX });
  p.rbox(1, 1.15, .55, .06, 0, .72, .35, '#241433', gl); p.rbox(.84, .5, .03, .02, 0, 1, .06, '#38e0c8', gw); for (let i = 0; i < 3; i++) p.box([.6, .44, .52][i], .05, .02, 0, 1.12 - i * .12, .04, '#120a1c');
  for (const s of [-1, 1]) { p.cyl(.19, .19, .03, s * .24, .5, .07, '#0d0a12', { rx: HX }); p.cyl(.08, .08, .035, s * .24, .5, .065, '#8a8494', { ...sh, rx: HX }); p.cap(.018, .9, s * .47, .75, .07, '#ff4fa3', gw); }
  p.cyl(.16, .18, .03, .55, .15, -.45, '#1a1a20', sh); p.cyl(.014, .014, 1.1, .55, .7, -.45, '#cfd6dc', sh, 10); p.sph(.055, .55, 1.29, -.45, '#9aa2aa', sh, 16); root.add(p.group());
  const b = new Parts(); b.sph(.26, 0, 0, 0, '#e8eef5', sh, 14); const ball = b.group(); ball.position.y = 2.75; root.add(ball); const w = new Parts(); w.cyl(.01, .01, .6, 0, 3.25, 0, '#111'); root.add(w.group());
  const dots = new THREE.Group(), dg = new THREE.CircleGeometry(.16, 14).rotateX(-HX); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ color: HUES[i % 4], transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })), a = i * 2.4, r = .9 + (i % 7) * .5; m.position.set(Math.cos(a) * r, .035, Math.sin(a) * r); dots.add(m); } root.add(dots, groundShadow(3)); let beat = 0, n = 0;
  return { root, update(dt, t, snd, fx, at, l) {
    ball.rotation.y = t * .9; dots.rotation.y = t * .55; if (l) { l.position.set(at.x, 2.3, at.z); l.color.set(HUES[(t * 2 | 0) % 4]); l.intensity = 20 + Math.sin(t * 12) * 9; } // una luce già accesa in scena: aggiungerne una nuova farebbe scattare il gioco
    if ((beat -= dt) <= 0) { beat = .24; const f = TUNE[n % 16]; if (f) snd.play('nota', at, { vol: .55, range: 30, f }); if (n % 2 === 0) snd.play('basso', at, { vol: .6, range: 30, f: BASS[(n >> 2) & 3] }); if (n++ % 3 === 0) fx.puff(at.x, 1.7, at.z, 1, HUES[n % 4], { size: .22, alpha: .9, up: 1.1, spread: .7, life: 1.3 }); }
  } };
}
/** Tubo della birra che scende dal soffitto e spruzza. */
function pipe() {
  const root = new THREE.Group(), p = new Parts(); p.cyl(.1, .1, 1.1, 0, 3.05, 0, '#d8a03a', sh, 18); p.cyl(.15, .15, .09, 0, 2.72, 0, '#8a939a', sh, 18); p.lat([[.1, 0], [.16, -.1], [.12, -.16]], 0, 2.55, 0, '#d8a03a', sh, 9); p.tor(.2, .028, .24, 2.95, 0, '#e2482d', { ...gl, ry: HX }); p.cyl(.02, .02, .2, .14, 2.95, 0, '#8a939a', { ...sh, rz: HX }); root.add(p.group());
  const j = new THREE.Mesh(new THREE.CylinderGeometry(.09, .24, 2.45, 16, 1, true).translate(0, 1.22, 0), MAT.liquid.clone()); j.material.vertexColors = false; j.material.color.set('#f4a21a'); j.material.transparent = true; j.material.opacity = .82; root.add(j); let k = 0;
  return { root, update(dt, t, snd, fx, at) { j.scale.set(1 + Math.sin(t * 21) * .12, 1, 1 + Math.cos(t * 17) * .12); if ((k -= dt) <= 0) { k = .1; fx.burst(at.x, .15, at.z, 5, ['#f4a21a', '#ffc24d', '#fff4da'], 3.4, .05); fx.puff(at.x, .2, at.z, 1, '#fff1d0', { size: .6, alpha: .45, up: .5, spread: .8 }); snd.play('scroscio', at, { vol: .5, range: 18 }); } } };
}
/** Mostra l'evento in corso e abbassa la corrente durante il blackout. */
export class Surprise {
  constructor(scene) { this.scene = scene; this.k = ''; this.power = 1; }
  update(dt, t, e, snd, fx, light) {
    const k = e ? e.k + e.x + e.z : ''; if (k !== this.k) { this.k = k; this.o?.root.removeFromParent(); this.o = e?.k === 'karaoke' ? stage() : e?.k === 'tubo' ? pipe() : null; if (this.o) { this.o.root.position.set(e.x, 0, e.z); this.scene.add(this.o.root); } }
    if (e) this.o?.update(dt, t, snd, fx, e, light);
    const off = e?.k === 'blackout', want = off ? (e.t > 21 ? +(Math.sin(t * 40) > 0) : 0) : 1; this.power += (want - this.power) * Math.min(1, dt * (off ? 14 : 5)); // un attimo di sfarfallio, poi buio
    MAT.lamp.color.setScalar(.05 + .95 * this.power); MAT.glow.color.setScalar(.75 + 1.35 * this.power);
  }
}
