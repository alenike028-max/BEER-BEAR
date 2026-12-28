import * as THREE from 'three';
import { itemModel } from './props.js';
import { MAT } from './parts.js';
import { fwd } from '../shared/constants.js';
import { segBlocked } from '../shared/physics.js';

const BRASS = '#d8a03a', FOAM = '#fff4da', gl = { m: 'gloss' }, sh = { m: 'shiny' }, gw = { m: 'glow' }, sk = { m: 'skin' }, HX = Math.PI / 2;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Corpi dei boss. `joint` arriva da characters.js: gruppo con forme dipinte e pelo. */
const BODY = {
  re: { // una botte marcia incoronata di bottiglie rotte, con un braccio che finisce in un rubinetto
    skin: '#9a7f6c', cloth: '#4a1418',
    torso: p => {
      p.lat([[0, 0], [.52, 0], [.62, .14], [.72, .52], [.68, .9], [.5, 1.14], [0, 1.16]], 0, 0, 0, '#4f3320', { paint: (x, y, z) => Math.sin(Math.atan2(z, x) * 10) > .9 ? '#150b07' : Math.sin(y * 31 + x * 9) > .7 ? '#3a2416' : '#543721' }, 50); for (const [y, r] of [[.12, .615], [.36, .69], [.74, .715], [1, .625]]) p.cyl(r + .012, r + .012, .075, 0, y, 0, '#5c4a30', sh, 36);
      p.lat([[.56, 1.12], [.78, .92], [.84, .5], [.9, -.42], [.86, -.42], [.8, .5], [.74, .9]], 0, 0, 0, '#4a1418', { paint: (x, y, z) => Math.sin(Math.atan2(z, x) * 24) > .3 ? '#33090d' : '#54181c' }, 60, -1.55, 3.1); p.tor(.52, .12, 0, 1.12, 0, '#8b8272', { rx: HX }); for (let i = 0; i < 26; i++) p.sph(.05 + (i % 4) * .015, Math.sin(i * .24) * .55, 1.1 + (i % 3) * .04, Math.cos(i * .24) * .55, i % 3 ? '#8f8674' : '#6b6355', {}, 10);
      p.cyl(.2, .2, .05, 0, .55, -.71, '#6b5530', { ...sh, rx: HX }, 28); p.cyl(.15, .15, .06, 0, .55, -.72, '#d9821e', { ...gw, rx: HX }, 24); for (let i = 0; i < 6; i++) p.cap(.012, .22 + (i % 3) * .1, -.12 + i * .05, .3 - (i % 3) * .05, -.7, '#2a1408', gl); },
    head: p => { p.sph(.3, 0, .1, 0, '#9a7f6c', { ...sk, sy: 1.08 }, 34); p.sph(.075, 0, .07, -.3, '#7d5548', { ...sk, sy: 1.2 }, 18); p.cap(.05, .3, 0, .225, -.245, '#86705f', { ...sk, rz: HX }); for (const s of [-1, 1]) { p.sph(.082, s * .118, .165, -.225, '#060302', {}, 18); p.sph(.02, s * .115, .165, -.296, '#ffb060', gw, 10); p.sph(.09, s * .19, .02, -.2, '#8a7160', sk, 16); p.sph(.075, s * .3, .1, 0, '#8a6f5e', { ...sk, sx: .5, sy: 1.4 }, 16); }
      p.sph(.1, 0, -.1, -.27, '#0a0403', { sx: 1.3, sy: .7 }, 18); for (let i = -2; i <= 2; i++) p.cyl(.012, .016, .05, i * .042, -.055, -.35 + Math.abs(i) * .012, '#8a7a4e', gl, 7);
      for (let i = 0; i < 46; i++) { const r = i / 11 | 0, a = -1.4 + (i % 11) * .28 + r * .12, y = -.12 - r * .115; if (!r && Math.abs(a) < .45) continue; p.sph(.075 - r * .008, Math.sin(a) * (.27 - r * .05), y, -.05 - Math.cos(a) * (.26 - r * .03), i % 3 ? '#a39a86' : '#7d7463', { sy: 1.35 }, 10); }
      p.lat([[.27, .3], [.3, .3], [.33, .46], [.3, .46]], 0, 0, .02, '#7a6230', sh, 30); for (let i = 0; i < 9; i++) { const a = i * .698, h = .1 + (i * 7 % 5) * .035; p.cyl(.03, .034, h, Math.sin(a) * .315, .44 + h / 2, .02 + Math.cos(a) * .315, ['#33200f', '#1d2f22', '#3a2a12'][i % 3], gl, 9); for (let k = 0; k < 3; k++) p.cyl(.001, .016, .09, Math.sin(a) * .315 + Math.sin(k * 2.1) * .02, .47 + h, .02 + Math.cos(a) * .315 + Math.cos(k * 2.1) * .02, ['#4a3018', '#2f4a37', '#54401e'][i % 3], { ...gl, rz: Math.sin(k * 2.1) * -.25 }, 5); } },
    left: p => { const B = '#6b5530'; p.cyl(.15, .12, .1, 0, -.42, 0, B, sh); p.cyl(.09, .12, .42, 0, -.62, 0, B, sh); p.cyl(.14, .1, .1, 0, -.86, 0, B, sh); p.cap(.045, .2, 0, -.55, .16, '#5e1a14', { ...gl, rx: HX }); for (let i = 0; i < 6; i++) p.cap(.02, .14, Math.sin(i) * .13, -.36, Math.cos(i) * .13, '#7d5548', { ...sk, rz: Math.sin(i) * .4 }); },
    right: p => { p.sph(.15, 0, -.46, 0, '#9a7f6c', sk); for (let i = -1; i <= 1; i++) p.cap(.035, .1, i * .07, -.5, -.13, '#86705f', { ...sk, rx: 1 }); p.cap(.045, 1.05, 0, -.47, -.28, '#4a3a26', { ...sh, rx: HX }); p.lat([[0, 0], [.2, 0], [.24, .1], [.2, .34], [0, .34]], 0, -.47, -.82, '#5f625e', { ...sh, rx: -HX }, 26); for (let i = 0; i < 6; i++) p.cyl(.001, .03, .13, Math.sin(i * 1.05) * .22, -.47 + Math.cos(i * 1.05) * .22, -.95, '#6f716c', { ...sh, rz: -i * 1.05 }, 6); },
  },
  capitano: { // un tricheco annegato, ancora in divisa, con l'ancora alla catena
    skin: '#59504b', cloth: '#1b222b',
    torso: p => { p.lat([[0, 0], [.5, 0], [.7, .2], [.78, .5], [.68, .85], [.48, 1.1], [0, 1.16]], 0, 0, 0, '#1b222b', { ...gl, paint: (x, y, z) => Math.sin(x * 13 + y * 17) + Math.sin(z * 19 - y * 8) > 1.1 ? '#2b3a33' : '#1b222b' }, 44); p.lat([[.71, .16], [.795, .5], [.69, .86], [.5, 1.1]], 0, 0, 0, '#6b6558', { paint: (x, y) => Math.sin(y * 24 + x * 11) > .5 ? '#4a463b' : '#6b6558' }, 12, Math.PI - .34, .68); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p.sph(.034, s * .3, .32 + i * .19, -.7 + Math.abs(i - 1) * .035, '#66593a', sh, 12); p.rbox(.36, .07, .3, .03, s * .56, 1.02, 0, '#66593a', { ...sh, rz: s * -.35 }); for (let i = -4; i <= 4; i++) p.cap(.012, .12 + (i & 1) * .07, s * .72, .9, i * .032, '#5c5234'); }
      for (let i = 0; i < 22; i++) { const a = i * 2.4, y = .15 + (i * 7 % 20) * .042, r = .66 + Math.sin(y * 3) * .08; p.cyl(.018, .04, .035, Math.sin(a) * r, y, Math.cos(a) * r, '#8d8878', { rx: Math.cos(a) * HX, rz: -Math.sin(a) * HX }, 8); } p.lat([[.63, .1], [.72, .18], [.74, .26]], 0, 0, 0, '#0c0a09', gl, 40); p.rbox(.2, .17, .05, .02, 0, .19, -.72, '#66593a', sh); for (let i = 0; i < 5; i++) p.cap(.02, .5, -.4 + i * .19, .75, -.6 + Math.abs(i - 2) * .07, '#26352a', { ...gl, rz: Math.sin(i * 3) * .3 }); },
    head: p => { p.sph(.33, 0, .06, 0, '#59504b', { ...sk, sy: 1.05 }, 36); for (const s of [-1, 1]) { p.sph(.16, s * .1, -.06, -.27, '#6b5f57', sk, 22); p.sph(.082, s * .165, .165, -.225, '#100b0a', {}, 18); p.sph(.05, s * .168, .165, -.262, '#a9b3ab', { m: 'eye' }, 16); p.sph(.01, s * .165, .165, -.312, '#1a1f1c', {}, 8); p.cap(.045, .13, s * .165, .255, -.235, '#4a423e', { ...sk, rz: HX + s * .35 }); p.lat([[.058, 0], [.05, .24], [.03, .5], [.003, .66]], s * .12, -.1, -.33, '#a8976c', { ...gl, rx: Math.PI + .8, rz: s * .1, paint: (x, y) => y > -.22 ? '#6b5636' : '#a8976c' }, 14); for (let i = 0; i < 14; i++) p.cap(.006, .2, s * (.13 + (i % 4) * .04), -.08 - (i / 4 | 0) * .035, -.4, '#b3a98e', { rz: s * (1.1 + (i % 4) * .2), rx: .3 }); } p.sph(.07, 0, .05, -.38, '#171211', gl, 14); p.sph(.08, 0, -.2, -.28, '#0a0403', { sx: 1.2, sy: .7 }, 14); for (let i = 0; i < 9; i++) p.cyl(.012, .03, .03, Math.sin(i * 2.2) * .27, .12 + Math.cos(i * 1.7) * .16, .12 + (i % 3) * .05, '#8d8878', {}, 7);
      p.lat([[.3, .24], [.34, .27], [.34, .34], [.44, .42], [.42, .5], [0, .53]], 0, 0, .02, '#5b5a52', { paint: (x, y, z) => Math.sin(x * 21 + z * 17) > .4 ? '#434639' : '#5b5a52' }, 34); p.lat([[.345, .26], [.352, .3], [.345, .35]], 0, 0, .02, '#101418', gl, 34); p.sph(.27, 0, .27, -.25, '#0a0b0d', { ...gl, sy: .14 }); p.tor(.05, .014, 0, .42, -.4, '#66593a', sh); p.cap(.014, .12, 0, .38, -.4, '#66593a', sh); },
    left: p => { p.cyl(.135, .135, .07, 0, -.36, 0, '#66593a', sh); p.sph(.17, 0, -.5, 0, '#59504b', sk); mugAt(p); },
    right: p => { const I = '#4b4642'; p.cyl(.135, .135, .07, 0, -.36, 0, '#66593a', sh); p.sph(.17, 0, -.5, 0, '#59504b', sk); for (let i = 0; i < 4; i++) p.tor(.055, .02, 0, -.5, -.18 - i * .09, '#5f564c', { ...sh, ry: i % 2 ? HX : 0, rx: i % 2 ? 0 : HX }); p.cap(.05, .62, 0, -.5, -.86, I, { ...sh, rx: HX }); p.cap(.04, .34, 0, -.5, -.62, I, { ...sh, rz: HX }); p.tor(.34, .055, 0, -.5, -.9, I, { ...sh, rx: -HX }, Math.PI); for (const s of [-1, 1]) p.cyl(0.001, .11, .2, s * .34, -.5, -.86, I, { ...sh, rx: HX }, 8); p.cap(.018, .3, .1, -.62, -.9, '#26352a', gl); },
  },
  dj: { // un teschio di cervo con le corna vere, il corpo di pelle nera e due coni che pulsano nel petto
    skin: '#2a211c', cloth: '#15131a',
    torso: p => { p.lat([[0, 0], ...Array.from({ length: 23 }, (_, i) => { const y = i / 22; return [.4 + Math.sin(Math.min(1, y * 1.15) * 2.3) * .2, y * 1.08]; }), [0, 1.12]], 0, 0, 0, '#17141b', { ...gl, paint: (x, y, z) => Math.sin(Math.atan2(z, x) * 7 + y * 5) > .82 ? '#2c2530' : '#17141b' }, 52); for (const s of [-1, 1]) { p.cyl(.23, .23, .1, s * .25, .68, -.53, '#0a0a0d', { ...gl, rx: HX }, 28); p.tor(.215, .012, s * .25, .68, -.585, '#d0361f', { m: 'lamp' }); for (const r of [.17, .12]) p.tor(r, .01, s * .25, .68, -.59, '#25232a', gl); p.cyl(.06, .1, .05, s * .25, .68, -.6, '#3a3a42', { ...sh, rx: HX }, 20); p.cap(.022, .5, s * .1, .32, -.5, '#0a0a0d', { ...gl, rz: s * .5 }); } for (let i = 0; i < 6; i++) p.cap(.028, .3, 0, .34 - i * .001, -.42, '#8d8064', { ...gl, rz: HX }); for (let i = 0; i < 9; i++) p.sph(.09, Math.sin(i * .7) * .36, 1.05, Math.cos(i * .7) * .33, '#1f1813', { sy: 1.5 }, 12); },
    head: p => { const O = '#a99c7e', O2 = '#8a7d61'; p.sph(.21, 0, .13, .03, O, { ...gl, sy: .95 }, 30); p.lat([[.17, 0], [.13, .2], [.085, .42], [.06, .5], [0, .52]], 0, .08, -.06, O, { ...gl, rx: -HX - .22, sz: .8 }, 24); p.lat([[.1, 0], [.08, .3], [.03, .4], [0, .4]], 0, -.08, -.08, O2, { ...gl, rx: -HX - .3, sz: .45 }, 18); p.sph(.045, 0, -.03, -.54, '#0c0806', { sy: .8, sz: 1.5 }, 14); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.cyl(.012, .015, .045, s * (.085 - i * .008), -.075 - i * .012, -.24 - i * .045, '#8a7a4e', gl, 6);
      for (const s of [-1, 1]) { p.sph(.078, s * .135, .14, -.125, '#050302', {}, 18); p.sph(.02, s * .15, .14, -.19, '#ff3a1c', gw, 10); p.tor(.08, .02, s * .14, .14, -.135, O2, { ...gl, ry: s * .5 }); p.sph(.09, s * .27, .17, .06, '#2a211c', { sx: 1.5, sy: .4, rz: s * .3 }, 14); p.cyl(.12, .12, .09, s * .22, .06, .04, '#0c0c10', { ...gl, rz: HX }, 24);
        for (const [x, y, l, a, w] of [[.14, .42, .3, -.35, .034], [.31, .68, .34, -.62, .028], [.28, .78, .24, .16, .02], [.5, .92, .28, -.25, .02], [.18, .58, .2, .55, .018], [.45, .7, .18, -1.2, .016], [.55, 1.08, .12, .3, .012]]) p.cap(w, l, s * x, y, .06, '#6b5a40', { rz: s * a, rx: -.1 }); } p.tor(.24, .026, 0, .1, .04, '#0c0c10', gl, Math.PI); },
    left: p => { p.sph(.12, 0, -.46, 0, '#2a211c', sk); for (let i = -1; i <= 1; i++) { p.cap(.026, .16, i * .06, -.58, -.05, '#2a211c', { ...sk, rx: .4 }); p.cyl(.001, .016, .1, i * .06, -.72, -.11, '#0c0806', { ...gl, rx: Math.PI + .4 }, 6); } }, right: p => { p.sph(.12, 0, -.46, 0, '#2a211c', sk); p.cyl(.27, .27, .02, 0, -.62, 0, '#0c0c10', { ...gl, rx: HX }, 40); p.cyl(.09, .09, .026, 0, -.62, 0, '#6e1c14', { ...gl, rx: HX }, 24); },
  },
};
function mugAt(p) { p.cyl(.11, .1, .24, 0, -.56, -.16, '#7a4a14', gl); p.sph(.115, 0, -.43, -.16, '#a89d86', { sy: .4 }); p.tor(.07, .02, 0, -.56, -.02, '#eaf6f2', { ...gl, ry: HX }); }

export function bossBody(kind, body, joint) {
  const B = BODY[kind], torso = joint(body, 0, .78, 0, { solid: B.torso }), head = joint(torso, 0, 1.28, -.14, { solid: B.head });
  const arm = (s, ex) => { const a = joint(torso, s * .66, .92, 0, { solid: p => p.cap(.155, .34, 0, -.22, 0, B.cloth, gl) }), f = joint(a, 0, -.48, 0, { solid: p => { p.cap(.13, .26, 0, -.14, 0, B.cloth, gl); ex(p); } }); return [a, f]; };
  const [aL, fL] = arm(-1, B.left), [aR, fR] = arm(1, B.right), leg = (s) => joint(body, s * .27, .84, 0, { solid: p => { p.cap(.17, .36, 0, -.32, 0, '#17130f', gl); if (kind === 'capitano' && s < 0) p.cyl(.07, .05, .36, 0, -.66, 0, '#8a5529'); else p.rbox(.3, .2, .48, .08, 0, -.74, -.07, '#17100d', gl); } }), lL = leg(-1), lR = leg(1);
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
