import * as THREE from 'three';
import { Parts } from './parts.js';
import { COLORS } from '../shared/constants.js';

const WOOD = '#7a4a28', DARK = '#4a2c1a', PALE = '#b98a55', IRON = '#3b4048', BRASS = '#d9a441', FOAM = '#fff3d6', BEER = '#f0a020', GREEN = '#2f6b3c', GLASS = '#5b3515';

const barrel = (p, r, h, x, y, z, t = {}, wood = WOOD) => {
  p.cyl(r * .82, r, h / 2, x, y, z, wood, t, 14); // metà superiore e inferiore condividono la pancia
};
/** Botte in piedi, base a y. */
const cask = (p, r, h, x, y, z, wood = WOOD) => {
  barrel(p, r, h, x, y + h * .75, z, {}, wood); p.cyl(r, r * .82, h / 2, x, y + h * .25, z, wood, {}, 14);
  for (const [f, k] of [[.12, .9], [.36, .99], [.64, .99], [.88, .9]]) p.cyl(r * k + .015, r * k + .015, h * .06, x, y + h * f, z, IRON, { m: 'shiny' }, 14);
  p.cyl(r * .74, r * .74, .02, x, y + h, z, PALE, {}, 14);
};
const bottle = (p, x, y, z, c = GLASS, s = 1) => { p.cyl(.05 * s, .05 * s, .2 * s, x, y + .1 * s, z, c, { m: 'shiny' }, 8); p.cyl(.02 * s, .045 * s, .12 * s, x, y + .26 * s, z, c, { m: 'shiny' }, 8); };
const mug = (p, x, y, z, s = 1) => {
  p.cyl(.1 * s, .09 * s, .2 * s, x, y + .1 * s, z, BEER, { m: 'shiny' }, 12); p.sph(.1 * s, x, y + .21 * s, z, FOAM, { sy: .6 }, 10);
  p.tor(.06 * s, .015 * s, x + .12 * s, y + .11 * s, z, '#e8d9b0', { m: 'shiny' });
};

