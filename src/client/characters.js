import * as THREE from 'three';
import { Parts, MATC, fur } from './parts.js';
import { find } from '../shared/looks.js';
import { mug } from './props.js';
import { bossBody } from './bosses.js';
import { bodyOf, wearBody } from './bodies.js';
import { makeBrute } from './brutes.js';
import { BOSSES } from '../shared/constants.js';

const BRASS = '#d8a03a', FOAM = '#fff4da', gl = { m: 'gloss' }, sh = { m: 'shiny' }, gw = { m: 'glow' }, HX = Math.PI / 2;
const ghostCaster = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Snodo: gruppo in (x,y,z) con forme dipinte; `hair` è il pelo, `solid` il resto. */
export function joint(parent, x, y, z, { hair, solid, len, dens } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  if (hair) { const p = new Parts(MATC); hair(p); const f = fur(p, len, dens); f.castShadow = false; const s = new THREE.Mesh(f.geometry, ghostCaster); s.castShadow = true; g.add(f, s); }
  if (solid) { const p = new Parts(MATC); solid(p); g.add(p.group()); } return g;
}
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (x) => x * x * (3 - 2 * x), bell = (x) => x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI);

const HAT = {
  nessuno() {}, berretto(p, c) { p.lat([[.31, .3], [.335, .33], [.33, .42], [.24, .51], [0, .54]], 0, 0, .02, c, {}, 30); p.lat([[.31, .3], [.34, .31], [.34, .35]], 0, 0, .02, mix(c, '#000', .3), {}, 30); p.sph(.2, 0, .325, -.3, mix(c, '#000', .3), { sy: .1, sx: 1.25 }); p.cyl(.07, .07, .03, 0, .41, -.325, '#fff3c4', { ...gw, rx: HX + .15 }); p.tor(.075, .015, 0, .41, -.33, BRASS, { ...sh, rx: .15 }); },
  lana(p, c) { p.lat([[.32, .24], [.35, .27], [.35, .33], [.32, .35], [.3, .45], [.2, .56], [0, .62]], 0, 0, .02, c, {}, 26); p.sph(.1, 0, .67, .02, FOAM); p.tor(.335, .045, 0, .3, .02, FOAM, { rx: HX }); },
  tirolese(p) { p.lat([[.5, .33], [.48, .31], [.3, .31], [.27, .36], [.24, .56], [.12, .6], [0, .57]], 0, 0, .02, '#2f5a38', {}, 28); p.lat([[.297, .33], [.28, .4]], 0, 0, .02, '#c8372a', {}, 28); p.sph(.08, .29, .5, .05, '#f1dfb0', { sy: 2.2, sx: .35, rz: -.35 }); },
  cuoco(p) { p.cyl(.29, .28, .2, 0, .4, .02, '#f7f3ea', {}, 28); for (let i = 0; i < 7; i++) p.sph(.17, Math.cos(i * .9) * .2, .6, .02 + Math.sin(i * .9) * .2, '#f7f3ea'); p.sph(.24, 0, .64, .02, '#f7f3ea'); },
  boccale(p) { mug(p, 0, .31, .02, 1.9); },
  vichingo(p) { p.lat([[.34, .27], [.34, .36], [.28, .48], [.1, .57], [0, .58]], 0, 0, .02, '#aeb6bb', sh, 30); p.tor(.335, .03, 0, .3, .02, BRASS, { ...sh, rx: HX }); p.box(.05, .3, .03, 0, .43, -.24, BRASS, { ...sh, rx: .7 }); for (const s of [-1, 1]) { p.cyl(.05, .075, .18, s * .4, .4, .02, '#efe2c2', { ...gl, rz: s * -1.1 }); p.cyl(.004, .05, .24, s * .53, .54, .02, '#efe2c2', { ...gl, rz: s * -.2 }); } },
  corona(p) { p.lat([[.28, .33], [.3, .33], [.32, .47], [.3, .47]], 0, 0, .02, '#f0b32e', sh, 30); for (let i = 0; i < 8; i++) { const a = i * .785; p.cyl(.005, .05, .13, Math.sin(a) * .31, .52, .02 + Math.cos(a) * .31, '#f0b32e', sh, 8); p.cyl(.045, .045, .025, Math.sin(a) * .325, .4, .02 + Math.cos(a) * .325, i % 2 ? '#c8372a' : '#1f7a4d', { ...gl, rx: HX, ry: 0, rz: -a }, 14); } },
  aureola(p) { p.tor(.25, .028, 0, .7, .02, '#ffe27a', { ...gw, rx: HX }); },
  cilindro(p) { p.lat([[.27, .32], [.47, .31], [.48, .335], [.27, .35], [.255, .7], [.29, .78], [0, .79]], 0, 0, .02, '#232029', gl, 32); p.lat([[.276, .35], [.27, .44]], 0, 0, .02, '#c8372a', gl, 32); },
  reale(p) { p.lat([[.29, .34], [.31, .5], [.2, .63], [0, .66]], 0, 0, .02, '#a3202a', {}, 28); p.lat([[.3, .3], [.33, .3], [.335, .4], [.31, .4]], 0, 0, .02, '#f0b32e', sh, 32); for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.sin(a), z = Math.cos(a); p.cyl(.02, .075, .2, x * .325, .49, .02 + z * .325, '#f0b32e', sh, 8); p.sph(.04, x * .325, .61, .02 + z * .325, '#ffd76a', sh, 12); p.sph(.032, x * .335, .35, .02 + z * .335, i % 2 ? '#3fb8d8' : '#e2482d', gl, 12); } p.sph(.07, 0, .7, .02, '#ffd76a', sh, 14); },
  capitano(p) { p.lat([[.32, .28], [.325, .39]], 0, 0, .02, '#1d2b52', {}, 30); p.lat([[.32, .38], [.42, .47], [.4, .53], [.2, .56], [0, .56]], 0, 0, .02, '#f7f3ea', {}, 32); p.sph(.21, 0, .3, -.27, '#141c38', { ...gl, sy: .1, sx: 1.25 }); p.tor(.33, .014, 0, .38, .02, '#f0b32e', { ...sh, rx: HX }); p.sph(.055, 0, .43, -.36, '#f0b32e', { ...sh, sz: .4 }, 14); },
  cuffie(p) { p.tor(.405, .032, 0, .09, -.08, '#22252c', gl, Math.PI); for (const s of [-1, 1]) { p.cyl(.135, .135, .1, s * .385, .08, -.07, '#22252c', { ...gl, rz: HX }); p.cyl(.09, .09, .012, s * .442, .08, -.07, '#4de0ff', { ...gw, rz: HX }); } },
  cono(p) { p.rbox(.64, .05, .64, .02, 0, .335, .02, '#e2561a'); p.cyl(.03, .25, .56, 0, .62, .02, '#ff6a1f', {}, 28); p.cyl(.128, .17, .1, 0, .6, .02, '#fff8ea', {}, 28); p.cyl(.068, .096, .07, 0, .78, .02, '#fff8ea', {}, 28); },
  vassoio(p) { p.cyl(.42, .4, .025, 0, .42, .02, '#c9ced4', sh, 36); p.tor(.415, .014, 0, .435, .02, '#e9eef2', { ...sh, rx: HX }); p.cyl(.16, .24, .09, 0, .37, .02, '#fff4da', {}, 24); mug(p, -.15, .435, -.1, 1); mug(p, .19, .435, .06, 1); mug(p, -.08, .435, .2, 1); },
  corna(p) { for (const s of [-1, 1]) { p.cyl(.042, .07, .15, s * .17, .44, -.1, '#c8201e', { ...gl, rz: -s * .45 }, 16); p.cyl(.004, .042, .17, s * .21, .58, -.1, '#e2362a', { ...gl, rz: s * .12 }, 16); } },
};
const FACE = {
  nessuno() {}, baffi(p) { for (const s of [-1, 1]) { p.cap(.045, .1, s * .09, -.055, -.45, '#2a1710', { rz: s * 1.2 }); p.cap(.03, .07, s * .19, -.05, -.38, '#2a1710', { rz: s * .4 }); } },
  occhiali(p) { for (const s of [-1, 1]) { p.tor(.088, .014, s * .13, .135, -.325, '#17120f', gl); p.cyl(.08, .08, .008, s * .13, .135, -.325, '#12302e', { m: 'glass', rx: HX }); p.cap(.01, .22, s * .27, .14, -.2, '#17120f', { ...gl, rx: HX, ry: s * -.3 }); } p.cap(.011, .05, 0, .15, -.335, '#17120f', { ...gl, rz: HX }); },
  benda(p) { p.sph(.085, .13, .14, -.285, '#17120f', { sz: .5 }); p.tor(.333, .012, 0, .19, .0, '#17120f', { rx: HX + .25, rz: 0 }); },
  schiuma(p) { for (let i = 0; i < 13; i++) { const a = -1.3 + i * .217; p.sph(.075 + (i % 3) * .012, Math.sin(a) * .25, -.14 - Math.cos(a) * .08, -.13 - Math.cos(a) * .22, FOAM, {}, 12); } for (const s of [-1, 0, 1]) p.sph(.055, s * .08, -.07, -.39, FOAM, {}, 12); },
  monocolo(p) { p.tor(.092, .014, .13, .135, -.325, BRASS, sh); p.cyl(.086, .086, .008, .13, .135, -.325, '#e8f6ff', { m: 'glass', rx: HX }); p.cap(.005, .3, .24, -.02, -.24, BRASS, sh); },
  stelle(p) { for (const s of [-1, 1]) { const x = s * .14, z = -.4; p.cyl(.07, .07, .02, x, .14, z, '#3a1240', { ...gl, rx: HX }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; p.cyl(.004, .052, .08, x + Math.sin(a) * .1, .14 + Math.cos(a) * .1, z, '#ff4f9a', { ...gl, rz: -a }, 10); } p.tor(.068, .016, x, .14, z - .008, '#ff4f9a', gl); p.cap(.013, .3, s * .33, .15, -.24, '#ff4f9a', { ...gl, rx: HX, ry: s * -.35 }); } p.cap(.014, .06, 0, .155, -.4, '#ff4f9a', { ...gl, rz: HX }); },
  naso(p) { p.sph(.085, 0, .035, -.5, '#e2261c', gl, 20); },
  mascherina(p) { p.lat([[.35, .04], [.374, .14], [.352, .24]], 0, 0, 0, '#17141c', {}, 30, Math.PI - 1.3, 2.6); for (const s of [-1, 1]) { p.sph(.07, s * .13, .135, -.315, '#fbf6ea', gl, 20); p.sph(.042, s * .125, .135, -.364, '#4a2410', { ...gl, sz: .6 }, 16); p.sph(.025, s * .124, .135, -.386, '#0b0706', { ...gl, sz: .5 }, 12); } },
  cerotto(p) { for (const r of [-.75, .75]) p.rbox(.2, .07, .03, .012, .245, .0, -.27, '#f3b98a', { ry: -.75, rz: r }); p.rbox(.065, .065, .04, .012, .247, .0, -.274, '#fff8ea', { ry: -.75, rz: .75 }); },
};

