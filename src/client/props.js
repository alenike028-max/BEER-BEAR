import * as THREE from 'three';
import { Parts, MAT } from './parts.js';
import { label, fit, neon } from './textures.js';

const WOOD = '#7c4925', DARK = '#472917', PALE = '#b98a55', IRON = '#4a5059', BRASS = '#d8a03a', FOAM = '#fff4da', STEEL = '#c3cbd0', LEATHER = '#8a2b2b', GREEN = '#1f6b45', BROWNGLASS = '#6a3510';
const sh = { m: 'shiny' }, gl = { m: 'gloss' }, gw = { m: 'glow' }, HX = Math.PI / 2;

const foam = (p, r, x, y, z) => { p.sph(r, x, y, z, FOAM, { sy: .5 }, 14); for (let i = 0; i < 7; i++) { const a = i * .9; p.sph(r * (.3 + (i % 3) * .07), x + Math.cos(a) * r * .62, y + r * .28, z + Math.sin(a) * r * .62, FOAM, {}, 8); } };
/** Boccale di vetro con birra vera dentro. */
export const mug = (p, x, y, z, s = 1, full = true) => {
  p.lat([[0, 0], [.085, 0], [.1, .02], [.105, .23], [.1, .235], [.092, .03], [0, .03]].map(q => q.map(v => v * s)), x, y, z, '#eaf6f2', { m: 'glass' });
  if (full) { p.lat([[0, .03], [.09, .03], [.095, .185], [0, .185]].map(q => q.map(v => v * s)), x, y, z, '#f4a21a', { m: 'liquid' }); foam(p, .098 * s, x, y + .2 * s, z); p.cap(.018 * s, .05 * s, x - .1 * s, y + .17 * s, z + .02 * s, FOAM); }
  p.tor(.065 * s, .017 * s, x + .1 * s, y + .12 * s, z, '#eaf6f2', { m: 'glass', rz: -HX }, Math.PI);
};
export const bottle = (p, x, y, z, c = BROWNGLASS, s = 1, tag = '#f1dfb0') => {
  const k = (l) => l.map(q => q.map(v => v * s));
  p.lat(k([[0, 0], [.045, 0], [.05, .012], [.05, .16], [.042, .2], [.02, .25], [.018, .31], [.022, .315], [.022, .33], [0, .33]]), x, y, z, c, gl, 14);
  p.lat(k([[.051, .05], [.051, .14]]), x, y, z, tag, {}, 14); p.cyl(.023 * s, .023 * s, .018 * s, x, y + .335 * s, z, '#d9b04a', sh, 10);
};
const cask = (p, r, h, x, y, z, wood = WOOD, t = {}) => {
  p.lat([[0, 0], [r * .8, 0], [r * .9, h * .15], [r, h * .5], [r * .9, h * .85], [r * .8, h], [r * .74, h], [r * .74, h * .96], [0, h * .96]], x, y, z, wood, { paint: (X, Y, Z) => Math.sin(Math.atan2(Z - z, X - x) * 11) > .93 ? DARK : wood, ...t }, 44);
  for (const [f, k] of [[.1, .875], [.3, .965], [.7, .965], [.9, .875]]) p.cyl(r * k + .012, r * k + .012, h * .055, x, y + h * f, z, IRON, sh, 28);
};
const crate = (p, x, y, z, w, h, d, c) => { p.rbox(w, h, d, .03, x, y + h / 2, z, c, gl); for (const s of [-1, 1]) { p.rbox(w * .3, h * .16, .02, .008, x, y + h * .78, z + s * (d / 2 + .002), '#1a1210'); p.box(w * .8, h * .3, .012, x, y + h * .38, z + s * (d / 2 + .003), FOAM); p.box(w * .5, h * .1, .014, x, y + h * .38, z + s * (d / 2 + .005), c); } for (const s of [-1, 1]) p.box(.02, h * .9, d * .1, x + s * (w / 2 + .002), y + h / 2, z, '#1a1210'); };
const carton = (p, x, y, z, w, h, d, c, ry = 0) => { p.rbox(w, h, d, .015, x, y + h / 2, z, c, { ry }); p.box(w * .14, h + .006, d + .006, x, y + h / 2, z, '#d9c08a', { ry }); };
const screw = (p, x, y, z) => p.cyl(.018, .018, .02, x, y, z, STEEL, { ...sh, rx: HX }, 6);