const F = {
  bancone(p, r) {
    p.box(2.8, 1.0, .75, 0, .5, 0, DARK); for (let i = -2; i <= 2; i++) p.box(.44, .7, .04, i * .54, .5, .39, WOOD);
    p.rbox(2.9, .1, .95, .04, 0, 1.05, 0, '#9a5f31', { m: 'shiny' }); p.cyl(.03, .03, 2.7, 0, .22, .47, BRASS, { rz: Math.PI / 2, m: 'shiny' });
    for (const x of [-.25, 0, .25]) { p.cyl(.035, .035, .4, x, 1.3, -.15, BRASS, { m: 'shiny' }); p.cyl(.02, .02, .16, x, 1.42, -.05, BRASS, { rx: Math.PI / 2, m: 'shiny' }); p.cyl(.03, .02, .18, x, 1.6, -.15, ['#c33c2c', '#f2e6c8', GREEN][Math.round(x * 4 + 1)]); }
    mug(p, -.9, 1.1, .1); if (r() < .6) mug(p, .85, 1.1, .15);
  },
  bottigliera(p, r) {
    p.box(2.2, 2.3, .06, 0, 1.15, -.2, '#33201a'); for (const x of [-1.08, 1.08]) p.box(.06, 2.3, .5, x, 1.15, 0, WOOD);
    for (let s = 0; s < 4; s++) { const y = .15 + s * .56; p.box(2.1, .05, .46, 0, y, 0, WOOD); for (let i = 0; i < 9; i++) if (r() < .8) bottle(p, -.9 + i * .225, y + .03, r() * .15 - .05, [GLASS, GREEN, '#a33a2a', '#d8b45a', '#355a7a'][r() * 5 | 0], .85 + r() * .35); }
  },
  tavolo(p, r) {
    p.cyl(.62, .62, .07, 0, .78, 0, '#8d5730', {}, 18); p.cyl(.07, .07, .74, 0, .4, 0, DARK); p.cyl(.32, .36, .06, 0, .03, 0, DARK);
    if (r() < .7) mug(p, .2, .81, .1); if (r() < .5) bottle(p, -.25, .81, -.1);
    for (const [x, z] of [[.5, .5], [-.5, -.5]]) { p.cyl(.17, .17, .06, x, .5, z, '#8b2f2a'); p.cyl(.03, .03, .48, x, .25, z, IRON, {}, 6); }
  },
  biliardo(p) {
    p.rbox(2.6, .3, 1.5, .06, 0, .72, 0, WOOD); p.box(2.3, .04, 1.2, 0, .87, 0, '#1d7a4b');
    for (const x of [-1.1, 1.1]) for (const z of [-.55, .55]) p.cyl(.09, .06, .6, x, .3, z, DARK);
    ['#f2f2f2', '#d8b020', '#b5302a', '#2a4fa0', '#111111', '#e07a20'].forEach((c, i) => p.sph(.055, -.7 + i * .27, .94, Math.sin(i * 9) * .4, c, { m: 'shiny' }, 8));
    p.cyl(.012, .02, 1.5, .2, .93, .2, PALE, { rz: Math.PI / 2, ry: .5 }, 6);
  },
  botte(p) { cask(p, .78, 2.05, 0, 0, 0, '#6d4123'); p.cyl(.04, .04, .22, 0, .4, .8, BRASS, { rx: Math.PI / 2, m: 'shiny' }); p.box(.5, .3, .03, 0, 1.2, .8, '#e8d9b0'); },
  tino(p) {
    p.cyl(.88, .88, 1.9, 0, 1.45, 0, '#b8743c', { m: 'shiny' }, 24); p.sph(.88, 0, 2.4, 0, '#c98246', { sy: .5, m: 'shiny' }); p.cyl(.12, .2, .5, 0, 2.9, 0, '#c98246', { m: 'shiny' });
    for (const a of [0, 1.57, 3.14, 4.71]) p.cyl(.06, .06, .5, Math.cos(a) * .65, .25, Math.sin(a) * .65, IRON);
    p.cyl(.26, .26, .06, 0, 1.6, .87, IRON, { rx: Math.PI / 2, m: 'shiny' }); p.cyl(.12, .12, .05, .4, 2, .8, '#f4ead0', { rx: Math.PI / 2 });
  },
  scaffale(p, r) {
    for (const x of [-1.15, 1.15]) for (const z of [-.4, .4]) p.box(.08, 2.8, .08, x, 1.4, z, '#2d5e8c');
    for (const y of [.15, 1.05, 1.95]) { p.box(2.4, .07, .9, 0, y, 0, '#d9742b'); for (const x of [-.75, 0, .75]) if (r() < .75) r() < .4 ? cask(p, .27, .6, x, y + .04, 0) : p.box(.62, .3 + r() * .35, .6, x, y + .25, 0, ['#a5804f', '#8f6b3f', '#c2a06a'][r() * 3 | 0]); }
  },
  casse(p, r) { let n = 0; for (const [x, z, y] of [[-.36, -.36, 0], [.36, -.36, 0], [-.36, .36, 0], [.36, .36, 0], [-.3, -.3, 1], [.36, .2, 1]]) { n++; crate(p, x, y * .55, z, .66, .5, .66, ['#b5452c', '#2c6b8f', '#c79a2c'][(n + (r() * 3 | 0)) % 3]); } p.box(.66, .5, .66, -.3, 1.35, -.3, '#b98a55'); },
  pallet(p, r) { for (let i = 0; i < 5; i++) p.box(.22, .05, 1.35, -.56 + i * .28, .17, 0, PALE); for (const z of [-.55, 0, .55]) p.box(1.35, .12, .12, 0, .08, z, WOOD); for (const [x, z] of [[-.33, -.33], [.33, .33], [.33, -.33]]) p.rbox(.6, .36, .6, .1, x, .38, z, '#d9c9a0', { ry: r() }); },
  cucina(p) { p.box(2, .9, .7, 0, .45, 0, '#aeb6bb', { m: 'shiny' }); p.box(2, .05, .75, 0, .92, 0, '#dfe5e8', { m: 'shiny' }); for (const x of [-.7, -.3]) p.cyl(.15, .15, .03, x, .96, 0, '#222'); p.cyl(.18, .16, .22, -.7, 1.08, 0, '#8b2f2a', { m: 'shiny' }); p.box(.7, .5, .02, .5, .45, .36, '#4a5257'); },
  frigo(p) { p.rbox(.95, 2.1, .8, .06, 0, 1.05, 0, '#c9d6d2', { m: 'shiny' }); p.box(.04, .6, .05, .36, 1.3, .43, IRON); p.box(.9, .02, .02, 0, .8, .41, '#7b8a86'); p.box(.2, .14, .01, -.2, 1.6, .41, '#e8c14a'); },
  wc(p) { p.cyl(.24, .16, .42, 0, .21, .1, '#e8e4d8', { m: 'shiny' }); p.tor(.2, .05, 0, .44, .1, '#c9b38a', { rx: Math.PI / 2 }); p.box(.5, .4, .2, 0, .68, -.24, '#e8e4d8', { m: 'shiny' }); },
  scrivania(p) { p.box(1.7, .06, .8, 0, .77, 0, WOOD); for (const x of [-.6, .6]) p.box(.42, .74, .7, x, .37, 0, DARK); p.box(.3, .02, .4, .1, .81, .05, '#efe7d0', { ry: .3 }); p.cyl(.1, .1, .04, -.5, .82, 0, BRASS); p.sph(.12, -.5, 1.12, .05, '#e8c14a', { m: 'glow' }, 10); p.cyl(.015, .015, .3, -.5, .95, 0, BRASS); },
  divano(p) { p.rbox(2.1, .42, .9, .1, 0, .25, 0, '#7b2d33'); p.rbox(2.1, .6, .25, .1, 0, .62, -.33, '#8c363d'); for (const x of [-.95, .95]) p.rbox(.24, .6, .9, .1, x, .4, 0, '#6b252b'); for (const x of [-.4, .4]) p.rbox(.76, .16, .6, .06, x, .5, .08, '#99424a'); },
  jukebox(p) { p.rbox(1, 1.3, .65, .08, 0, .65, 0, '#6b2d1f'); p.cyl(.5, .5, .65, 0, 1.25, 0, '#8c3b26', { rx: Math.PI / 2 }, 24); p.tor(.4, .035, 0, 1.25, .33, '#ff9a3c', { m: 'glow' }); p.box(.7, .1, .02, 0, .98, .34, '#6fe0d0', { m: 'glow' }); for (let i = -3; i <= 3; i++) p.box(.05, .5, .02, i * .1, .45, .34, BRASS, { m: 'shiny' }); },
  slot(p, r) { p.rbox(.8, 1.8, .65, .06, 0, .9, 0, ['#8c2f3a', '#2f4f8c', '#3f7a45'][r() * 3 | 0]); p.box(.6, .4, .02, 0, 1.3, .33, '#f3e2b0', { m: 'glow' }); ['#b5302a', '#e0a020', '#2a7a4a'].forEach((c, i) => p.box(.13, .2, .02, -.18 + i * .18, 1.3, .345, c, { m: 'glow' })); p.box(.7, .06, .25, 0, .95, .36, BRASS, { m: 'shiny' }); p.cyl(.02, .02, .4, .45, 1.2, .1, IRON); p.sph(.06, .45, 1.42, .1, '#d23b2b', {}, 8); },
};
function crate(p, x, y, z, w, h, d, c) {
  p.box(w, h, d, x, y + h / 2, z, c); for (const s of [-1, 1]) { p.box(w + .03, h * .16, .03, x, y + h * .2, z + s * d / 2, FOAM); p.box(w + .03, h * .16, .03, x, y + h * .8, z + s * d / 2, FOAM); }
}
export const furnitureInto = (p, kind, rnd) => F[kind](p, rnd);