/** Orso ciccione: guarda verso -z, piedi a y=0. */
export function makeBear(look) {
  const F0 = find('fur', look.fur).c, C = find('suit', look.suit).c, BK = find('belly', look.belly).k, cream = mix(F0, '#f7dfb2', .62), dark = mix(F0, '#1a0f0a', .45), C2 = mix(C, '#000', .28);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const prof = [[0, .3], [.3, .31], [.48, .42], [.585, .6], [.6, .78], [.55, .98], [.46, 1.16], [.4, 1.32], [.3, 1.44], [.14, 1.52], [0, 1.54]].map(([r, y]) => [r * (y < 1.2 ? 1 + (BK - 1) * Math.sin(Math.min(1, (y - .3) / .9) * Math.PI) : 1), y]);
  const grow = (d, a, b) => prof.filter(q => q[1] >= a && q[1] <= b).map(([r, y]) => [r + d, y]);
  const whole = bodyOf('orso'), H = (hair, solid) => ({ hair: whole ? null : hair, solid });
  const torso = joint(body, 0, 0, 0, whole ? { solid: p => { for (const s of [-1, 1]) { p.cyl(.042, .042, .025, s * .205, 1.17, -.478, '#8a7440', { ...sh, rx: HX - .25 }); } p.rbox(.26, .17, .03, .015, 0, .985, -.575, C2, { rx: .32 }); } } : {
    hair: p => { p.lat(prof, 0, 0, 0, F0, { paint: (x, y, z) => { const a = Math.atan2(x, -z); return Math.abs(a) < .62 && y > .75 ? mix(cream, F0, Math.min(1, Math.max(0, (Math.abs(a) - .42) / .2))) : F0; } }, 44); p.sph(.12, 0, .72, .6, F0); },
    solid: p => {
      p.lat([[0, .28], ...grow(.052, .4, .8), [prof[5][0] + .05, .93], [prof[5][0] + .02, .95]], 0, 0, 0, C, {}, 48); p.lat([[prof[5][0] + .06, .87], [prof[5][0] + .06, .93]], 0, 0, 0, C2, {}, 48);
      p.lat(grow(.05, .9, 1.3), 0, 0, 0, C, {}, 18, Math.PI - .5, 1); p.rbox(.3, .19, .03, .02, 0, 1.02, -prof[5][0] - .05, C2, { rx: .2 }); // pettorina con tasca
      for (const s of [-1, 1]) { p.lat(grow(.055, 1.1, 1.52), 0, 0, 0, C2, {}, 5, Math.PI + s * .42 - .09, .18); p.lat(grow(.055, .9, 1.52), 0, 0, 0, C2, {}, 5, s * .4 - .09, .18); p.cyl(.045, .045, .03, s * .19, 1.24, -.46, BRASS, { ...sh, rx: HX - .4 }); p.rbox(.17, .17, .04, .03, s * .5, .62, -.33, C2, { ry: s * .98 }); }
    } });
  const head = joint(body, 0, 1.6, -.02, whole ? { solid: p => {
    p.sph(.056, 0, .075, -.468, '#0b0807', { m: 'eye', sx: 1.25, sy: .85, sz: .75 }, 20); for (const s of [-1, 1]) { p.sph(.015, s * .03, .066, -.507, '#000', {}, 8); p.sph(.05, s * .112, .165, -.262, '#0a0605', {}, 16); p.sph(.04, s * .114, .165, -.29, '#1c0d05', { m: 'eye' }, 20); p.sph(.02, s * .115, .165, -.316, '#030202', { m: 'eye', sz: .6 }, 12); } p.tor(.07, .006, 0, .0, -.41, '#0d0706', { rx: .5, rz: Math.PI, sy: .5 }, Math.PI); p.cap(.005, .045, 0, .02, -.478, '#0d0908');
    const g = new Parts(MATC); HAT[look.hat]?.(g, C); for (const k in g.l) for (const q of g.l[k]) { q.translate(0, .035, .01); (p.l[k] ||= []).push(q); } FACE[look.face]?.(p); } } : {
    hair: p => { p.sph(.325, 0, .1, 0, F0, { sx: 1.06, sy: .98 }, 34); p.sph(.15, 0, -.035, -.27, mix(F0, cream, .45), { sy: .8, sz: 1.4 }, 26); p.sph(.12, 0, .06, -.24, F0, { sy: .7, sz: 1.35 }, 22); for (const s of [-1, 1]) { p.sph(.14, s * .19, -.05, -.1, F0, {}, 20); p.sph(.07, s * .12, .2, -.24, F0, { sy: .6 }, 14); p.sph(.095, s * .25, .35, .05, F0, { sz: .5 }, 22); } },
    solid: p => {
      p.sph(.058, 0, .03, -.475, '#0d0908', { m: 'eye', sx: 1.3, sy: .82, sz: .8 }, 18); for (const s of [-1, 1]) p.sph(.016, s * .032, .022, -.515, '#000', {}, 8); p.cap(.006, .05, 0, -.04, -.485, '#0d0908'); p.tor(.075, .007, 0, -.035, -.42, '#120a08', { rx: .5, rz: Math.PI, sy: .6 }, Math.PI);
      for (const s of [-1, 1]) { p.sph(.058, s * .247, .345, -.02, '#3a2620', { sz: .3 }, 16); p.sph(.05, s * .118, .135, -.268, '#0a0605', {}, 16); p.sph(.038, s * .118, .135, -.292, '#2a1206', { m: 'eye' }, 18); p.sph(.02, s * .118, .135, -.316, '#050302', { m: 'eye', sz: .6 }, 12); }
      HAT[look.hat]?.(p, C); FACE[look.face]?.(p);
    } });
  const lids = [-1, 1].map(s => { const l = joint(head, s * .114, whole ? .167 : .137, whole ? -.264 : -.272, { solid: p => p.sph(.05, 0, 0, 0, mix(F0, '#000', .55), {}, 18) }); return l; });
  const brows = [-1, 1].map(s => joint(head, s * .118, .24, -.285, { solid: whole ? null : p => p.cap(.02, .07, 0, 0, .02, mix(F0, '#000', .6), { rz: HX }) }));
  const arm = (s) => { const a = joint(body, s * .43, 1.33, 0, H(p => { p.cap(.135, .2, 0, -.15, 0, F0); })), f = joint(a, 0, -.34, 0, whole ? { solid: p => { for (let i = -1; i <= 1; i++) p.cyl(.002, .016, .11, s * .02 + i * .065, -.45, -.135, '#15100d', { ...gl, rx: Math.PI + .5 }, 8); } } : { hair: p => { p.cap(.12, .16, 0, -.1, 0, F0); p.sph(.135, 0, -.27, -.01, F0, { sy: .95 }); }, solid: p => { p.sph(.075, 0, -.29, -.115, '#3a2018', { sz: .45 }); for (let i = -1; i <= 1; i++) { p.sph(.03, i * .06, -.375, -.095, '#3a2018', {}, 10); p.cyl(.002, .017, .12, i * .06, -.44, -.1, '#1a1210', { ...gl, rx: Math.PI + .45 }, 8); } } }); return [a, f]; };
  const leg = (s) => { const l = joint(body, s * .25, .46, 0, { solid: whole ? null : p => { p.cap(.2, .06, 0, -.1, 0, C); p.tor(.19, .035, 0, -.22, 0, C2, { rx: HX }); } }), f = joint(l, 0, -.33, 0, whole ? { solid: p => { for (let i = -1; i <= 1; i++) p.cyl(.002, .016, .1, s * .005 + i * .085, -.06, -.4, '#15100d', { ...gl, rx: -HX - .35 }, 8); } } : { hair: p => p.sph(.19, 0, .0, -.09, F0, { sy: .62, sz: 1.35 }, 24), solid: p => { for (let i = -1; i <= 1; i++) { p.sph(.035, i * .09, .0, -.33, '#2a1812', {}, 10); p.cyl(.002, .016, .09, i * .09, -.02, -.4, '#1a1210', { ...gl, rx: -HX - .35 }, 8); } } }); return [l, f]; };
  const [aL, fL] = arm(-1), [aR, fR] = arm(1), [lL, tL] = leg(-1), [lR, tR] = leg(1);
  if (whole) { const base = new THREE.Color(F0).multiplyScalar(.95), light = new THREE.Color(cream).multiplyScalar(.72), pad = new THREE.Color('#1a0f0b'), fat = (y) => 1 + (BK - 1) * Math.sin(Math.min(1, Math.max(0, (y - .25) / .95)) * Math.PI), belly = (o, c, v, i) => { const k = fat(v[i + 1]); if (Math.abs(v[i]) < .62 * k) { v[i] *= k; v[i + 2] *= k; } }; // pancia più o meno grande
    wearBody(body, 'orso', { torso, head, aL, fL, aR, fR, lL, tL, lR, tR }, { key: [look.fur, look.belly].join(), len: .062, dens: 84, color: { denim: '#' + new THREE.Color(C).multiplyScalar(1.5).getHexString() }, dye: { fur: (o, c, v, i) => { o.copy(base).lerp(light, c[0] * .8).lerp(pad, c[1] * .8).multiplyScalar(c[2]); belly(o, c, v, i); }, denim: (o, c, v, i) => { o.setRGB(...c); belly(o, c, v, i); } } }); }
  const cup = new THREE.Group(); { const p = new Parts(MATC); mug(p, 0, 0, 0, 1.25); cup.add(p.group()); } cup.position.set(.02, -.36, -.18); cup.rotation.x = -HX * .1; cup.visible = false; fR.add(cup);
  const stars = new THREE.Group(); stars.position.y = .55; stars.visible = false; head.add(stars);
  const J = { body: [0, 0, 0], torso: [0, 0, 0], head: [0, 0, 0], aL: [0, 0, 0], aR: [0, 0, 0], fL: [0, 0, 0], fR: [0, 0, 0], lL: [0, 0, 0], lR: [0, 0, 0], tL: [0, 0, 0], tR: [0, 0, 0] }, O = { body, torso, head, aL, aR, fL, fR, lL, lR, tL, tR };
  let ph = 0, sq = 0, sv = 0, y = 0, blink = 2, act = null, at = 0, dn = 0;
  const DUR = { drink: 1.1, bump: .5, throw: .45, hurt: .5, ciao: 2, balla: 4, brinda: 2.2, pancia: 2.2, cast: .7 };
  return {
    root, head, play(a) { if (DUR[a]) { act = a; at = 0; } }, get acting() { return act; },
    update(dt, { speed = 0, hold = false, heavy = false, down = false, drunk = 0, pitch = 0, talk = 0, sneak = false, grip = '', t = 0, seed = 0, mug: carryMug = false }) {
      const run = Math.max(0, Math.min(1, (speed - 3.4) / 2)), w = Math.min(1, speed / 1.6), d = drunk / 100, T = {}; for (const k in J) T[k] = [0, 0, 0];
      ph += Math.min(speed, 7) * dt * (2.5 - run * .35); const s = Math.sin(ph), c = Math.cos(ph); let ty = 0;
      // respiro, sguardo in giro, peso da una zampa all'altra
      const br = Math.sin(t * 1.7 + seed); T.head = [-pitch * .7 + br * .02, Math.sin(t * .5 + seed * 2) * .28 * (1 - w), Math.sin(t * .37 + seed) * .06]; T.body[2] = Math.sin(t * .8 + seed) * .025 * (1 - w); T.torso[1] = -Math.sin(t * .8 + seed) * .03;
      T.aL = [.08 + br * .03, 0, -.3 - br * .02]; T.aR = [.08 + br * .03, 0, .3 + br * .02]; T.fL[0] = T.fR[0] = .3;
      // camminata dondolante, corsa sbuffante
      const A = (.62 + run * .35) * w; T.lL[0] += s * A; T.lR[0] -= s * A; T.tL[0] += Math.max(0, -c) * .7 * w - s * A * .5; T.tR[0] += Math.max(0, c) * .7 * w + s * A * .5;
      T.aL[0] -= s * A * .9; T.aR[0] += s * A * .9; T.fL[0] += (run * .9 + Math.max(0, -s) * .3) * w; T.fR[0] += (run * .9 + Math.max(0, s) * .3) * w;
      T.body[2] += c * -.105 * w; T.body[0] -= run * .2 + w * .04; T.torso[1] += s * .16 * w; T.head[1] -= s * .1 * w; T.head[0] += run * .16; T.head[2] -= T.body[2] * .7; ty += (Math.abs(c) * .055 + run * Math.abs(c) * .05) * w;
      if (sneak) { ty -= .16; T.body[0] -= .28; T.head[0] += .3; T.lL[0] += .5; T.lR[0] += .5; T.tL[0] -= .5; T.tR[0] -= .5; T.aL = [.9, 0, -.5]; T.aR = [.9, 0, .5]; T.fL[0] = T.fR[0] = 1.1; }
      if (hold) { const b = heavy ? .75 : 1.12; T.aL = [b + s * .05 * w, .28, .1]; T.aR = [b - s * .05 * w, -.28, -.1]; T.fL[0] = T.fR[0] = heavy ? .15 : .55; T.body[0] += heavy ? .13 : .06; }
      if (carryMug && !hold && !act) { T.aR = [.75 + br * .04, -.2, .1]; T.fR[0] = 1; }
      if (d > .12) { T.body[2] += Math.sin(t * 1.55 + seed) * .24 * d; T.body[0] += Math.sin(t * 1.1 + 2) * .14 * d; T.head[2] += Math.sin(t * 1.2 + 1) * .42 * d; T.head[0] += Math.sin(t * .9) * .2 * d; T.aL[2] -= .5 * d; T.aR[2] += .5 * d; }
      cup.visible = carryMug;
      if (act) {
        at += dt; const u = at / DUR[act], e = bell(u), S = Math.sin(at * 9);
        if (act === 'drink') { const k = ease(Math.min(1, Math.min(u, 1 - u) * 5)); cup.visible = !hold; T.aR = [1.75 * k, -.5 * k, 0]; T.fR = [1.55 * k, 0, 0]; T.head[0] += .55 * k; T.torso[0] += .1 * k; sv += Math.sin(at * 16) * k * dt * 14; }
        if (act === 'bump') { T.body[0] += u < .3 ? .22 : -.1 * e; T.torso[0] += e * .45; body.position.z = -bell(u) * .3; T.aL = [-.5 * e, 0, -.9 * e]; T.aR = [-.5 * e, 0, .9 * e]; if (u < .2) sv += dt * 22; }
        if (act === 'throw') { const k = u < .3 ? u / .3 : 1 - (u - .3) / .7; T.aL = T.aR = [2.3 * k, 0, 0]; T.fL = T.fR = [.9 * k, 0, 0]; T.body[0] += u < .3 ? .2 : -.3 * k; }
        if (act === 'hurt') { T.body[0] += .5 * e; T.head[0] -= .4 * e; T.aL = [1.2 * e, 0, -1 * e]; T.aR = [1.2 * e, 0, 1 * e]; }
        if (act === 'cast') { T.aL = [2.6 * e, 0, -.3]; T.aR = [2.6 * e, 0, .3]; T.head[0] += .3 * e; ty += e * .08; }
        if (act === 'ciao') { const k = Math.min(1, Math.min(u, 1 - u) * 6); T.aR = [.2 * k, 0, (2.5 + S * .3) * k]; T.fR = [.2, 0, S * .45 * k]; T.head[2] += .18 * k; T.body[2] += .06 * k; }
        if (act === 'balla') { const k = Math.min(1, Math.min(u, 1 - u) * 8), q = Math.sin(at * 7), h = Math.abs(Math.sin(at * 7)); T.body[2] += q * .2 * k; T.torso[1] += q * .35 * k; ty += h * .13 * k; T.aL = [.5 * k, 0, (-1.7 - q * .9) * k]; T.aR = [.5 * k, 0, (1.7 - q * .9) * k]; T.fL[0] = T.fR[0] = 1.1 * k; T.lL[0] = Math.max(0, q) * .7 * k; T.lR[0] = Math.max(0, -q) * .7 * k; T.head[2] -= q * .25 * k; T.body[1] = Math.sin(at * 1.75) * .9 * k; }
        if (act === 'brinda') { const k = Math.min(1, Math.min(u, 1 - u) * 5); cup.visible = true; T.aR = [(1.7 + Math.max(0, S) * .3) * k, 0, .15]; T.fR = [.55 * k, 0, 0]; T.head[0] += .15 * k; T.torso[0] += .08 * k; }
        if (act === 'pancia') { const k = Math.min(1, Math.min(u, 1 - u) * 6), q = Math.sin(at * 15); T.aL = [(.75 + q * .3) * k, .5 * k, 0]; T.aR = [(.75 - q * .3) * k, -.5 * k, 0]; T.fL[0] = T.fR[0] = 1.25 * k; sv += Math.cos(at * 15) * dt * 34 * k; T.head[0] += .12 * k; }
        if (u >= 1) { act = null; body.position.z = 0; }
      }
      dn = damp(dn, down ? 1 : 0, 9, dt); stars.visible = down; stars.rotation.y = t * 4;
      if (dn > .01) { T.body[0] += dn * 1.42; T.body[1] += Math.sin(t * 3) * .1 * dn; ty += dn * .42; const q = Math.sin(t * 13); T.lL[0] = q * .5 * dn; T.lR[0] = -q * .5 * dn; T.aL = [q * .5, 0, -1.9 * dn]; T.aR = [-q * .5, 0, 1.9 * dn]; T.head[2] = Math.sin(t * 5) * .3; }
      if (grip) { // in balia di un mostro
        const q = Math.sin(t * 15 + seed), q2 = Math.sin(t * 12 + 1 + seed); T.torso = [0, q * .1, 0]; T.head = [.35 + q2 * .15, q * .3, q2 * .2]; T.lL = [q * .75, 0, -.15]; T.lR = [-q * .75, 0, .15]; T.tL[0] = Math.max(0, -q) * .8; T.tR[0] = Math.max(0, q) * .8;
        if (grip === 'porta') { T.body = [1.38, q * .08, q2 * .12]; ty = .36; T.aL = [2.7 + q * .3, 0, -.5]; T.aR = [2.7 - q * .3, 0, .5]; T.head[0] = -.5; }
        else if (grip === 'lancia') { T.body = [1.5, 0, 0]; T.aL = [q, 0, -1.6]; T.aR = [-q, 0, 1.6]; }
        else if (grip === 'gola') { T.body = [.12 + q2 * .06, 0, 0]; T.aL = [2.1, .5, .35]; T.aR = [2.1, -.5, -.35]; T.fL[0] = T.fR[0] = 1.5; }
        else if (grip === 'morso') { T.body = [-2.75, 0, q * .12]; ty = 2.05; T.lL[0] = q * 1.1; T.lR[0] = -q * 1.1; }
        else if (grip === 'volo') { T.body = [1.5, 0, q2 * .3]; T.aL = [q, 0, -2]; T.aR = [-q, 0, 2]; ty = .3; }
        else { T.body = [.25 + q2 * .12, 0, q * .1]; T.aL = [2 + q * .3, .5, .2]; T.aR = [2 - q * .3, -.5, -.2]; T.fL[0] = T.fR[0] = 1.3; T.lL = [0, 0, 0]; T.lR = [0, 0, 0]; }
      }
      if (talk > .08) T.head[0] += Math.sin(t * 24) * Math.min(.16, talk * .35);
      const K = act || down || grip ? 18 : 13; for (const k in J) for (let i = 0; i < 3; i++) J[k][i] = damp(J[k][i], T[k][i], K, dt); for (const k in O) O[k].rotation.set(...J[k]);
      y = damp(y, ty, 16, dt); body.position.y = y;
      sv += (-sq * 130 - sv * 6.5 + (Math.abs(c) - .6) * w * 16) * dt; sq = Math.max(-.13, Math.min(.13, sq + sv * dt)); torso.scale.set(1 - sq * .55 + br * .006, 1 + sq * .5, 1 - sq * .8 + br * .012); // la pancia ha un'inerzia sua
      if ((blink -= dt) < 0) blink = 2 + Math.random() * 3.5; const shut = down ? 1 : Math.max(blink < .12 ? 1 : 0, Math.min(.72, d * .85)); lids.forEach((l, i) => { l.rotation.x = -1.5 + shut * 1.45; l.position.z = (shut > .3 ? -.3 : -.25) + (whole ? .012 : 0); brows[i].rotation.z = (i ? -1 : 1) * (d > .3 ? .35 : hold && heavy ? -.4 : -.08); brows[i].position.y = .245 - shut * .02 + (act ? .02 : 0); });
    },
  };
}
/** Materia da fantasma: traslucida, con l'orlo che ondeggia. */
export function ghostMat(color = '#c4d2d6', emissive = '#5f8794') {
  const m = new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: .5, emissive, emissiveIntensity: .55, roughness: .6, depthWrite: false });
  m.onBeforeCompile = (s) => { s.uniforms.uT = makeGhost.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k=smoothstep(1.,.0,position.y);transformed.x+=sin(uT*3.+position.y*6.)*.07*k;transformed.z+=cos(uT*2.4+position.y*5.)*.07*k;float fa=atan(position.x,position.z),fk=smoothstep(1.35,.1,position.y);transformed.xz*=1.+fk*(.1*sin(fa*7.+uT*.6)+.06*sin(fa*17.-uT));vO=position;').replace('#include <common>', '#include <common>\nvarying vec3 vO;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float uT;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.8);float st=.5+.5*sin(atan(vO.x,vO.z)*21.+sin(vO.y*9.-uT*1.5)*1.6);float hem=vO.y<.0?1.:smoothstep(.05,.75,vO.y+.18*sin(atan(vO.x,vO.z)*9.));gl_FragColor.rgb*=.45+fr*1.5+st*.18;gl_FragColor.a=clamp(opacity*(.45+fr*1.5+st*.16)*hem,0.,.95);'); };
  return m;
}
export function makeGhost(color) {
  const m = ghostMat(), g = new THREE.Group();
  if (bodyOf('orso')) { m.depthWrite = true; const J = {}, b = bodyOf('orso'); b.j.forEach((n, i) => { J[n] = new THREE.Group(); J[n].position.set(...b.piv[i]); g.add(J[n]); }); wearBody(g, 'orso', J, { mat: { fur: m, denim: m } }); g.traverse(o => { o.castShadow = false; }); const p = new Parts(MATC); for (const s of [-1, 1]) { p.sph(.05, s * .112, 1.765, -.27, '#040607', { sy: 1.2 }, 16); p.sph(.012, s * .114, 1.76, -.315, '#cfeaf2', gw, 8); } p.sph(.055, 0, 1.675, -.47, '#0b0f11', { sy: .8 }, 14); g.add(p.group(false)); return g; }
  const q = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[.46, .02], [.42, .3], [.4, .7], [.41, 1.02], [.34, 1.22], [.23, 1.36], [.29, 1.56], [.28, 1.74], [.15, 1.88], [0, 1.9]].map(a => new THREE.Vector2(...a))).getPoints(36).map(v => (v.x = Math.max(0, v.x), v)), 56), m); g.add(q);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), m); e.position.set(s * .24, 1.86, 0); g.add(e); }
  const p = new Parts(MATC); for (const s of [-1, 1]) { p.sph(.062, s * .12, 1.62, -.275, '#040607', { sy: 1.35 }, 16); p.sph(.012, s * .12, 1.61, -.335, '#cfeaf2', gw, 8); } p.sph(.075, 0, 1.4, -.285, '#040607', { sy: 1.7 }, 16); HAT.berretto(p.at(0, 0, 0, 1.45), color); g.add(p.group(false)); return g;
}
makeGhost.t = { value: 0 };

