import * as THREE from 'three';
import { itemModel } from './props.js';
import { MAT } from './parts.js';
import { fwd } from '../shared/constants.js';
import { segBlocked } from '../shared/physics.js';

const BRASS = '#d8a03a', FOAM = '#fff4da', gl = { m: 'gloss' }, sh = { m: 'shiny' }, gw = { m: 'glow' }, HX = Math.PI / 2;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Corpi dei boss. `joint` arriva da characters.js: gruppo con forme dipinte e pelo. */
const BODY = {
  re: { // una botte incoronata col mantello, la barba di schiuma e un braccio che finisce in un rubinetto
    skin: '#e2a07c', cloth: '#a3202e',
    torso: p => {
      p.lat([[0, 0], [.52, 0], [.62, .14], [.72, .52], [.68, .9], [.5, 1.14], [0, 1.16]], 0, 0, 0, '#8a4d24', { paint: (x, y, z) => Math.sin(Math.atan2(z, x) * 10) > .9 ? '#3a1d0e' : '#8a4d24' }, 50); for (const [y, r] of [[.12, .615], [.36, .69], [.74, .715], [1, .625]]) p.cyl(r + .012, r + .012, .075, 0, y, 0, BRASS, sh, 36);
      p.lat([[.56, 1.12], [.78, .92], [.84, .5], [.9, -.42], [.86, -.42], [.8, .5], [.74, .9]], 0, 0, 0, '#a3202e', {}, 26, -1.55, 3.1); p.lat([[.9, -.5], [.95, -.44], [.92, -.36]], 0, 0, 0, FOAM, {}, 26, -1.55, 3.1); p.tor(.52, .12, 0, 1.12, 0, FOAM, { rx: HX }); for (let i = 0; i < 12; i++) p.sph(.028, Math.sin(i * .52) * .62, 1.14, Math.cos(i * .52) * .62, '#17120f', {}, 8);
      p.cyl(.2, .2, .05, 0, .55, -.71, BRASS, { ...sh, rx: HX }, 28); p.cyl(.15, .15, .06, 0, .55, -.72, '#ffb52e', { ...gw, rx: HX }, 24); },
    head: p => { p.sph(.3, 0, .1, 0, '#e2a07c', gl, 30); p.sph(.085, 0, .08, -.31, '#d8644a', gl, 16); for (const s of [-1, 1]) { p.sph(.062, s * .12, .18, -.245, '#fff', gl, 14); p.sph(.03, s * .115, .175, -.3, '#17120f', gl, 10); p.cap(.032, .12, s * .13, .275, -.25, FOAM, { rz: HX + s * .5 }); p.sph(.07, s * .3, .1, 0, '#e2a07c', gl, 14); }
      for (let i = 0; i < 26; i++) { const a = -1.35 + (i % 9) * .337, y = -.02 - (i / 9 | 0) * .13; p.sph(.105 - (i / 9 | 0) * .012, Math.sin(a) * (.27 - (i / 9 | 0) * .06), y, -.05 - Math.cos(a) * (.27 - (i / 9 | 0) * .03), FOAM, {}, 12); } for (const s of [-1, 1]) p.cap(.055, .15, s * .12, .0, -.34, FOAM, { rz: s * 1.15 });
      p.lat([[.27, .3], [.3, .3], [.33, .46], [.3, .46]], 0, 0, .02, '#f0b32e', sh, 30); for (let i = 0; i < 7; i++) { const a = i * .897; p.cap(.032, .13, Math.sin(a) * .315, .55, .02 + Math.cos(a) * .315, ['#c8372a', '#1f7a4d', '#f0dfb4'][i % 3], gl); p.cyl(.02, .02, .06, Math.sin(a) * .315, .46, .02 + Math.cos(a) * .315, BRASS, sh, 10); } },
    left: p => { p.cyl(.15, .12, .1, 0, -.42, 0, BRASS, sh); p.cyl(.09, .12, .42, 0, -.62, 0, BRASS, sh); p.cyl(.14, .1, .1, 0, -.86, 0, BRASS, sh); p.cap(.045, .2, 0, -.55, .16, '#c8372a', { ...gl, rx: HX }); },
    right: p => { p.sph(.15, 0, -.46, 0, '#e2a07c', gl); p.cap(.045, 1.05, 0, -.47, -.28, BRASS, { ...sh, rx: HX }); p.lat([[0, 0], [.2, 0], [.24, .1], [.2, .34], [0, .34]], 0, -.47, -.82, '#eaf0ee', { ...sh, rx: -HX }, 26); p.sph(.17, 0, -.47, -1.18, FOAM, {}, 14); },
  },
  capitano: { // un tricheco in divisa, con l'ancora alla catena
    skin: '#8b6a58', cloth: '#1c2c52',
    torso: p => { p.lat([[0, 0], [.5, 0], [.7, .2], [.78, .5], [.68, .85], [.48, 1.1], [0, 1.16]], 0, 0, 0, '#1c2c52', gl, 44); p.lat([[.71, .16], [.795, .5], [.69, .86], [.5, 1.1]], 0, 0, 0, '#c9c0ae', {}, 12, Math.PI - .34, .68); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p.sph(.036, s * .3, .32 + i * .19, -.7 + Math.abs(i - 1) * .035, BRASS, sh, 12); p.rbox(.36, .07, .3, .03, s * .56, 1.02, 0, BRASS, { ...sh, rz: s * -.35 }); for (let i = -2; i <= 2; i++) p.cap(.018, .09, s * .72, .92, i * .06, '#f0c14a', gl); }
      p.lat([[.63, .1], [.72, .18], [.74, .26]], 0, 0, 0, '#17120f', gl, 40); p.rbox(.2, .17, .05, .02, 0, .19, -.72, BRASS, sh); p.sph(.07, .4, .72, -.55, '#c8372a', gl, 12); },
    head: p => { p.sph(.33, 0, .06, 0, '#8b6a58', gl, 32); p.sph(.17, -.1, -.06, -.27, '#a58370', gl, 20); p.sph(.17, .1, -.06, -.27, '#a58370', gl, 20); p.sph(.075, 0, .05, -.38, '#3a2a24', gl, 14); for (const s of [-1, 1]) { p.sph(.05, s * .17, .17, -.255, '#17120f', gl, 12); p.sph(.015, s * .155, .19, -.3, '#fff', gw, 8); p.lat([[.055, 0], [.048, .2], [.004, .46]], s * .11, -.12, -.33, '#fbf3dc', { ...gl, rx: Math.PI - .12, rz: s * .1 }, 14); for (let i = 0; i < 9; i++) p.cap(.011, .2, s * (.14 + (i % 3) * .05), -.1 - (i / 3 | 0) * .035, -.4, '#f1dfb0', { rz: s * (1.1 + (i % 3) * .2), rx: .3 }); }
      p.lat([[.3, .24], [.34, .27], [.34, .34], [.44, .42], [.42, .5], [0, .53]], 0, 0, .02, '#f7f3ea', {}, 34); p.lat([[.345, .26], [.352, .3], [.345, .35]], 0, 0, .02, '#17213c', gl, 34); p.sph(.27, 0, .27, -.25, '#10131f', { ...gl, sy: .14 }); p.tor(.05, .014, 0, .42, -.4, BRASS, sh); p.cap(.014, .12, 0, .38, -.4, BRASS, sh); },
    left: p => { p.cyl(.135, .135, .07, 0, -.36, 0, BRASS, sh); p.sph(.17, 0, -.5, 0, '#8b6a58', gl); mugAt(p); },
    right: p => { p.cyl(.135, .135, .07, 0, -.36, 0, BRASS, sh); p.sph(.17, 0, -.5, 0, '#8b6a58', gl); for (let i = 0; i < 4; i++) p.tor(.055, .02, 0, -.5, -.18 - i * .09, '#8a939a', { ...sh, ry: i % 2 ? HX : 0, rx: i % 2 ? 0 : HX }); p.cap(.05, .62, 0, -.5, -.86, '#4a5059', { ...sh, rx: HX }); p.cap(.04, .34, 0, -.5, -.62, '#4a5059', { ...sh, rz: HX }); p.tor(.34, .055, 0, -.5, -.9, '#4a5059', { ...sh, rx: -HX }, Math.PI); for (const s of [-1, 1]) p.cyl(0.001, .11, .2, s * .34, -.5, -.86, '#4a5059', { ...sh, rx: HX }, 8); },
  },
  dj: { // un cervo con le corna al neon e due casse sul petto
    skin: '#7a4a2c', cloth: '#5a2bb0',
    torso: p => { p.lat([[0, 0], ...Array.from({ length: 23 }, (_, i) => { const y = i / 22; return [.42 + Math.sin(Math.min(1, y * 1.15) * 2.3) * .2, y * 1.08]; }), [0, 1.12]], 0, 0, 0, '#5a2bb0', { ...sh, paint: (x, y, z) => { const a = Math.round(Math.atan2(x, z) * 8.276 + 26), b = Math.round(y * 20.4); return (a + b) % 4 === 0 ? '#ffcf5a' : (a + b) % 2 ? '#5a2bb0' : '#8d4bff'; } }, 52); for (const s of [-1, 1]) { p.cyl(.23, .23, .1, s * .25, .68, -.53, '#111118', { ...gl, rx: HX }, 28); p.tor(.215, .02, s * .25, .68, -.585, s < 0 ? '#ff4fa3' : '#38e0ff', { m: 'lamp' }); p.cyl(.09, .12, .05, s * .25, .68, -.6, '#5a5a68', { ...sh, rx: HX }, 20); } for (let i = 0; i < 7; i++) p.box(.055, .06 + (i * 5 % 4) * .05, .03, -.21 + i * .07, .3, -.6, ['#38e0ff', '#7dffb0', '#ffe14d', '#ff4fa3'][i % 4], { m: 'lamp' }); p.tor(.4, .035, 0, 1.06, -.05, '#f0c14a', { ...sh, rx: HX + .35 }); },
    head: p => { p.sph(.25, 0, .1, .02, '#7a4a2c', {}, 28); p.cap(.14, .2, 0, .0, -.24, '#8f5c38', { rx: HX }); p.sph(.075, 0, .05, -.45, '#17120f', gl, 14); p.rbox(.52, .14, .07, .04, 0, .18, -.235, '#0b0b14', gl); p.box(.46, .025, .02, 0, .18, -.275, '#ff4fa3', gw); for (const s of [-1, 1]) { p.sph(.1, s * .3, .2, .06, '#7a4a2c', { sx: 1.5, sy: .5, rz: s * .4 }, 14); p.cyl(.13, .13, .1, s * .27, .1, .02, '#17171f', { ...gl, rz: HX }, 24); p.tor(.1, .016, s * .325, .1, .02, '#38e0ff', { ...gw, ry: HX });
        for (const [x, y, l, a] of [[.16, .42, .24, -.35], [.32, .62, .26, -.75], [.27, .7, .2, .1], [.46, .73, .16, -.1], [.2, .56, .14, .5]]) p.cap(.022, l, s * x, y, .04, s < 0 ? '#ff4fa3' : '#38e0ff', { ...gw, rz: s * a }); } p.tor(.29, .03, 0, .12, .02, '#17171f', gl, Math.PI); },
    left: p => { p.sph(.13, 0, -.46, 0, '#3a2115', gl); p.cap(.06, .1, 0, -.58, 0, '#1c0f0a', gl); }, right: p => { p.sph(.13, 0, -.46, 0, '#3a2115', gl); p.cyl(.27, .27, .025, 0, -.62, 0, '#101016', { ...gl, rx: HX }, 36); p.cyl(.09, .09, .03, 0, -.62, 0, '#ffb52e', { ...gl, rx: HX }, 24); },
  },
};
function mugAt(p) { p.cyl(.11, .1, .24, 0, -.56, -.16, '#f4a21a', gl); p.sph(.12, 0, -.43, -.16, FOAM, { sy: .5 }); p.tor(.07, .02, 0, -.56, -.02, '#eaf6f2', { ...gl, ry: HX }); }