// ------------------------------------------------------------------- oggetti
const I = {
  boccale: (p) => mug(p, 0, 0, 0, 1.4),
  bottiglia: (p) => { bottle(p, 0, 0, 0, '#7a4418', 1.5); p.cyl(.078, .078, .12, 0, .15, 0, '#f4c542', {}, 8); },
  liquore: (p) => { p.rbox(.2, .28, .12, .03, 0, .14, 0, '#c8641e', { m: 'shiny' }); p.cyl(.035, .05, .12, 0, .33, 0, '#c8641e', { m: 'shiny' }, 8); p.sph(.05, 0, .43, 0, BRASS, { m: 'shiny' }, 8); p.box(.16, .12, .13, 0, .14, 0, FOAM); },
  cassa: (p) => { crate(p, 0, 0, 0, .62, .36, .46, '#c0472c'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p.cyl(.03, .05, .2, -.21 + i * .14, .42, -.13 + j * .13, GLASS, { m: 'shiny' }, 7); },
  fusto: (p) => { p.cyl(.33, .33, .66, 0, .36, 0, '#b9c1c6', { m: 'shiny' }, 20); for (const y of [.06, .26, .48, .68]) p.tor(.33, .028, 0, y, 0, '#dfe5e8', { rx: Math.PI / 2, m: 'shiny' }); p.cyl(.335, .335, .14, 0, .37, 0, '#e0a020', {}, 20); p.cyl(.06, .06, .08, 0, .73, 0, BRASS, { m: 'shiny' }); },
  registratore: (p) => { p.rbox(.6, .24, .5, .04, 0, .12, 0, '#7d5a2c', { m: 'shiny' }); p.box(.54, .26, .26, 0, .36, -.08, BRASS, { rx: -.3, m: 'shiny' }); p.box(.44, .13, .06, 0, .56, -.14, '#f4ead0'); for (let i = 0; i < 9; i++) p.cyl(.025, .025, .04, -.16 + (i % 3) * .16, .3 + (i / 3 | 0) * .07, .1 - (i / 3 | 0) * .02, FOAM, { rx: 1.2 }, 8); },
  insegna: (p) => { p.rbox(.95, .56, .08, .04, 0, .34, 0, '#24202b'); p.tor(.13, .022, -.28, .36, .06, '#ffb52e', { m: 'glow' }); p.box(.22, .26, .02, -.28, .3, .06, '#ffb52e', { m: 'glow' }); for (const [i, c] of ['#ff4f6d', '#ff4f6d', '#53e0ff'].entries()) p.box(.42, .035, .02, .17, .48 - i * .13, .06, c, { m: 'glow' }); },
  trofeo: (p) => { p.box(.2, .1, .2, 0, .05, 0, DARK); p.cyl(.03, .05, .14, 0, .17, 0, BRASS, { m: 'shiny' }); p.cyl(.15, .06, .2, 0, .34, 0, '#f2bd45', { m: 'shiny' }); for (const s of [-1, 1]) p.tor(.06, .014, s * .16, .35, 0, '#f2bd45', { m: 'shiny' }); },
  gramofono: (p) => { p.box(.46, .2, .46, 0, .1, 0, WOOD); p.cyl(.19, .19, .02, 0, .22, 0, '#111', { m: 'shiny' }); p.cyl(.02, .02, .3, -.15, .36, -.12, BRASS, { m: 'shiny' }); p.cyl(.3, .03, .4, .06, .62, .02, BRASS, { rz: -.7, rx: .6, m: 'shiny' }); },
  spillatore: (p) => { p.cyl(.18, .22, .08, 0, .04, 0, IRON); p.cyl(.07, .09, .6, 0, .36, 0, BRASS, { m: 'shiny' }); p.cyl(.07, .07, .56, 0, .64, 0, BRASS, { rz: Math.PI / 2, m: 'shiny' }); ['#c33c2c', '#f2e6c8', GREEN].forEach((c, i) => { p.cyl(.025, .025, .14, -.2 + i * .2, .58, .1, BRASS, { m: 'shiny' }, 8); p.cyl(.03, .02, .2, -.2 + i * .2, .8, 0, c, {}, 8); }); },
  flipper: (p) => { for (const x of [-.27, .27]) for (const z of [-.5, .5]) p.cyl(.03, .03, .5, x, .25, z, IRON); p.box(.68, .24, 1.25, 0, .62, .05, '#2f4f8c', { rx: .07 }); p.box(.58, .02, 1.1, 0, .755, .07, '#4fd0c0', { rx: .07, m: 'glow' }); p.box(.7, .6, .2, 0, 1.08, -.52, '#8c2f3a'); p.box(.58, .46, .02, 0, 1.08, -.41, '#ffc94d', { m: 'glow' }); ['#ff4f6d', '#fff3d6', '#2f4f8c'].forEach((c, i) => p.cyl(.06, .06, .08, -.16 + i * .16, .8, -.15 + (i % 2) * .2, c)); },
  alambicco: (p) => { p.sph(.48, 0, .52, 0, '#c9763a', { m: 'shiny' }); p.cyl(.3, .4, .16, 0, .08, 0, IRON); p.cyl(.08, .22, .5, 0, 1.12, 0, '#c9763a', { m: 'shiny' }); p.cyl(.05, .07, .6, .27, 1.3, 0, '#c9763a', { rz: 1.25, m: 'shiny' }); p.cyl(.035, .045, .7, .54, .86, 0, '#c9763a', { m: 'shiny' }); p.cyl(.13, .11, .3, .54, .4, 0, BRASS, { m: 'shiny' }); },
  peluche: (p, c) => { p.sph(.2, 0, .2, 0, '#a9713f'); p.sph(.14, 0, .44, 0, '#a9713f'); p.sph(.12, 0, .19, .1, '#e3c08e'); p.sph(.06, 0, .42, .12, '#e3c08e', {}, 10); for (const s of [-1, 1]) { p.sph(.055, s * .11, .55, 0, '#a9713f', {}, 8); p.sph(.07, s * .16, .08, .1, '#a9713f', {}, 8); p.sph(.018, s * .05, .47, .13, '#111', {}, 6); } p.cyl(.1, .1, .06, 0, .57, 0, c); },
};
const protos = new Map();
export function itemModel(kind, color = '#fff') {
  const k = kind + color; if (!protos.has(k)) { const p = new Parts(); I[kind](p, color); protos.set(k, p.group()); }
  return protos.get(k).clone();
}

// ------------------------------------------------------------------- orsi
const pivot = (x, y, z, fill) => { const g = new THREE.Group(), p = new Parts(); fill(p); g.add(p.group()); g.position.set(x, y, z); return g; };
const FURS = ['#8a5530', '#6b4a35', '#a9713f', '#53392c'];
/** Orso ciccione: guarda verso -z, piedi a y=0. */
export function makeBear(ci) {
  const fur = FURS[ci % 4], c = COLORS[ci % 4], cream = '#e6c594', root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const belly = pivot(0, .82, 0, p => {
    p.sph(.56, 0, 0, 0, fur, { sx: 1.06, sz: 1.02 }); p.sph(.47, 0, -.03, -.15, cream);
    p.sph(.555, 0, -.16, 0, c, { sx: 1.08, sy: .86, sz: 1.06 }); // salopette tesa sulla pancia
    p.sph(.03, 0, .13, -.61, '#8f6a45', {}, 8); p.sph(.12, 0, -.1, .58, fur, {}, 10);
    for (const s of [-1, 1]) { p.tor(.36, .035, s * .24, .3, -.02, c, { ry: Math.PI / 2, sy: .9 }); p.cyl(.05, .05, .03, s * .24, .2, -.5, BRASS, { rx: 1.2, m: 'shiny' }, 10); }
  });
  const chest = pivot(0, 1.2, 0, p => p.sph(.38, 0, 0, 0, fur, { sx: 1.1 }));
  const head = pivot(0, 1.52, -.03, p => {
    p.sph(.32, 0, .08, 0, fur, { sx: 1.08 }); p.sph(.17, 0, -.01, -.26, cream, { sy: .8 }); p.sph(.06, 0, .06, -.42, '#1b1210', { sx: 1.3, m: 'shiny' }, 10);
    p.box(.12, .015, .02, 0, -.07, -.415, '#3a2218');
    for (const s of [-1, 1]) {
      p.sph(.11, s * .27, .33, .03, fur, { sz: .6 }, 12); p.sph(.065, s * .27, .33, -.03, cream, { sz: .6 }, 10); p.sph(.11, s * .2, -.04, -.18, fur, {}, 10);
      p.sph(.055, s * .125, .14, -.28, '#fff', {}, 10); p.sph(.032, s * .12, .14, -.325, '#130d0b', { m: 'shiny' }, 8); p.box(.12, .025, .03, s * .13, .225, -.3, '#3a2218', { rz: s * -.25 });
    }
    p.cyl(.25, .29, .15, 0, .39, .02, c, {}, 18); p.sph(.25, 0, .45, .02, c, { sy: .45 }); p.cyl(.24, .24, .03, 0, .33, -.2, c, { rx: .15 }, 18); // berretto
    p.cyl(.06, .05, .06, 0, .42, -.27, '#fff2b8', { rx: Math.PI / 2, m: 'glow' }, 12);
  });
  const arm = (s) => pivot(s * .47, 1.2, 0, p => { p.sph(.17, 0, -.2, 0, fur, { sy: 1.6 }); p.sph(.14, 0, -.46, -.02, fur, {}, 12); p.sph(.09, 0, -.47, -.09, cream, {}, 10); });
  const leg = (s) => pivot(s * .25, .4, 0, p => { p.sph(.2, 0, -.12, 0, c, { sy: 1.15 }); p.sph(.17, 0, -.3, -.07, fur, { sy: .75, sz: 1.35 }, 12); });
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
  body.add(belly, chest, head, aL, aR, lL, lR);
  let ph = 0, vel = 0, sq = 0, fallT = 0;
  return {
    root, head, update(dt, { speed = 0, hold = false, down = false, drunk = 0, pitch = 0, talk = 0, sneak = false, t = 0 }) {
      ph += speed * dt * 2.6; const k = Math.min(1, speed / 3), sw = Math.sin(ph) * .75 * k;
      lL.rotation.x = sw; lR.rotation.x = -sw;
      const up = hold ? 1.25 : 0; aL.rotation.x += ((up || -sw * .8) - aL.rotation.x) * .3; aR.rotation.x += ((up || sw * .8) - aR.rotation.x) * .3;
      aL.rotation.z = hold ? .15 : -.28; aR.rotation.z = hold ? -.15 : .28;
      vel += (-sq * 90 - vel * 7 + Math.sin(ph * 2) * k * 26) * dt; sq += vel * dt; sq = Math.max(-.14, Math.min(.14, sq)); // la pancia balla
      const br = Math.sin(t * 1.8) * .012; belly.scale.set(1 - sq * .5 + br, 1 + sq + br, 1 - sq * .6 + br); belly.position.y = .82 + sq * .3;
      body.position.y = Math.abs(Math.sin(ph)) * .06 * k - (sneak ? .14 : 0);
      const d = drunk / 100; body.rotation.z = Math.sin(ph) * .07 * k + Math.sin(t * 1.7) * .22 * d;
      head.rotation.x = pitch * .6 + Math.sin(t * 14) * Math.min(.2, talk * .3); head.rotation.z = Math.sin(t * 1.3 + 1) * .35 * d;
      fallT += ((down ? 1 : 0) - fallT) * Math.min(1, dt * 9); body.rotation.x = fallT * 1.45; body.position.y += fallT * .35;
      if (down) { lL.rotation.x = Math.sin(t * 12) * .6; lR.rotation.x = -lL.rotation.x; }
    },
  };
}
export function makeGhost(ci) {
  const m = new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: .55, emissive: '#7fc8ff', emissiveIntensity: .7 }), g = new THREE.Group();
  const s = (r, x, y, z, sy = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); q.position.set(x, y, z); q.scale.y = sy; g.add(q); };
  s(.42, 0, .9, 0, 1.15); s(.3, 0, 1.45, 0); s(.1, -.25, 1.72, 0); s(.1, .25, 1.72, 0); s(.24, 0, .4, .1, 1.2);
  const p = new Parts(); for (const q of [-1, 1]) p.sph(.05, q * .11, 1.5, -.27, '#12324a', { sy: 1.5 }, 8); p.sph(.06, 0, 1.36, -.28, '#12324a', { sy: 1.4 }, 8); p.cyl(.25, .29, .15, 0, 1.78, 0, COLORS[ci % 4]); g.add(p.group(false));
  return g;
}