const F = {
  bancone(p, r) {
    p.box(2.7, .12, .74, 0, .06, 0, '#1a100b'); p.rbox(2.8, .92, .7, .03, 0, .55, -.04, '#5b2f18');
    for (let i = -2; i <= 2; i++) { p.rbox(.46, .66, .05, .02, i * .54, .56, .32, '#733d1f'); p.rbox(.34, .5, .03, .012, i * .54, .56, .35, '#8a4d28'); p.cyl(.012, .012, .03, i * .54, .56, .375, BRASS, { ...sh, rx: HX }, 8); }
    p.rbox(2.92, .09, 1, .035, 0, 1.06, .02, '#6b3518', gl); p.box(2.86, .02, .03, 0, 1.03, .53, BRASS, sh);
    p.cyl(.028, .028, 2.7, 0, .2, .52, BRASS, { ...sh, rz: HX }); for (const x of [-1.2, 0, 1.2]) p.cyl(.02, .02, .2, x, .2, .42, BRASS, { ...sh, rx: HX });
    p.rbox(.95, .03, .34, .01, 0, 1.115, .02, STEEL, sh); p.cyl(.05, .07, .1, -.34, 1.16, -.1, BRASS, sh); p.cyl(.05, .07, .1, .34, 1.16, -.1, BRASS, sh);
    for (const x of [-.34, .34]) p.cyl(.035, .04, .42, x, 1.36, -.1, BRASS, sh); p.cap(.055, .72, 0, 1.6, -.1, BRASS, { ...sh, rz: HX });
    ['#c8372a', '#f0dfb4', '#1f7a4d'].forEach((c, i) => { const x = -.24 + i * .24; p.cyl(.018, .018, .12, x, 1.55, 0, STEEL, { ...sh, rx: 1.1 }); p.cyl(.014, .014, .09, x, 1.49, .05, STEEL, sh); p.cap(.026, .15, x, 1.74, -.06, c, { ...gl, rx: -.2 }); });
    mug(p, -.95, 1.11, .15); if (r() < .7) mug(p, .8, 1.11, .18); mug(p, 1.05, 1.11, .02, .95, false); p.rbox(.2, .015, .2, .005, .6, 1.115, .2, '#c98a3c');
  },
  bottigliera(p, r) {
    p.rbox(2.2, 2.3, .05, .02, 0, 1.15, -.21, '#2a1510'); for (const x of [-1.08, 1.08]) p.rbox(.08, 2.34, .48, .02, x, 1.17, 0, '#5b2f18'); p.rbox(2.3, .1, .54, .03, 0, 2.32, 0, '#6b3518');
    for (let s = 0; s < 4; s++) { const y = .12 + s * .55; p.rbox(2.1, .045, .44, .01, 0, y, 0, '#6b3518'); p.box(2.06, .012, .01, 0, y - .026, .2, '#ffb14a', { m: 'lamp' });
      for (let i = 0; i < 10; i++) if (r() < .82) { const c = [BROWNGLASS, '#1c5a36', '#8f2a1c', '#c9861f', '#27516f', '#d8d2bd'][r() * 6 | 0]; bottle(p, -.92 + i * .205, y + .022, r() * .14 - .04, c, .95 + r() * .4, ['#f1dfb0', '#c8372a', '#e2b33a', '#e9e4d5'][r() * 4 | 0]); } }
  },
  tavolo(p, r) {
    p.cyl(.64, .62, .05, 0, .78, 0, '#7a4220', gl, 36); p.tor(.63, .02, 0, .78, 0, BRASS, { ...sh, rx: HX }); p.cyl(.05, .07, .72, 0, .4, 0, '#1f1a19', sh); p.lat([[0, .06], [.1, .06], [.32, .025], [.34, 0], [0, 0]], 0, 0, 0, '#1f1a19', sh);
    if (r() < .75) mug(p, .2, .805, .12); if (r() < .6) bottle(p, -.25, .805, -.12); if (r() < .4) mug(p, -.05, .805, .32, 1, false); p.cyl(.07, .07, .008, -.3, .81, .2, '#d9b77c');
    for (const [x, z] of [[.52, .52], [-.52, -.52]]) { p.cyl(.19, .17, .09, x, .52, z, LEATHER, gl, 24); p.tor(.185, .012, x, .5, z, BRASS, { ...sh, rx: HX }); p.cyl(.025, .03, .48, x, .25, z, '#1f1a19', sh); p.cyl(.17, .18, .025, x, .015, z, '#1f1a19', sh); }
  },
  biliardo(p) {
    p.rbox(2.6, .26, 1.5, .06, 0, .74, 0, '#5b2a14', gl); p.box(2.3, .03, 1.2, 0, .862, 0, '#17704a'); for (const [w, d, x, z] of [[2.3, .06, 0, .62], [2.3, .06, 0, -.62], [.06, 1.2, 1.16, 0], [.06, 1.2, -1.16, 0]]) p.rbox(w, .05, d, .015, x, .885, z, '#0f5236');
    for (const x of [-1.16, 0, 1.16]) for (const z of [-.63, .63]) p.cyl(.07, .07, .02, x, .905, z, '#0b0908');
    for (const x of [-1.05, 1.05]) for (const z of [-.55, .55]) { p.lat([[0, 0], [.09, 0], [.1, .08], [.06, .2], [.09, .45], [.11, .62], [0, .62]], x, 0, z, '#5b2a14', gl); }
    ['#f7f3e6', '#e2b11c', '#b8281f', '#23479c', '#111', '#e2701a', '#6a2a7a', '#1a7a3e'].forEach((c, i) => p.sph(.05, -.75 + ((i * 7) % 8) * .2, .925, Math.sin(i * 9) * .4, c, gl, 12)); p.cyl(.01, .018, 1.45, .2, .915, .2, '#d9b77c', { ...gl, rz: HX, ry: .5 }, 8);
  },
  botte(p) { cask(p, .78, 2, 0, .06, 0, '#74441f'); p.cyl(.6, .7, .08, 0, .04, 0, DARK); p.cyl(.035, .045, .18, 0, .4, .78, BRASS, { ...sh, rx: HX }); p.cap(.02, .1, 0, .5, .84, BRASS, sh); p.rbox(.52, .32, .03, .02, 0, 1.2, .775, '#ead9ac'); p.box(.36, .05, .035, 0, 1.25, .775, '#8c2f24'); p.box(.28, .03, .035, 0, 1.15, .775, DARK); },
  tino(p) {
    const C = '#c9783a'; p.lat([[0, .45], [.5, .5], [.86, .72], [.88, .8], [.88, 2.2], [.86, 2.25], [.6, 2.58], [.24, 2.78], [.16, 2.9], [.16, 3.15], [0, 3.15]], 0, 0, 0, C, sh, 40); for (const y of [.86, 1.5, 2.16]) p.tor(.885, .018, 0, y, 0, '#8a4a20', { ...sh, rx: HX });
    for (const a of [.78, 2.35, 3.92, 5.5]) { p.cyl(.05, .05, .7, Math.cos(a) * .62, .35, Math.sin(a) * .62, IRON, sh); p.cyl(.1, .1, .03, Math.cos(a) * .62, .015, Math.sin(a) * .62, IRON, sh); }
    p.cyl(.25, .25, .07, 0, 1.55, .86, STEEL, { ...sh, rx: HX }, 28); p.cyl(.18, .18, .03, 0, 1.55, .905, '#f2a01c', { m: 'lamp', rx: HX }, 24); for (let i = 0; i < 8; i++) screw(p, Math.cos(i * .785) * .215, 1.55 + Math.sin(i * .785) * .215, .9);
    p.cyl(.11, .11, .05, .42, 2, .8, '#f4ead0', { rx: HX, ry: .4 }); p.box(.015, .08, .02, .43, 2.02, .835, '#c8372a'); p.cyl(.04, .04, 1.5, -.7, 1.1, .6, STEEL, sh); p.tor(.09, .02, -.7, 1.2, .68, '#c8372a', gl);
  },
  scaffale(p, r) {
    for (const x of [-1.15, 1.15]) { for (const z of [-.4, .4]) p.rbox(.09, 2.8, .07, .01, x, 1.4, z, '#1f5f8a', gl); for (let i = 0; i < 4; i++) p.box(.03, .04, .86, x, .5 + i * .6, 0, '#1f5f8a', { ...gl, rx: i % 2 ? .6 : -.6 }); }
    for (const y of [.15, 1.05, 1.95]) { for (const z of [-.4, .4]) p.rbox(2.3, .1, .05, .01, 0, y, z, '#e06b1f', gl); p.box(2.3, .02, .86, 0, y + .05, 0, '#8d8578');
      for (const x of [-.75, 0, .75]) if (r() < .8) { const k = r(); if (k < .35) cask(p, .27, .62, x, y + .06, 0, '#8a5529'); else if (k < .7) { carton(p, x, y + .06, 0, .62, .3 + r() * .3, .6, ['#b08a55', '#9b7545', '#c6a672'][r() * 3 | 0]); } else { crate(p, x, y + .06, 0, .6, .32, .5, ['#c8372a', '#1f6f9c', '#e2ad2b'][r() * 3 | 0]); for (let i = 0; i < 6; i++) bottle(p, x - .2 + (i % 3) * .2, y + .2, i < 3 ? -.1 : .12, BROWNGLASS, .8); } } }
  },
  casse(p, r) { const C = ['#c8372a', '#1f6f9c', '#e2ad2b']; [[-.36, -.36, 0], [.36, -.36, 0], [-.36, .36, 0], [.36, .36, 0], [-.34, -.3, 1], [.36, .2, 1]].forEach(([x, z, y], i) => crate(p, x, y * .5, z, .66, .48, .66, C[(i + (r() * 3 | 0)) % 3])); carton(p, -.32, 1, -.3, .6, .42, .6, '#b08a55', .2); for (let i = 0; i < 4; i++) bottle(p, .2 + (i % 2) * .3, .96, .05 + (i >> 1) * .3, BROWNGLASS, 1); },
  pallet(p, r) { for (let i = 0; i < 6; i++) p.box(.18, .03, 1.35, -.58 + i * .232, .145, 0, PALE); for (const z of [-.6, 0, .6]) p.box(1.35, .11, .1, 0, .07, z, '#8a6236'); for (const [x, z, a] of [[-.33, -.33, .1], [.33, .33, -.2], [.33, -.33, .05], [-.33, .34, .3]]) { p.rbox(.6, .26, .58, .12, x, .29, z, '#d8c9a0', { ry: a }); p.box(.26, .02, .2, x, .425, z, '#7d9a3a', { ry: a }); } if (r() < .5) p.rbox(.6, .26, .58, .12, 0, .5, 0, '#cdbd92', { ry: .4 }); },
  cucina(p) { p.rbox(2, .84, .68, .02, 0, .48, 0, STEEL, sh); p.box(1.94, .1, .6, 0, .05, 0, '#1d1d1f'); p.rbox(2.04, .05, .76, .015, 0, .93, .01, '#e3e8ea', sh); p.rbox(.95, .02, .55, .01, -.5, .965, 0, '#17181a', gl); for (const x of [-.72, -.28]) for (const z of [-.13, .13]) { p.tor(.09, .012, x, .98, z, '#444', { rx: HX }); p.tor(.05, .008, x, .985, z, '#ff6a1e', { ...gw, rx: HX }); } p.lat([[0, 0], [.17, 0], [.18, .2], [.19, .21], [0, .21]], -.72, .98, -.12, '#b8432b', gl); p.sph(.03, -.72, 1.22, -.12, '#1a1210', gl, 8); p.rbox(.62, .5, .02, .02, -.5, .5, .345, '#22262a', gl); p.cyl(.012, .012, .5, -.5, .8, .37, STEEL, { ...sh, rz: HX }); p.rbox(.6, .03, .4, .01, .5, .962, 0, '#9aa4a8', sh); p.tor(.1, .016, .5, 1.12, -.2, STEEL, { ...sh, ry: HX }, Math.PI); },
  frigo(p) { p.rbox(.95, 2.1, .74, .05, 0, 1.05, -.03, '#a8322b', gl); p.rbox(.82, 1.5, .04, .02, 0, 1.2, .35, '#dff3ee', { m: 'glass' }); p.rbox(.8, 1.46, .02, .01, 0, 1.2, .3, '#cfe9e4', { m: 'lamp', paint: () => '#5f8f8c' }); for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) bottle(p, -.31 + i * .125, .52 + s * .36, .32, i % 3 ? BROWNGLASS : '#1c5a36', .82); p.rbox(.04, .6, .05, .015, .42, 1.2, .4, STEEL, sh); p.box(.7, .1, .01, 0, 2.02, .35, FOAM, { m: 'lamp' }); },
  wc(p) { p.lat([[0, 0], [.16, 0], [.13, .15], [.22, .36], [.24, .4], [.2, .42], [.16, .3], [0, .24]], 0, 0, .1, '#f1ede2', gl); p.tor(.19, .035, 0, .43, .1, '#8a5529', { ...gl, rx: HX }); p.rbox(.46, .36, .18, .04, 0, .66, -.24, '#f1ede2', gl); p.cyl(.03, .03, .02, 0, .85, -.24, BRASS, sh); },
  scrivania(p) { p.rbox(1.7, .06, .8, .015, 0, .77, 0, '#6b3518', gl); for (const x of [-.6, .6]) { p.rbox(.42, .72, .7, .015, x, .38, 0, '#4d2814'); for (let i = 0; i < 3; i++) { p.rbox(.36, .19, .02, .008, x, .18 + i * .22, .355, '#6b3518'); p.sph(.018, x, .18 + i * .22, .375, BRASS, sh, 8); } } p.box(.3, .015, .4, .1, .808, .05, '#efe7d0', { ry: .3 }); p.box(.28, .015, .38, .16, .815, .02, '#e2d8bb', { ry: -.1 }); p.lat([[0, 0], [.1, 0], [.11, .02], [.02, .04], [.015, .3], [0, .3]], -.5, .8, 0, BRASS, sh); p.lat([[.05, .12], [.15, 0]], -.5, 1.06, 0, '#1f7a4d', { m: 'gloss' }); p.sph(.05, -.5, 1.09, 0, '#ffd88a', gw, 10); mug(p, .55, .8, .15, .9); },
  divano(p) { p.rbox(2.05, .24, .86, .08, 0, .22, 0, '#5e1c1f', gl); p.rbox(2.05, .62, .26, .1, 0, .6, -.32, LEATHER, gl); for (let i = -3; i <= 3; i++) for (const y of [.5, .7]) p.sph(.018, i * .27, y, -.185, BRASS, sh, 6); for (const x of [-.94, .94]) p.rbox(.22, .52, .88, .1, x, .36, 0, LEATHER, gl); for (const x of [-.4, .4]) p.rbox(.78, .18, .64, .07, x, .41, .07, '#a03535', gl); for (const x of [-.9, .9]) for (const z of [-.35, .35]) p.cyl(.035, .025, .1, x, .05, z, DARK); },
  jukebox(p) { p.rbox(1, 1.2, .62, .08, 0, .6, 0, '#5b1f16', gl); p.cyl(.5, .5, .62, 0, 1.2, 0, '#6d2417', { ...gl, rx: HX }, 40); p.tor(.42, .03, 0, 1.2, .32, '#ff8a2a', gw, Math.PI); p.tor(.35, .018, 0, 1.2, .325, '#38e0c8', gw, Math.PI); for (const s of [-1, 1]) { p.cap(.03, .9, s * .42, .7, .32, '#ff8a2a', gw); p.cap(.018, .9, s * .35, .7, .325, '#38e0c8', gw); } p.rbox(.56, .36, .02, .01, 0, 1.2, .32, '#1a0f0c', gl); p.cyl(.15, .15, .02, 0, 1.22, .335, '#0d0d10', { ...gl, rx: HX }, 28); p.cyl(.05, .05, .024, 0, 1.22, .337, '#e2ad2b', { rx: HX }); p.rbox(.56, .12, .03, .01, 0, .92, .32, '#ffd98a', { m: 'lamp' }); for (let i = -3; i <= 3; i++) p.rbox(.045, .56, .02, .008, i * .085, .48, .32, BRASS, sh); },
  slot(p, r) { const c = ['#a3202e', '#223f8c', '#1f7a4d'][r() * 3 | 0]; p.rbox(.8, 1.75, .6, .06, 0, .88, -.02, c, gl); p.rbox(.86, .3, .66, .08, 0, 1.72, 0, c, gl); p.rbox(.66, .18, .02, .01, 0, 1.72, .335, '#ffc43a', gw); p.rbox(.64, .42, .02, .01, 0, 1.28, .285, '#120d10', gl); ['#ff4a3d', '#ffc43a', '#38e0a0'].forEach((q, i) => { p.rbox(.17, .32, .02, .01, -.2 + i * .2, 1.28, .295, '#f7ecd0', { m: 'lamp' }); p.sph(.05, -.2 + i * .2, 1.28, .305, q, { ...gw, sz: .2 }, 12); }); p.rbox(.7, .06, .28, .02, 0, .96, .36, STEEL, sh); for (const x of [-.2, 0, .2]) p.cyl(.035, .035, .02, x, 1, .38, '#ff4a3d', gw); p.cyl(.02, .02, .42, .45, 1.2, .1, STEEL, sh); p.sph(.055, .45, 1.43, .1, '#d8281c', gl, 14); p.rbox(.5, .14, .06, .02, 0, .3, .3, '#1a1210'); },
};
export const furnitureInto = (p, kind, rnd) => F[kind](p, rnd);