// ------------------------------------------------------------------- mostri
function mastro(body) {
  const S = '#8d8f7c', sk = { m: 'skin' }, torso = joint(body, 0, .85, 0, { solid: p => {
    p.lat([[0, 0], [.36, 0], [.44, .15], [.52, .5], [.5, .85], [.36, 1.08], [0, 1.1]], 0, 0, 0, '#5b371c', { paint: (x, y, z) => Math.sin(Math.atan2(z, x) * 9) > .9 ? '#1b0f08' : '#5b371c' }, 48); for (const [y, r] of [[.1, .435], [.34, .505], [.72, .525], [.96, .455]]) p.cyl(r + .012, r + .012, .07, 0, y, 0, '#6b4a34', sh, 32);
    p.lat([[.515, .28], [.545, .5], [.53, .8]], 0, 0, 0, '#ffb52e', { ...gw, paint: () => '#ff8a1c' }, 3, Math.PI + .5, .07); p.lat([[.515, .4], [.54, .62]], 0, 0, 0, '#ff8a1c', gw, 3, Math.PI - .7, .05);
    p.lat([[.47, .0], [.54, .3], [.56, .6], [.52, .92]], 0, 0, 0, '#6d4a2c', {}, 12, Math.PI - .42, .84); p.sph(.2, -.4, 1, 0, S, sk); p.sph(.2, .4, 1, 0, S, sk); for (let i = 0; i < 5; i++) p.sph(.05, 0, 1.02 + i * .05, .2 - i * .03, S, sk, 12); } });
  const head = joint(torso, 0, 1.2, -.2, { solid: p => {
    p.sph(.25, 0, .12, 0, S, { ...sk, sy: 1.3, sx: .92 }, 34); p.sph(.16, 0, -.06, -.12, S, { ...sk, sy: 1.1 }, 22); for (const s of [-1, 1]) { p.sph(.07, s * .13, .03, -.2, S, { ...sk, sy: .7 }, 16); p.cap(.028, .1, s * .1, .235, -.225, S, { ...sk, rz: HX + s * .35 }); } p.lat([[.275, .1], [.285, .16], [.275, .24]], 0, 0, 0, '#d6cbb0', {}, 28); p.lat([[.282, .13], [.284, .15]], 0, 0, 0, '#8a7c62', {}, 28); p.cap(.035, .16, .2, .06, .26, '#d6cbb0', { rx: .6 });
    for (const s of [-1, 1]) { p.sph(.07, s * .1, .155, -.2, '#070403', {}, 16); p.sph(.02, s * .1, .15, -.262, '#ffd9a0', gw, 10); p.sph(.11, s * .3, .12, 0, S, { ...sk, sx: .3, sy: 1.5, rz: s * -.25 }); p.sph(.06, s * .315, .12, -.02, '#6d5a58', { sx: .3, sy: 1.8, rz: s * -.25 }); } p.sph(.055, 0, .05, -.27, S, { ...sk, sy: 1.5 }, 16); for (const s of [-1, 1]) p.sph(.016, s * .022, .005, -.318, '#060303', {}, 8); } });
  joint(head, 0, 0, 0, { len: .2, dens: 30, hair: p => { p.sph(.24, 0, -.2, -.12, '#7d735f', { sy: 1.5, sz: .9 }, 26); p.sph(.13, -.14, -.06, -.2, '#7d735f', {}, 16); p.sph(.13, .14, -.06, -.2, '#7d735f', {}, 16); } });
  const jaw = joint(head, 0, -.13, -.34, { solid: p => { p.sph(.1, 0, -.03, .02, '#0a0202', { sx: 1.25, sy: 1.5, sz: .6 }); p.tor(.105, .02, 0, -.03, -.02, S, { ...sk, sy: 1.4 }); for (let i = -3; i <= 3; i++) { p.cyl(.002, .013, .06 + (i & 1) * .025, i * .026, .06 - Math.abs(i) * .012, -.035, '#8a7a4e', { ...gl, rx: Math.PI }, 6); p.cyl(.002, .012, .05 + (i & 1) * .02, i * .026, -.13 + Math.abs(i) * .012, -.035, '#8a7a4e', gl, 6); } } });
  const arm = (s, extra) => { const a = joint(torso, s * .5, 1, 0, { solid: p => p.cap(.1, .38, 0, -.24, 0, S, sk) }), f = joint(a, 0, -.52, 0, { solid: p => { p.cap(.075, .36, 0, -.2, 0, S, sk); p.sph(.11, 0, -.46, 0, S, sk); for (let i = -1; i <= 1; i++) { p.cap(.024, .17, i * .06, -.6, -.05, S, { ...sk, rx: .4 }); p.cyl(.002, .016, .09, i * .06, -.74, -.12, '#1a1410', { ...gl, rx: Math.PI + .4 }, 6); }; extra?.(p); } }); return [a, f]; };
  const [aL, fL] = arm(-1), [aR, fR] = arm(1, p => { p.cap(.04, 1, 0, -.47, -.3, '#8a6236', { rx: HX }); p.lat([[0, -.3], [.19, -.3], [.24, 0], [.19, .3], [0, .3]], 0, -.47, -.85, '#6b3d1c', {}, 26); for (const y of [-.2, .2]) p.cyl(.225, .225, .06, 0, -.47 + y, -.85, '#6b4a34', sh, 24); });
  const leg = (s) => joint(body, s * .22, .86, 0, { solid: p => { p.cap(.12, .5, 0, -.36, 0, '#2b2421'); p.rbox(.24, .15, .42, .06, 0, -.78, -.07, '#17100d', gl); } }), lL = leg(-1), lR = leg(1);
  let ph = 0, slam = 0, k = { r: 0, h: 0 };
  return { slam() { slam = .5; }, update(dt, s, t) {
    if (s.mv) ph += dt * (s.h ? 9.5 : 4.6); const q = Math.sin(ph), run = s.h ? 1 : 0; k.h = damp(k.h, run, 6, dt); k.r = damp(k.r, s.w ? 1 : 0, 11, dt); slam = Math.max(0, slam - dt);
    lL.rotation.x = q * (.45 + run * .3) * (s.mv ? 1 : 0); lR.rotation.x = -q * (.3 + run * .4) * (s.mv ? 1 : 0); body.position.y = s.mv ? Math.abs(Math.cos(ph)) * .07 : 0; body.rotation.z = q * .07 * (s.mv ? 1 : 0); // zoppica
    torso.rotation.set(-.1 - k.h * .35 + k.r * .5 - (slam > .2 ? .75 : slam * 2), q * .12, 0); head.rotation.set(.1 + k.h * .3 + Math.sin(t * 11) * .035 * (1 - k.h), (1 - k.h) * Math.sin(t * .9) * .85, Math.sin(t * 1.4) * .12);
    aL.rotation.set(-q * .4 + k.h * 1.2, 0, -.15); fL.rotation.x = .3 + k.h * .5; const up = k.r * 3 - (slam > 0 ? 1 : 0) * 2.2 * (1 - k.r); aR.rotation.set(Math.max(-.2, .25 + q * .15 + k.h * .5 + up), 0, .12); k.g = damp(k.g || 0, s.gb ? 1 : 0, 14, dt); if (k.g > .02) { aL.rotation.x += (1.95 + Math.sin(t * 22) * .05 - aL.rotation.x) * k.g; aL.rotation.z += (.35 - aL.rotation.z) * k.g; fL.rotation.x *= 1 - k.g; torso.rotation.x += k.g * .22; head.rotation.set(.12, .1, Math.sin(t * 9) * .1); } fR.rotation.x = .25 + k.r * .7;
    jaw.scale.setScalar(.7 + (s.h || s.w ? .7 : .15 + Math.max(0, Math.sin(t * 2.2)) * .2)); if (s.st) { head.rotation.z = Math.sin(t * 16) * .35; torso.rotation.z = Math.sin(t * 8) * .12; }
  } };
}
function gnomo(body) {
  const torso = joint(body, 0, .22, 0, { solid: p => { p.lat([[0, 0], [.33, 0], [.36, .08], [.33, .35], [.24, .62], [.12, .72], [0, .73]], 0, 0, 0, '#33424e', gl, 36); p.lat([[.362, .16], [.37, .22], [.36, .28]], 0, 0, 0, '#21130c', gl, 36); p.rbox(.13, .12, .04, .02, 0, .22, -.37, BRASS, sh); for (let i = 0; i < 3; i++) p.sph(.025, 0, .38 + i * .09, -.32 + i * .035, BRASS, sh, 10); } });
  for (const s of [-1, 1]) joint(body, s * .15, .1, 0, { solid: p => { p.sph(.14, 0, 0, -.06, '#2a1810', { ...gl, sz: 1.55, sy: .75 }); } });
  const head = joint(torso, 0, .82, 0, { solid: p => {
    p.sph(.23, 0, .05, 0, '#a89880', gl, 30); p.lat([[.05, -.42], [.17, -.25], [.24, -.06], [.235, .06], [.2, .1]], 0, 0, -.03, '#8f8672', gl, 26, Math.PI * .52, Math.PI * .96); p.lat([[.27, .13], [.29, .16], [.27, .22], [.18, .5], [.07, .85], [0, .98]], 0, 0, .01, '#5e1f19', gl, 30); p.sph(.065, 0, .04, -.24, '#7c6654', gl); for (const s of [-1, 1]) { p.sph(.05, s * .24, .05, 0, '#a89880', gl); p.sph(.068, s * .095, .1, -.185, '#050303', {}, 16); p.cap(.018, .08, s * .1, .175, -.205, '#8f8672', { ...gl, rz: HX + s * .45 }); p.cap(.035, .1, s * .09, -.03, -.235, '#8f8672', { ...gl, rz: s * 1.15 }); }
    p.sph(.115, 0, -.105, -.2, '#080202', { sx: 1.45, sy: .8, sz: .55 }); for (let i = -3; i <= 3; i++) { p.cyl(.002, .014, .05, i * .032, -.085, -.265 + Math.abs(i) * .008, '#9a8a62', { ...gl, rx: Math.PI }, 6); p.cyl(.002, .012, .04, i * .032, -.14, -.262 + Math.abs(i) * .008, '#9a8a62', gl, 6); } } });
  const eyes = joint(head, 0, .1, -.232, { solid: p => { for (const s of [-1, 1]) p.sph(.013, s * .095, 0, -.005, '#ff5a38', gw, 10); } });
  const arm = (s, ex) => joint(torso, s * .25, .56, 0, { solid: p => { p.cap(.075, .2, 0, -.14, 0, '#33424e', gl); p.sph(.08, 0, -.32, 0, '#a89880', gl); ex?.(p); } }), aL = arm(-1), aR = arm(1, p => { p.cap(.025, .34, 0, -.36, -.16, BRASS, { ...sh, rx: HX }); p.cap(.03, .1, 0, -.27, -.32, '#17120f', gl); p.cyl(.02, .02, .1, 0, -.42, -.34, BRASS, sh); });
  const POSE = [[2.4, 2.4, -.15, .3], [.2, 1.6, .25, -.2], [2.8, .3, -.3, .4], [1.5, 1.5, .1, 0], [.1, .1, 0, -.5]]; let pose = 4, was = 1;
  return { update(dt, s, t) { // cambia posa ogni volta che distogli lo sguardo
    if (s.mv && was) pose = s.h ? Math.random() * 4 | 0 : 4; was = !s.mv; const [a, b, z, y] = POSE[pose]; aL.rotation.set(s.gb ? 1.75 + Math.sin(t * 19) * .35 : a, 0, s.gb ? .25 : -.3); aR.rotation.set(s.gb ? 1.75 - Math.sin(t * 19) * .35 : b, 0, s.gb ? -.25 : .3); head.rotation.set(-.08, y, z); eyes.visible = !!s.h || !!s.gb; body.position.y = s.mv ? Math.abs(Math.sin(t * 16)) * .12 : 0; body.rotation.set(s.mv ? -.15 : 0, 0, s.mv ? Math.sin(t * 16) * .12 : s.st ? Math.sin(t * 30) * .05 : 0);
  } };
}
function procione(body) {
  const G = '#5d5953', K = '#161413', W = '#9c9484', H = (hair, solid) => ({ hair, solid, len: .055, dens: 70 });
  const spine = joint(body, 0, .55, .05, H(p => { p.lat([[0, -.32], [.24, -.28], [.32, -.08], [.29, .14], [.17, .32], [0, .36]], 0, 0, 0, G, { paint: (x, y, z) => z < -.12 && Math.abs(x) < .16 ? W : G }, 30); }));
  const head = joint(spine, 0, .44, -.06, H(p => { p.sph(.24, 0, .02, 0, G, { sx: 1.18, paint: (x, y, z) => z < -.08 && y > -.03 && y < .1 && Math.abs(x) > .02 ? K : z < -.05 && y <= -.03 ? W : z < -.1 && y > .1 && Math.abs(x) < .14 ? W : G }, 36); p.sph(.1, 0, -.05, -.2, W, { sz: 1.2 }, 18); for (const s of [-1, 1]) p.sph(.085, s * .2, .22, .02, K, { sz: .5 }, 16); },
    p => { p.sph(.04, 0, -.02, -.325, '#110c0c', gl, 12); for (const s of [-1, 1]) { p.sph(.04, s * .1, .05, -.21, '#0a0605', { m: 'eye' }, 14); p.sph(.015, s * .1, .052, -.243, '#d8e6a8', gw, 10); for (let i = 0; i < 3; i++) p.cyl(.001, .009, .045, s * (.02 + i * .022), -.1, -.29 + i * .012, '#c8b98a', { ...gl, rx: Math.PI }, 6); } p.lat([[.24, .2], [.23, .19], [.15, .19], [.14, .22], [.13, .38], [0, .39]], .05, .01, .01, '#8c2f24', { rz: -.2 }, 24); p.lat([[.148, .21], [.14, .26]], .05, .01, .01, FOAM, { rz: -.2 }, 24); }));
  const tail = []; let pr = joint(spine, 0, -.2, .26); for (let i = 0; i < 5; i++) { pr = joint(pr, 0, i ? .12 : 0, i ? .09 : 0, H(p => p.sph(.125 - Math.abs(i - 1.5) * .014, 0, 0, 0, i % 2 ? K : G, {}, 16))); tail.push(pr); }
  const lim = (x, y, z, l, par) => joint(par, x, y, z, H(p => { p.cap(.07, l, 0, -l / 2, 0, G, { paint: (X, Y) => Y < -l * .55 ? K : G }); p.sph(.075, 0, -l - .02, -.03, K, { sz: 1.4 }, 14); })), aL = lim(-.24, .2, -.04, .26, spine), aR = lim(.24, .2, -.04, .26, spine), lL = lim(-.15, .3, .06, .16, body), lR = lim(.15, .3, .06, .16, body);
  const btl = joint(aR, 0, -.3, -.06, { solid: p => { p.lat([[0, -.1], [.045, -.1], [.05, .1], [.02, .18], [.02, .25], [0, .25]], 0, 0, 0, '#1c5a36', gl); } }); let ph = 0, four = 0;
  return { update(dt, s, t) {
    if (s.mv) ph += dt * 13; const q = Math.sin(ph), m = s.mv ? 1 : 0; four = damp(four, s.mv && !s.c ? 1 : 0, 7, dt); // a quattro zampe quando corre, in piedi con il bottino in testa
    spine.rotation.set(-four * 1.15, 0, (1 - four) * Math.sin(t * 2.2) * .14); spine.position.set(0, .55 - four * .1 + Math.abs(q) * .06 * m, .05 + four * .12); head.rotation.set(four * 1.05 - (s.c ? .15 : 0), (1 - four) * Math.sin(t * 1.3) * .5, Math.sin(t * 2) * .1);
    const c = s.c ? 1 : 0; aL.rotation.set(c ? 2.95 : four ? .9 * four + q * .8 * m : .25, 0, c ? .15 : -.25 * (1 - four)); aR.rotation.set(c ? 2.95 : four > .3 ? .9 * four - q * .8 * m : .9 + Math.max(0, Math.sin(t * .8)) * 1.3, 0, c ? -.15 : .15); btl.visible = !c && four < .3; lL.rotation.x = -q * .8 * m; lR.rotation.x = q * .8 * m;
    tail.forEach((g, i) => g.rotation.set(i ? -.12 : .2, Math.sin(t * 3 + i * .7) * .2, 0)); if (s.st) { body.rotation.y += dt * 14; } else body.rotation.y = damp(body.rotation.y % 6.2832, 0, 8, dt);
  } };
}
function mimo(body) {
  const ST = '#8d8a80', low = joint(body, 0, 0, 0, { solid: p => { p.lat([[0, .05], [.27, .05], [.33, .1], [.34, .2], [.325, .22], [.34, .25], [.34, .42], [.3, .42], [.28, .3], [0, .27]], 0, 0, 0, ST, sh, 36); p.tor(.29, .03, 0, .035, 0, '#77736a', { ...sh, rx: HX }); p.lat([[.343, .29], [.343, .42]], 0, 0, 0, '#8a4a1c', gl, 36); p.cyl(.29, .29, .02, 0, .3, 0, '#4a0d14', gl, 30); } });
  const lid = joint(body, 0, .42, .3, { solid: p => { p.lat([[0, .1], [.29, .1], [.3, 0], [.34, 0], [.34, .08], [.325, .11], [.34, .13], [.33, .22], [.27, .27], [0, .27]], 0, 0, -.3, ST, sh, 36); p.lat([[.343, 0], [.343, .04]], 0, 0, -.3, '#8a4a1c', gl, 36); p.tor(.29, .03, 0, .32, -.3, '#77736a', { ...sh, rx: HX }); p.cyl(.07, .07, .05, 0, .29, -.3, BRASS, sh); p.cyl(.03, .03, .04, 0, .33, -.3, '#c8372a', gl); } });
  const teeth = joint(body, 0, 0, 0), up = joint(lid, 0, 0, -.3), row = (g, y, d) => { const p = new Parts(MATC); for (let i = 0; i < 13; i++) { const a = -2.2 + i / 12 * 4.4; p.cyl(d > 0 ? .002 : .03, d > 0 ? .03 : .002, .11 + (i % 2) * .04, Math.sin(a) * .3, y, -Math.cos(a) * .3, '#a8966a', gl, 7); } g.add(p.group()); }; row(teeth, .46, 1); row(up, -.05, -1);
  const eyes = joint(lid, 0, .2, -.62, { solid: p => { for (const s of [-1, 1]) { p.sph(.07, s * .13, 0, .01, '#0a0504', { m: 'eye' }, 18); p.sph(.016, s * .125, .0, -.058, '#ffb070', gw, 10); } } });
  const tongue = joint(body, 0, .36, -.05), tip = joint(tongue, 0, 0, -.28); { const a = new Parts(MATC); a.sph(.12, 0, 0, -.14, '#7a2c30', { m: 'skin', sy: .3, sz: 1.7 }); tongue.add(a.group()); const b = new Parts(MATC); b.sph(.1, 0, 0, -.12, '#7a2c30', { m: 'skin', sy: .3, sz: 1.7 }); tip.add(b.group()); }
  const leg = (s) => joint(body, s * .18, .08, 0, { solid: p => { p.cap(.045, .12, 0, -.08, 0, '#5d666c', sh); p.rbox(.13, .07, .24, .03, 0, -.19, -.05, '#2a1a14', gl); } }), lL = leg(-1), lR = leg(1); let o = 0, ph = 0;
  return { update(dt, s, t) {
    const c = t * .21 % 1, peek = s.f && c > .9 ? Math.sin((c - .9) * 31.4) : 0, w = s.f ? peek * .16 : s.gb ? .95 + Math.sin(t * 34) * .12 : s.st ? .5 : s.h ? .75 + Math.sin(t * 17) * .3 : .3 + Math.sin(t * 9) * .12; o = damp(o, w, 16, dt); // da fermo è un fusto qualunque: ogni tanto trema e si apre appena
    if (s.mv) ph += dt * 17; const q = Math.sin(ph), a = s.f ? 0 : 1; lid.rotation.x = o; eyes.visible = !s.f || peek > .3; teeth.visible = up.visible = tongue.visible = o > .07; eyes.position.y = .2 - (s.f ? .16 : 0); tongue.scale.set(1, 1, .3 + a * .7); tongue.rotation.set(-.15 - o * .2, Math.sin(t * 7) * .35 * a, 0); tip.rotation.set(-.5 * a, Math.sin(t * 7 - 1) * .5 * a, 0);
    lL.visible = lR.visible = !s.f; lL.rotation.x = q * .8; lR.rotation.x = -q * .8; body.position.y = damp(body.position.y, a * .2 + Math.abs(q) * .1 * (s.mv ? 1 : 0), 14, dt); body.rotation.set(s.mv ? .12 : 0, 0, (s.mv ? q * .16 : 0) + peek * Math.sin(t * 60) * .035 + (s.st ? Math.sin(t * 14) * .2 : s.gb ? Math.sin(t * 31) * .16 : 0));
  } };
}
function buttafuori(body) { // un cinghiale in giacca nera
  const F = '#4a372c', N = '#14141a', W = '#8d8676', H = (hair, solid) => ({ hair, solid, len: .06, dens: 60 });
  const torso = joint(body, 0, .95, 0, { solid: p => { p.lat([[0, 0], [.34, 0], [.4, .2], [.5, .55], [.56, .82], [.42, 1.02], [0, 1.08]], 0, 0, 0, N, { ...gl, sz: .78 }, 36); p.lat([[.43, .32], [.515, .55], [.572, .82], [.44, 1.01]], 0, 0, 0, W, { sz: .8 }, 10, Math.PI - .3, .6); for (const s of [-1, 1]) { p.sph(.25, s * .5, .82, 0, N, gl); p.box(.1, .5, .03, s * .19, .72, -.41, '#0b0c11', { ...gl, rz: s * -.28, rx: -.14 }); p.cyl(.001, .085, .13, s * .075, .94, -.4, '#e2482d', { ...gl, rz: s * HX }, 12); } p.sph(.035, 0, .94, -.42, '#b3301c', gl, 10); for (let i = 0; i < 2; i++) p.sph(.022, 0, .5 - i * .16, -.385 + i * .045, BRASS, sh, 10); p.rbox(.2, .11, .02, .01, .3, .62, -.4, '#8a7440', { ry: -.45, rx: -.12 }); } });
  const head = joint(torso, 0, 1.2, -.12, H(p => { p.sph(.29, 0, .06, 0, F, { sy: 1.05 }, 30); p.cap(.13, .16, 0, -.03, -.27, F, { rx: HX }); for (const s of [-1, 1]) p.sph(.1, s * .24, .28, .03, F, { sz: .4, sy: 1.4, rz: s * -.5 }, 16); for (let i = 0; i < 5; i++) p.sph(.07, 0, .32 - i * .07, .02 + i * .07, '#2c1d18', {}, 12); },
    p => { p.cyl(.115, .125, .07, 0, -.03, -.47, '#7c4a42', { m: 'skin', rx: HX }, 24); for (const s of [-1, 1]) { p.sph(.025, s * .045, -.02, -.508, '#3a1712', { ...gl, sy: 1.5 }, 10); p.lat([[.036, 0], [.032, .12], [.002, .3]], s * .13, -.12, -.33, W, { ...gl, rz: s * -.35, rx: .25 }, 12); p.sph(.05, s * .125, .13, -.255, '#070404', {}, 14); p.sph(.018, s * .125, .13, -.298, '#ff8a4a', gw, 10); } p.tor(.05, .012, .3, .08, 0, '#e8eef0', { ...gl, ry: HX }); p.cap(.01, .2, .28, -.1, .04, '#e8eef0', gl); }));
  const arm = (s) => { const a = joint(torso, s * .62, .8, 0, { solid: p => p.cap(.15, .36, 0, -.24, 0, N, gl) }), f = joint(a, 0, -.5, 0, { solid: p => { p.cap(.13, .3, 0, -.16, 0, N, gl); p.cyl(.135, .135, .06, 0, -.36, 0, W); p.sph(.17, 0, -.5, 0, F, { sy: 1.1 }); for (let i = -1; i <= 1; i++) p.cap(.045, .07, i * .085, -.6, -.07, '#2c1d18', { ...gl, rx: .5 }); } }); return [a, f]; }, [aL, fL] = arm(-1), [aR, fR] = arm(1);
  const leg = (s) => joint(body, s * .2, .98, 0, { solid: p => { p.cap(.15, .55, 0, -.4, 0, N, gl); p.rbox(.24, .15, .42, .06, 0, -.89, -.07, '#0b0c0f', gl); } }), lL = leg(-1), lR = leg(1); let ph = 0; const k = { h: 0, w: 0, d: 0 };
  return { update(dt, s, t) {
    if (s.mv) ph += dt * (s.h ? 11 : 5.5); const q = Math.sin(ph) * (s.mv ? 1 : 0); k.h = damp(k.h, s.h ? 1 : 0, 7, dt); k.w = damp(k.w, s.w ? 1 : 0, 14, dt); k.d = damp(k.d, s.d ? 1 : 0, 7, dt); const b = Math.sin(t * 6.5), D = k.d;
    lL.rotation.x = q * .7 + Math.max(0, b) * .35 * D; lR.rotation.x = -q * .7 + Math.max(0, -b) * .35 * D; body.position.y = Math.abs(Math.cos(ph)) * .06 * (s.mv ? 1 : 0) + Math.abs(b) * .07 * D; body.rotation.z = q * .05 + b * .12 * D;
    torso.rotation.set(-k.h * .22 + k.w * .3, q * .12 + b * .3 * D, 0); head.rotation.set(.05 + Math.abs(b) * .25 * D, (1 - k.h) * (1 - D) * Math.sin(t * .8) * .7, b * -.2 * D);
    const fold = (1 - k.h) * (1 - D) * (s.mv ? .4 : 1); aL.rotation.set(fold * .75 + k.h * (.6 - q * .5) + k.w * 1.1 - q * .3 * (1 - k.h) + D * .9, 0, -.18 - b * .5 * D - k.w * .35); aR.rotation.set(fold * .75 + k.h * (.6 + q * .5) + k.w * 1.1 + q * .3 * (1 - k.h) + D * .9, 0, .18 - b * .5 * D + k.w * .35); fL.rotation.set(fold * 1.1 + k.h * .5 + D, 0, fold * 1.15); fR.rotation.set(fold * 1.1 + k.h * .5 + D, 0, -fold * 1.15); if (s.st) { head.rotation.z = Math.sin(t * 15) * .3; torso.rotation.z = Math.sin(t * 7) * .1; } else torso.rotation.z = 0; k.p = damp(k.p || 0, s.gb === 'porta' ? 1 : 0, 10, dt); k.l = damp(k.l || 0, s.gb === 'lancia' ? 1 : 0, 9, dt); if (k.p > .02) { torso.rotation.x += (-.5 - torso.rotation.x) * k.p; torso.rotation.y += (-.45 + q * .1 - torso.rotation.y) * k.p; aR.rotation.x += (-.95 + q * .08 - aR.rotation.x) * k.p; fR.rotation.x *= 1 - k.p; fR.rotation.z *= 1 - k.p; } if (k.l > .02) { for (const a of [aL, aR]) a.rotation.x += (3 - a.rotation.x) * k.l; for (const f of [fL, fR]) f.rotation.set(.25, 0, 0); torso.rotation.x += (.25 - torso.rotation.x) * k.l; }
  } };
}
export function makeMonster(kind) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const a = makeBrute(kind, body) || (BOSSES[kind] ? bossBody(kind, body, joint) : { mastro, gnomo, procione, mimo, buttafuori }[kind](body)); if (kind === 'gnomo' && !a.whole) body.scale.setScalar(1.12); if (kind === 'procione') body.scale.setScalar(1.15);
  return { root, kind, ...a };
}