export function bossBody(kind, body, joint) {
  const B = BODY[kind], torso = joint(body, 0, .78, 0, { solid: B.torso }), head = joint(torso, 0, 1.28, -.14, { solid: B.head });
  const arm = (s, ex) => { const a = joint(torso, s * .66, .92, 0, { solid: p => p.cap(.155, .34, 0, -.22, 0, B.cloth, gl) }), f = joint(a, 0, -.48, 0, { solid: p => { p.cap(.13, .26, 0, -.14, 0, B.cloth, gl); ex(p); } }); return [a, f]; };
  const [aL, fL] = arm(-1, B.left), [aR, fR] = arm(1, B.right), leg = (s) => joint(body, s * .27, .84, 0, { solid: p => { p.cap(.17, .36, 0, -.32, 0, kind === 're' ? '#f1ede2' : '#17171f', gl); if (kind === 'capitano' && s < 0) p.cyl(.07, .05, .36, 0, -.66, 0, '#8a5529'); else p.rbox(.3, .2, .48, .08, 0, -.74, -.07, '#17100d', gl); } }), lL = leg(-1), lR = leg(1);
  let ph = 0, slam = 0; const k = { z: 1, w: 0, ch: 0, up: 0, jet: 0, sp: 0, wave: 0, st: 0 }; body.scale.setScalar(1.14);
  return { slam() { slam = .55; }, update(dt, s, t) {
    const a = s.b?.a || '', on = (q) => a === q, d = (n, v, r = 9) => { k[n] = damp(k[n], v ? 1 : 0, r, dt); }; slam = Math.max(0, slam - dt);
    d('z', s.b?.z, 4); d('st', s.st, 8); d('w', on('pestone') && s.w, 12); d('ch', on('carica'), 9); d('up', on('lancio'), 10); d('jet', on('idrante'), 9); d('sp', on('ancora'), 9); d('wave', on('onda'), 7);
    if (s.mv || k.ch > .5) ph += dt * (on('carica') ? 16 : 6.4); const mv = s.mv || on('carica') ? 1 : 0, q = Math.sin(ph) * mv, br = Math.sin(t * (k.z > .5 ? 1.4 : 2.6));
    lL.rotation.x = q * (.5 + k.ch * .4); lR.rotation.x = -q * (.5 + k.ch * .4); body.position.y = Math.abs(Math.cos(ph)) * .07 * mv + k.wave * Math.abs(Math.sin(t * 9)) * .12; body.rotation.y = on('ancora') && !s.w ? body.rotation.y + dt * 15 : damp(body.rotation.y % 6.2832, 0, 8, dt);
    torso.scale.set(1 + br * .012, 1 + br * .015, 1 + br * .012); torso.rotation.set(k.ch * -.42 + k.w * .35 - (slam > .2 ? .7 : slam * 1.8) + k.up * .18 + k.z * -.16, q * .13 + k.jet * -.35, q * .07 + Math.sin(t * 7) * .14 * k.st);
    head.rotation.set(-k.z * .55 + k.ch * .3 + Math.max(0, Math.sin(t * 9)) * .3 * k.wave, k.jet * .35 + Math.sin(t * .9) * .25 * (1 - k.z) * (1 - k.ch), Math.sin(t * 15) * .3 * k.st);
    const thr = k.up * (2.6 + Math.sin(t * 13) * .3), sw = k.w * 2.7 - (slam > 0 ? .4 : 0);
    aL.rotation.set(-q * .5 + thr + k.jet * 1.75 + k.ch * .8 + k.wave * 2.3 + .15, 0, -.24 - k.sp * 1.15 - k.wave * (.6 + Math.sin(t * 9) * .3) - k.z * -.1); aR.rotation.set(q * .4 + thr + Math.max(-.2, sw) + k.ch * .8 + k.wave * 2.3 + .2, 0, .24 + k.sp * 1.25 + k.wave * (.6 - Math.sin(t * 9) * .3));
    fL.rotation.x = .3 - k.jet * .35 + k.ch * .7 + k.st * .3; fR.rotation.x = .35 + k.w * .6 + k.ch * .5 - k.sp * .2;
  } };
}