// ------------------------------------------------------------------- oggetti da rubare
const I = {
  boccale: (p) => mug(p, 0, 0, 0, 1.45),
  bottiglia: (p) => bottle(p, 0, 0, 0, '#7a3d10', 1.5, '#f2b52a'),
  liquore: (p) => { p.rbox(.22, .24, .13, .03, 0, .13, 0, '#e8f2ee', { m: 'glass' }); p.rbox(.19, .17, .1, .02, 0, .11, 0, '#d8661a', { m: 'liquid' }); p.cyl(.035, .05, .08, 0, .29, 0, '#e8f2ee', { m: 'glass' }); p.sph(.05, 0, .37, 0, BRASS, sh, 14); p.rbox(.13, .09, .135, .01, 0, .13, 0, '#f1dfb0'); p.box(.09, .015, .14, 0, .14, 0, '#8c2f24'); },
  cassa: (p) => { crate(p, 0, 0, 0, .62, .34, .46, '#c8372a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bottle(p, -.21 + i * .14, .13, -.13 + j * .13, BROWNGLASS, 1.05); },
  carrello: (p) => { // davanti è -z, il manico è dietro
    p.rbox(.74, .07, 1.2, .025, 0, .42, 0, '#e2a11c', gl); p.box(.62, .012, 1.06, 0, .46, 0, '#4a3524'); for (let i = 0; i < 6; i++) p.box(.6, .016, .02, 0, .465, -.45 + i * .18, '#2e2118');
    for (const s of [-1, 1]) { p.cap(.02, 1.08, s * .36, .62, 0, STEEL, { ...sh, rx: HX }); for (const z of [-.54, 0, .54]) p.cyl(.014, .014, .2, s * .36, .53, z, STEEL, sh, 8); p.cap(.025, .62, s * .32, .76, .62, STEEL, { ...sh, rx: .16 }); for (const z of [-.42, .42]) { p.cyl(.15, .15, .07, s * .3, .15, z, '#16171b', { rz: HX }, 24); p.cyl(.08, .08, .08, s * .3, .15, z, '#e2482d', { ...gl, rz: HX }, 16); p.box(.03, .24, .08, s * .25, .28, z, STEEL, sh); } }
    p.cap(.03, .6, 0, 1.1, .67, '#e2482d', { ...gl, rz: HX }); p.cap(.02, .66, 0, .62, -.57, STEEL, { ...sh, rz: HX }); },
  estintore: (p) => { p.lat([[0, 0], [.13, 0], [.15, .03], [.15, .42], [.11, .52], [.05, .56], [0, .56]], 0, .02, 0, '#e02a1c', gl, 30); p.lat([[.152, .16], [.152, .34]], 0, .02, 0, FOAM, gl, 30); p.cyl(.045, .05, .07, 0, .6, 0, BRASS, sh); p.rbox(.05, .03, .2, .01, 0, .66, .03, '#17181c', gl); p.rbox(.04, .025, .19, .01, 0, .71, .04, '#17181c', { ...gl, rx: -.2 }); p.cyl(.035, .035, .02, .05, .61, 0, '#dfe8e4', { ...gl, rz: HX }, 14); p.tor(.14, .02, 0, .5, -.1, '#17181c', { ...gl, ry: HX }, 3.4); p.lat([[.02, 0], [.055, -.16]], 0, .4, -.24, '#17181c', gl, 16); },
  fusto: (p) => { p.lat([[0, .05], [.27, .05], [.33, .1], [.34, .2], [.325, .22], [.34, .25], [.34, .5], [.325, .53], [.34, .55], [.33, .64], [.27, .69], [0, .69]], 0, 0, 0, STEEL, sh, 36); for (const y of [.035, .74]) p.tor(.29, .03, 0, y, 0, '#aab3b8', { ...sh, rx: HX }); for (let i = 0; i < 4; i++) p.box(.09, .1, .02, Math.cos(i * 1.57) * .29, .71, Math.sin(i * 1.57) * .29, '#aab3b8', { ...sh, ry: -i * 1.57 + HX }); p.lat([[.343, .29], [.343, .46]], 0, 0, 0, '#f2a81d', gl, 36); p.cyl(.07, .07, .05, 0, .71, 0, BRASS, sh); p.cyl(.03, .03, .04, 0, .75, 0, '#c8372a', gl); },
  registratore: (p) => { p.rbox(.6, .2, .5, .03, 0, .1, 0, '#5b2f18', gl); p.rbox(.52, .02, .02, .008, 0, .1, .255, BRASS, sh); p.rbox(.54, .3, .34, .05, 0, .34, -.05, BRASS, { ...sh, rx: -.25 }); p.rbox(.46, .15, .08, .02, 0, .58, -.16, '#1b130e', gl); p.rbox(.38, .09, .02, .005, 0, .585, -.12, '#ffcf5a', { m: 'lamp' }); for (let i = 0; i < 12; i++) p.cyl(.024, .024, .05, -.18 + (i % 4) * .12, .31 + (i / 4 | 0) * .075, .135 - (i / 4 | 0) * .022, i % 4 === 3 ? '#c8372a' : FOAM, { ...gl, rx: 1.3 }, 12); },
  insegna: (p) => { p.rbox(1, .6, .07, .03, 0, .34, 0, '#15121c', gl); p.tor(.12, .016, -.24, .36, .06, '#ffb52e', { ...gw, rz: -HX }, Math.PI); for (const x of [-.34, -.24]) p.cap(.013, .22, x, .34, .06, '#ffb52e', gw); p.cap(.013, .1, -.29, .22, .06, '#ffb52e', { ...gw, rz: HX }); for (let i = 0; i < 3; i++) p.tor(.04, .013, -.345 + i * .055, .48, .06, '#fff', gw); ['#ff3f6c', '#ff3f6c', '#38d8ff'].forEach((c, i) => p.cap(.016, .3, .19, .48 - i * .13, .06, c, { ...gw, rz: HX })); },
  trofeo: (p) => { p.rbox(.22, .12, .22, .015, 0, .06, 0, '#1a1210', gl); p.box(.14, .05, .225, 0, .06, 0, BRASS, sh); p.lat([[0, .12], [.07, .12], [.03, .17], [.03, .22], [.08, .27], [.15, .38], [.17, .46], [.155, .46], [.12, .36], [0, .3]], 0, 0, 0, '#f0b32e', sh); for (const s of [-1, 1]) p.tor(.06, .013, s * .165, .38, 0, '#f0b32e', sh); },
  gramofono: (p) => { p.rbox(.48, .2, .48, .02, 0, .1, 0, '#6b3518', gl); p.cyl(.2, .2, .015, 0, .21, 0, '#0d0d10', gl, 32); p.cyl(.06, .06, .018, 0, .212, 0, '#c8372a'); p.cyl(.018, .018, .32, -.18, .36, -.18, BRASS, sh); p.lat([[.02, 0], [.035, .12], [.08, .25], [.2, .37], [.33, .42], [.32, .43], [.19, .39], [.07, .27], [.02, .14]], -.14, .45, -.14, '#e0a838', { ...sh, rz: -.75, rx: .5 }, 30); p.cyl(.01, .01, .14, .3, .1, 0, BRASS, { ...sh, rz: HX }); },
  spillatore: (p) => { p.lat([[0, 0], [.2, 0], [.21, .03], [.09, .08], [0, .08]], 0, 0, 0, STEEL, sh); p.cyl(.06, .08, .5, 0, .32, 0, BRASS, sh); p.cap(.07, .44, 0, .62, 0, BRASS, { ...sh, rz: HX }); ['#c8372a', '#f0dfb4', '#1f7a4d'].forEach((c, i) => { const x = -.18 + i * .18; p.cyl(.018, .018, .1, x, .6, .08, STEEL, { ...sh, rx: 1.2 }); p.cyl(.014, .014, .09, x, .54, .125, STEEL, sh); p.cap(.028, .15, x, .8, .02, c, gl); }); },
  flipper: (p) => { for (const x of [-.27, .27]) for (const z of [-.5, .55]) p.cyl(.025, .02, .5, x, .25, z, STEEL, sh); p.rbox(.7, .22, 1.3, .03, 0, .62, .05, '#1a2150', { ...gl, rx: .07 }); p.box(.72, .05, 1.2, 0, .6, .05, '#ff3f6c', { rx: .07 }); p.box(.58, .015, 1.12, 0, .735, .07, '#1f2f78', { rx: .07 }); p.rbox(.62, .02, 1.16, .008, 0, .79, .06, '#dff6ff', { m: 'glass', rx: .07 }); [['#ff3f6c', -.14, -.2], ['#ffc43a', .14, -.2], ['#38d8ff', 0, 0]].forEach(([c, x, z]) => { p.cyl(.06, .06, .04, x, .765 - z * .07, z, '#f7ecd0', gl); p.tor(.055, .012, x, .79 - z * .07, z, c, { ...gw, rx: HX }); }); for (const s of [-1, 1]) p.cap(.018, .1, s * .09, .72, .48, '#ff3f6c', { ...gl, rz: HX, ry: s * .5 }); p.rbox(.72, .62, .18, .03, 0, 1.1, -.54, '#1a2150', gl); p.rbox(.6, .46, .02, .01, 0, 1.12, -.445, '#6a2a9a', { m: 'lamp' }); p.sph(.12, 0, 1.12, -.44, '#ffc43a', { ...gw, sz: .1 }); for (const s of [-1, 1]) p.box(.03, .4, .01, s * .24, 1.12, -.43, '#38d8ff', gw); },
  alambicco: (p) => { const C = '#cf7a38'; p.lat([[0, .1], [.3, .12], [.46, .3], [.48, .5], [.38, .78], [.2, .92], [.12, 1.05], [.1, 1.3], [.13, 1.36], [0, 1.42]], 0, 0, 0, C, sh, 36); p.cyl(.32, .38, .12, 0, .06, 0, IRON, sh); p.tor(.475, .014, 0, .45, 0, '#8a4a20', { ...sh, rx: HX }); p.cyl(.035, .06, .56, .28, 1.32, 0, C, { ...sh, rz: 1.25 }); for (let i = 0; i < 5; i++) p.tor(.09, .022, .55, .5 + i * .13, 0, C, { ...sh, rx: HX }); p.cyl(.13, .1, .32, .55, .3, 0, '#e8f2ee', { m: 'glass' }); p.cyl(.1, .09, .18, .55, .24, 0, '#f4a21a', { m: 'liquid' }); p.cyl(.08, .08, .03, 0, .6, .45, '#f4ead0', { rx: HX }); },
  peluche: (p, c) => { const B = '#a9713f'; p.sph(.2, 0, .2, 0, B); p.sph(.14, 0, .45, 0, B); p.sph(.13, 0, .19, .085, '#e3c08e'); p.sph(.065, 0, .42, .11, '#e3c08e'); p.sph(.02, 0, .44, .17, '#160e0b', gl, 8); for (const s of [-1, 1]) { p.sph(.055, s * .11, .56, 0, B); p.cap(.055, .08, s * .19, .25, .05, B, { rz: s * .8 }); p.sph(.075, s * .13, .07, .13, B); p.sph(.018, s * .05, .48, .125, '#160e0b', gl, 8); } p.cyl(.1, .11, .06, 0, .58, 0, c); p.rbox(.1, .07, .02, .01, 0, .26, .2, '#c8372a'); },
};
const protos = new Map();
export function itemModel(kind, color = '#fff') {
  const k = kind + color; if (!protos.has(k)) { const p = new Parts(MAT); I[kind](p, color); protos.set(k, p.group()); }
  return protos.get(k).clone();
}

// ------------------------------------------------------------------- furgone
export function makeTruck() {
  const root = new THREE.Group(), p = new Parts(), R = '#d23a22', C = '#f6e3b4', K = '#15171c';
  p.rbox(3.9, .16, 7.4, .04, 0, .3, 1.1, K); p.box(3.46, .06, 5, 0, .1, 0, '#6b4a2c'); for (let i = 0; i < 9; i++) p.box(3.4, .012, .04, 0, .136, -2.2 + i * .55, '#3a2616');
  for (const s of [-1, 1]) {
    p.rbox(.13, 2.45, 5.2, .04, s * 1.83, 1.55, 0, R, gl); p.box(.02, .34, 5.1, s * 1.9, .72, 0, C, gl); p.box(.02, .06, 5.1, s * 1.905, .95, 0, '#e2a11c', gl);
    for (let i = 0; i < 5; i++) { p.rbox(.05, .16, 4.9, .01, s * 1.745, .55 + i * .42, 0, '#a5723f'); } for (const z of [-1.4, .4]) p.box(.04, 2.2, .07, s * 1.71, 1.4, z, STEEL, sh);
    p.box(.03, .03, 5, s * 1.72, 2.62, 0, '#ffc86a', gw);
    for (const z of [-1.75, 4]) { p.cyl(.54, .54, .36, s * 1.78, .54, z, '#101114', { rz: HX }, 32); p.cyl(.33, .33, .38, s * 1.79, .54, z, STEEL, { ...sh, rz: HX }, 24); p.cyl(.12, .14, .42, s * 1.79, .54, z, R, { ...gl, rz: HX }); for (let i = 0; i < 6; i++) p.cyl(.03, .03, .4, s * 1.79, .54 + Math.cos(i * 1.047) * .22, z + Math.sin(i * 1.047) * .22, K, { rz: HX }, 8); p.tor(.62, .07, s * 1.8, .56, z, K, { ry: HX }, Math.PI); }
    p.rbox(.16, .34, .06, .02, s * 1.72, 1, -2.62, '#ff2a1c', gw); p.rbox(.16, .16, .06, .02, s * 1.72, 1.28, -2.62, '#ffa01c', gw);
    p.sph(.2, s * 1.15, 1.02, 4.98, '#fff0c0', { ...gw, sz: .3 }); p.tor(.21, .035, s * 1.15, 1.02, 5, STEEL, sh); p.rbox(.2, .09, .05, .02, s * 1.5, .72, 5.02, '#ffa01c', gw);
    p.rbox(.06, .34, .2, .02, s * 2.02, 1.95, 4.45, K, gl); p.cyl(.02, .02, .3, s * 1.88, 1.95, 4.45, K, { rz: HX }); p.rbox(.04, .06, .22, .01, s * 1.8, 1.35, 3.6, STEEL, sh); p.rbox(.02, .62, .95, .02, s * 1.735, 1.95, 3.75, '#7fb4c4', { m: 'glass' });
  }
  p.rbox(3.8, .13, 5.2, .04, 0, 2.78, 0, R, gl); p.rbox(3.6, 2.5, .1, .02, 0, 1.45, 2.55, '#8a5a30'); p.rbox(3.76, .14, .1, .03, 0, 2.7, -2.58, C, gl);
  p.rbox(3.5, 1.05, 2.2, .18, 0, .98, 3.85, R, gl); p.rbox(3.4, 1.15, 1.75, .28, 0, 1.95, 3.6, C, gl); p.rbox(2.9, .72, .05, .05, 0, 2, 4.47, '#8cc2d2', { ...gl, rx: -.05 }); p.rbox(1.5, .42, .06, .04, 0, 1.02, 4.95, K, gl); for (let i = 0; i < 5; i++) p.rbox(1.4, .03, .05, .01, 0, .87 + i * .075, 4.98, STEEL, sh); p.rbox(3.6, .2, .16, .05, 0, .55, 5, STEEL, sh);
  p.rbox(3.2, .06, 1.1, .02, 0, .06, -3.05, STEEL, { ...sh, rx: .1 }); for (let i = 0; i < 5; i++) p.box(3, .02, .04, 0, .1 + i * .01, -3.45 + i * .2, '#e2ad2b', { rx: .1 });
  p.cyl(.05, .05, .9, 1.55, 2.9, 2.75, STEEL, sh); p.cap(.05, .5, -.4, 2.68, 3.5, BRASS, { ...sh, rx: HX }); p.lat([[.04, 0], [.05, .1], [.13, .2]], -.4, 2.68, 3.78, BRASS, { ...sh, rx: HX });
  cask(p, .36, .85, 0, 2.84, .4, '#a8652c'); cask(p, .36, .85, .85, 2.84, .2, '#8a5228'); crate(p, -.9, 2.84, .3, .8, .5, .6, '#1f6f9c');
  root.add(p.group());
  const side = label(1024, 420, (g, w, h) => { g.fillStyle = '#f6e3b4'; g.font = '172px "Bowlby One", Impact, sans-serif'; fit(g, 'BEER BEAR', w / 2, 168, 960, 172); g.fillStyle = '#ffc43a'; fit(g, 'Traslochi notturni', w / 2, 330, 800, 84, '700 "Barlow Condensed", sans-serif'.replace('700 ', '')); }, 'truckside');
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.7), new THREE.MeshStandardMaterial({ map: side, transparent: true, roughness: .4 })); m.position.set(s * 1.905, 1.85, 0); m.rotation.y = s * HX; root.add(m); }
  // schermo della quota, in fondo al cassone
  const c = document.createElement('canvas'); c.width = 640; c.height = 260; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .93), new THREE.MeshBasicMaterial({ map: tex })); scr.material.color.setScalar(1.35); scr.position.set(0, 2.05, 2.48); scr.rotation.y = Math.PI; root.add(scr);
  let last = ''; const g = c.getContext('2d');
  return { root, screen(l, lq, m, mq) {
    const k = [l, lq, m, mq].join(); if (k === last) return; last = k; g.fillStyle = '#07120d'; g.fillRect(0, 0, 640, 260);
    [['BIRRA', l, lq, ' l', '#ffb52e'], ['INCASSO', m, mq, ' €', '#7dffb0']].forEach(([t, a, b, u, col], i) => { const y = 14 + i * 122; g.fillStyle = col; g.font = '600 38px "Barlow Condensed", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(t, 24, y); g.textAlign = 'right'; g.font = '600 54px "Barlow Condensed", sans-serif'; g.fillText(a >= b ? 'FATTO' : `${a} / ${b}${u}`, 616, y - 8); g.globalAlpha = .22; g.fillRect(24, y + 58, 592, 30); g.globalAlpha = 1; g.fillRect(24, y + 58, 592 * Math.min(1, a / b), 30); });
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 260; y += 4) g.fillRect(0, y, 640, 1.5); tex.needsUpdate = true;
  } };
}
export { neon };