// ------------------------------------------------------------------- mostri
export function makeMonster(kind) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); let ph = 0, eye = null, parts = {};
  if (kind === 'mastro') {
    const skin = '#9fb09a';
    const torso = new Parts(); cask(torso, .55, 1.15, 0, .75, 0, '#5b3a24'); torso.box(.6, .8, .03, 0, 1.15, -.56, '#7c5a3a'); body.add(torso.group());
    parts.head = pivot(0, 2.05, -.12, p => { p.sph(.3, 0, .05, 0, skin, { sy: 1.15 }); p.sph(.34, 0, -.2, -.1, FOAM, { sy: 1.25 }); for (let i = 0; i < 7; i++) p.sph(.13, Math.cos(i) * .22, -.25 - (i % 3) * .13, -.25 - (i % 2) * .06, FOAM, {}, 8);
      p.cyl(.315, .315, .12, 0, .13, 0, '#cfc3a8', {}, 16); p.box(.1, .2, .03, .2, .05, .28, '#cfc3a8', { rz: .4 }); p.sph(.1, 0, .02, -.31, '#c08a86', {}, 10); p.sph(.09, 0, -.12, -.42, '#1a0d0d', { sx: 1.7 }, 10); for (const s of [-1, 1]) p.sph(.13, s * .34, .06, 0, skin, { sx: .4, sy: 1.6 }, 10); });
    parts.a = pivot(-.62, 1.75, 0, p => { p.cyl(.09, .08, .95, 0, -.45, 0, skin); p.sph(.13, 0, -.95, 0, skin); });
    parts.b = pivot(.62, 1.75, 0, p => { p.cyl(.09, .08, .95, 0, -.45, 0, skin); p.sph(.13, 0, -.95, 0, skin); p.cyl(.04, .04, 1, 0, -.95, -.35, PALE, { rx: Math.PI / 2 }); cask(p, .22, .5, 0, -1.2, -.85, '#8a5a30'); });
    parts.l = pivot(-.25, .8, 0, p => { p.cyl(.13, .1, .75, 0, -.38, 0, '#3a3130'); p.box(.22, .12, .38, 0, -.74, -.08, '#1e1715'); }); parts.r = parts.l.clone(); parts.r.position.x = .25;
  } else if (kind === 'gnomo') {
    const p = new Parts(); p.cyl(.2, .34, .6, 0, .45, 0, '#2f5fa0', { m: 'shiny' }); p.box(.5, .08, .5, 0, .42, 0, '#2a1a12'); p.box(.12, .1, .05, 0, .42, -.29, BRASS, { m: 'shiny' });
    p.sph(.24, 0, .9, 0, '#eab899', { m: 'shiny' }); p.sph(.25, 0, .74, -.1, '#f5f1e6', { sy: 1.3, m: 'shiny' }); p.cyl(.01, .27, .75, 0, 1.38, 0, '#c22f2a', { m: 'shiny' }); p.sph(.07, 0, .88, -.25, '#d98270', { m: 'shiny' }, 10);
    p.box(.2, .05, .03, 0, .77, -.33, '#2a0d0d'); for (let i = 0; i < 4; i++) p.box(.03, .05, .02, -.07 + i * .047, .775, -.35, '#fff');
    for (const s of [-1, 1]) { p.sph(.12, s * .14, .1, -.05, '#2a1a12', { sz: 1.5 }, 10); p.sph(.1, s * .36, .58, -.12, '#eab899', { m: 'shiny' }, 10); p.cyl(.07, .09, .3, s * .3, .66, -.05, '#2f5fa0', { rz: s * .6, m: 'shiny' }); }
    p.cyl(.03, .03, .5, .4, .75, -.2, BRASS, { m: 'shiny' }); p.cyl(.03, .02, .16, .4, 1.05, -.2, '#111'); body.add(p.group());
    const e = new Parts(); for (const s of [-1, 1]) e.sph(.045, s * .09, .96, -.21, '#ff3b2e', { m: 'glow' }, 8); eye = e.group(false); body.add(eye); body.scale.setScalar(1.15);
  } else {
    const G = '#7d7f86', K = '#2d2b30';
    const p = new Parts(); p.sph(.34, 0, .5, 0, G, { sy: 1.1 }); p.sph(.26, 0, .47, -.12, '#cfcac0'); body.add(p.group());
    parts.head = pivot(0, .98, -.04, p => { p.sph(.26, 0, 0, 0, G, { sx: 1.15 }); p.box(.44, .11, .1, 0, .04, -.2, K); p.sph(.1, 0, -.06, -.26, '#e4dfd4'); p.sph(.04, 0, -.03, -.35, '#111', {}, 8); for (const s of [-1, 1]) { p.sph(.08, s * .2, .22, 0, K, {}, 8); p.sph(.045, s * .1, .05, -.24, '#ffe27a', { m: 'glow' }, 8); } p.cyl(.13, .13, .16, .06, .3, 0, '#3f7a45', { rz: -.3 }); p.cyl(.2, .2, .02, .04, .23, 0, '#3f7a45', { rz: -.3 }); });
    parts.tail = pivot(0, .35, .3, p => { for (let i = 0; i < 6; i++) p.sph(.14 - Math.abs(i - 2) * .015, 0, i * .1, i * .11, i % 2 ? K : G, {}, 10); });
    parts.a = pivot(-.3, .72, 0, p => p.sph(.09, 0, -.18, 0, K, { sy: 2.2 }, 10)); parts.b = parts.a.clone(); parts.b.position.x = .3; parts.l = pivot(-.16, .22, 0, p => p.sph(.11, 0, -.1, -.03, K, { sz: 1.4 }, 10)); parts.r = parts.l.clone(); parts.r.position.x = .16;
  }
  for (const k in parts) body.add(parts[k]);
  return { root, kind, update(dt, s, t) {
    if (s.mv) ph += dt * (s.h ? 11 : 6); const sw = Math.sin(ph) * .6;
    if (parts.l) { parts.l.rotation.x = sw; parts.r.rotation.x = -sw; }
    if (kind === 'mastro') { parts.a.rotation.x = s.h ? 1.3 + sw * .2 : -sw * .4; parts.b.rotation.x = s.h ? 1.9 + Math.sin(t * 6) * .5 : .25; parts.head.rotation.y = s.h ? 0 : Math.sin(t * .9) * .7; parts.head.rotation.z = Math.sin(t * 2) * .08; }
    if (kind === 'procione') { parts.a.rotation.x = parts.b.rotation.x = s.c ? 2.8 : sw; parts.tail.rotation.z = Math.sin(t * 4) * .3; body.rotation.z = Math.sin(t * 2.1) * .13; }
    if (kind === 'gnomo') { eye.visible = !!s.h; body.rotation.z = s.mv ? Math.sin(t * 22) * .12 : 0; }
    body.position.y = s.st ? Math.abs(Math.sin(t * 20)) * .05 : 0; body.rotation.y = s.st && kind !== 'gnomo' ? Math.sin(t * 18) * .4 : 0;
  } };
}