// ------------------------------------------------------------------- segnali a terra ed effetti
const flat = (g) => g.rotateX(-HX), red = (o) => new THREE.MeshBasicMaterial({ color: '#ff3b22', transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
/** Mostra dove sta per arrivare ogni colpo: cerchi, corsia della carica, getto, onda. */
export class BossFx {
  constructor(scene) {
    this.scene = scene; this.shots = []; this.disc = flat(new THREE.CircleGeometry(1, 48)); this.rim = flat(new THREE.RingGeometry(.93, 1, 56));
    const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.visible = false; o.position.y = .05; scene.add(o); return o; };
    this.lane = mk(flat(new THREE.PlaneGeometry(1.9, 9)).translate(0, 0, -4.5), red(.34)); this.area = mk(this.disc, red(.22)); this.edge = mk(this.rim, red(.9));
    const w = new THREE.MeshBasicMaterial({ color: '#ff5ac8', transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); w.color.multiplyScalar(1.7); this.wave = mk(new THREE.CylinderGeometry(1, 1, 1.1, 72, 1, true).translate(0, .55, 0), w); this.wt = -1;
    const j = MAT.liquid.clone(); j.vertexColors = false; j.color.set('#f4a21a'); j.transparent = true; j.opacity = .72; this.jet = mk(new THREE.CylinderGeometry(.26, .08, 1, 18, 1, true).rotateX(-HX).translate(0, 0, -.5), j); this.jt = 0;
  }
  clear() { for (const s of this.shots) this.drop(s); this.shots = []; this.wt = -1; for (const o of [this.lane, this.area, this.edge, this.wave, this.jet]) o.visible = false; }
  drop(s) { s.m.removeFromParent(); s.d.removeFromParent(); s.r.removeFromParent(); }
  shot(e) { const m = itemModel(e.k === 'dj' ? 'cassa' : 'fusto'), d = new THREE.Mesh(this.disc, red(.28)), r = new THREE.Mesh(this.rim, red(.95)); r.scale.setScalar(1.5); for (const o of [d, r]) o.position.set(e.x, .055, e.z); this.scene.add(m, d, r); this.shots.push({ e, m, d, r, t: 0 }); }
  pulse(e) { this.wt = 0; this.wave.position.set(e.x, 0, e.z); }
  update(dt, t, m, root, cols, fx, snd) {
    this.shots = this.shots.filter(s => { const k = (s.t += dt) / s.e.s; if (k >= 1.04) { this.drop(s); return false; } const q = Math.min(1, k); s.m.position.set(s.e.fx + (s.e.x - s.e.fx) * q, 2.3 * (1 - q) + Math.sin(q * Math.PI) * 1.05, s.e.fz + (s.e.z - s.e.fz) * q); s.m.rotation.set(t * 7, t * 3, 0); s.d.scale.setScalar(1.5 * q); return true; });
    if (this.wt >= 0) { this.wt += dt; const r = this.wt * 9.5; this.wave.visible = this.wt < 1.5; this.wave.scale.set(r + .01, 1 + Math.sin(t * 30) * .15, r + .01); this.wave.material.opacity = .75 * (1 - this.wt / 1.6); if (this.wt > 1.5) this.wt = -1; } else this.wave.visible = false;
    const a = m?.b?.a, w = m?.w, on = !!m && !m.st, x = root?.position.x, z = root?.position.z, blink = .75 + Math.sin(t * 18) * .25;
    this.lane.visible = on && a === 'carica' && !!w; if (this.lane.visible) { this.lane.position.set(x, .055, z); this.lane.rotation.y = root.rotation.y; this.lane.material.opacity = .4 * blink; }
    const R = a === 'ancora' ? 5 : a === 'pestone' ? 3 : 0; this.area.visible = this.edge.visible = on && !!R && !!w; if (this.area.visible) { for (const o of [this.area, this.edge]) { o.position.set(x, .055, z); o.scale.setScalar(R); } this.area.material.opacity = .26 * blink; }
    this.jet.visible = on && a === 'idrante' && !w; if (this.jet.visible) { const [fx1, fz1] = fwd(root.rotation.y); let d = 10; while (d > 1.2 && segBlocked(x, z, x + fx1 * d, z + fz1 * d, cols, 1.2)) d -= .4; const s = 1 + Math.sin(t * 40) * .15; this.jet.position.set(x + fx1 * .9, 1.25, z + fz1 * .9); this.jet.rotation.y = root.rotation.y; this.jet.scale.set(s, s, Math.max(.3, d - .9)); if ((this.jt -= dt) < 0) { this.jt = .06; fx.burst(x + fx1 * d, .9, z + fz1 * d, 5, ['#f4a21a', '#ffc24d', '#fff4da'], 3, .05); fx.puff(x + fx1 * d, .8, z + fz1 * d, 1, '#fff1d0', { size: .7, alpha: .5, spread: .6 }); if (Math.random() < .4) snd.play('scroscio', { x, z }, { vol: .7, range: 24 }); } }
    if (m?.b?.z && Math.random() < dt * 1.6) fx.puff(x, 2.7, z, 1, '#dff4ff', { size: .3, alpha: .7, up: .7, life: 1.8 });
    if (m?.st && Math.random() < dt * 9) fx.puff(x + Math.cos(t * 5) * .5, 2.9, z + Math.sin(t * 5) * .5, 1, '#ffe27a', { size: .18, alpha: 1, up: .1, spread: .05, life: .5 });
  }
}