export function makeTruck() {
  const p = new Parts(), R = '#b8432b', C = '#f0dfb8';
  p.box(3.8, .12, 5.2, 0, .02, 0, '#5a4636'); for (const s of [-1, 1]) { p.box(.14, 2.4, 5.2, s * 1.83, 1.45, 0, R); p.box(.02, .5, 5.2, s * 1.905, 1.7, 0, C); }
  p.box(3.8, .12, 5.2, 0, 2.66, 0, R); p.box(3.7, 2.5, .1, 0, 1.4, 2.55, '#7d2e1f');
  p.rbox(3.5, 2.1, 2, .25, 0, 1.35, 3.8, C); p.box(2.8, .75, .05, 0, 1.85, 4.8, '#5d8696', { m: 'shiny' }); for (const s of [-1, 1]) { p.box(.05, .7, 1, s * 1.76, 1.85, 3.9, '#5d8696', { m: 'shiny' }); p.sph(.17, s * 1.2, .9, 4.8, '#fff2b8', { m: 'glow' }, 10); for (const z of [-1.7, 3.8]) p.cyl(.5, .5, .4, s * 1.75, .5, z, '#17151a', { rz: Math.PI / 2 }, 20); }
  p.cyl(.03, .03, 3.2, 0, 2.5, -2.5, '#ffcf6b', { rz: Math.PI / 2, m: 'glow' });
  p.cyl(.4, .4, .3, -.0, 3, 3.6, BRASS, { m: 'shiny' }); cask(p, .35, .8, 0, 2.72, 1.2, '#c98a3c');
  return p.group();
}
