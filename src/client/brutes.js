/** Mostri con un corpo vero: ossa, ginocchia e mandibola. Se i corpi non sono arrivati restano quelli di characters.js. */
import * as THREE from 'three';
import { bodyOf, wearBody } from './bodies.js';
import { model, has } from './models.js';
import { Parts, MATC } from './parts.js';
import { joint } from './characters.js';
import { BOSS } from './bosses.js';
const gl = { m: 'gloss' }, sh = { m: 'shiny' }, gw = { m: 'glow' }, HX = Math.PI / 2;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), up = (x) => Math.max(0, x);
const TREE = { torso: 'body', head: 'torso', jaw: 'head', aL: 'torso', fL: 'aL', aR: 'torso', fR: 'aR', lL: 'body', kL: 'lL', lR: 'body', kR: 'lR', spine: 'body' };
/** Costruisce lo scheletro di `name` dentro `body` e ci mette addosso il corpo. */
export function rig(body, name, opt, tree = TREE) {
  const b = bodyOf(name), J = { body }; b.j.forEach((n, i) => { if (n === 'body') return; const par = b.j.includes(tree[n]) ? tree[n] : 'body', q = par === 'body' ? [0, 0, 0] : b.at[par]; J[n] = new THREE.Group(); J[n].position.set(...b.piv[i].map((v, a) => v - q[a])); J[par].add(J[n]); });
  J.skin = wearBody(body, name, J, opt); J.b = b; return J;
}
const inHand = (J, s) => J.b.grip[s].map((v, i) => v - J.b.at['f' + s][i]);
const eyeOf = (b) => b.prims.filter(p => p.m === 'eye' || p.m === 'orb').map(p => p.lo.map((v, i) => v + p.s[i] / 2)).sort((a, c) => a[0] - c[0]);
/** Passo vero: l'anca oscilla, il ginocchio si piega quando la gamba torna avanti. */
export function stride(J, ph, amp, knee, rest = 0) {
  for (const [s, o] of [['L', 0], ['R', Math.PI]]) { J['l' + s].rotation.x = Math.sin(ph + o) * amp + rest * .5; J['k' + s].rotation.x = -up(Math.cos(ph + o)) * knee - rest; }
}
function mastro(body) {
  const J = rig(body, 'mastro', { len: .1, dens: 92 }), { torso, head, jaw, aL, fL, aR, fR } = J, E = eyeOf(J.b), h = J.b.at.head;
  joint(head, 0, 0, 0, { solid: p => { for (const e of E) p.sph(.0055, e[0] - h[0], e[1] - h[1], e[2] - h[2] - .021, '#ffcf8a', gw, 8); } });
  joint(fR, ...inHand(J, 'R'), { solid: p => { p.cap(.02, 1.0, 0, 0, -.32, '#2e2013', { rx: HX }); if (has('botte')) p.put('botte', 0, .17, -.86, { s: .36, rx: Math.PI }); else p.lat([[0, -.3], [.19, -.3], [.24, 0], [.19, .3], [0, .3]], 0, 0, -.85, '#4b2c16', {}, 26); } });
  let ph = 0, slam = 0; const k = { r: 0, h: 0, g: 0, m: 0 };
  return { slam() { slam = .5; }, update(dt, s, t) {
    k.m = damp(k.m, s.mv ? 1 : 0, 9, dt); if (s.mv) ph += dt * (s.h ? 9.5 : 4.6); const q = Math.sin(ph) * k.m, run = s.h ? 1 : 0; k.h = damp(k.h, run, 6, dt); k.r = damp(k.r, s.w ? 1 : 0, 11, dt); k.g = damp(k.g, s.gb ? 1 : 0, 14, dt); slam = up(slam - dt); const br = Math.sin(t * (1.5 + k.h * 2)), drop = slam > .2 ? 1 : slam / .2;
    stride(J, ph, (.36 + k.h * .28) * k.m, (.55 + k.h * .5) * k.m, .1 + k.h * .22 + drop * (slam > 0 ? .35 : 0)); J.lR.rotation.x *= .72; // zoppica
    body.position.y = (Math.abs(Math.cos(ph)) - .5) * .05 * k.m - .012 - k.h * .035 - (slam > 0 ? drop * .07 : 0); body.rotation.z = q * .06; body.rotation.y = q * -.07;
    torso.scale.set(1 + br * .008, 1, 1 + br * .016); torso.rotation.set(-.12 - k.h * .3 + k.r * .42 - (slam > 0 ? drop * .85 : 0) + k.g * .2, q * .16, q * -.05 + (s.st ? Math.sin(t * 8) * .12 : 0));
    head.rotation.set(.1 + k.h * .28 + (slam > 0 ? drop * .45 : 0) + Math.sin(t * 11) * .012, (1 - k.h) * (1 - k.g) * Math.sin(t * .9) * .75, Math.sin(t * 1.4) * .1 + (s.st ? Math.sin(t * 16) * .35 : 0) + k.g * Math.sin(t * 9) * .08);
    aL.rotation.set(-q * .5 + k.h * 1.05, 0, -.14); fL.rotation.set(.35 + k.h * .55 + Math.sin(t * 1.7) * .05, 0, 0); aR.rotation.set(Math.max(-.2, .22 + q * .18 + k.h * .4 + k.r * 2.75 - (slam > 0 ? drop * .75 : 0)), 0, .1 - k.r * .12); fR.rotation.set(.32 + k.r * .75 - (slam > 0 ? drop * .35 : 0), 0, 0);
    if (k.g > .02) { aL.rotation.x += (1.9 + Math.sin(t * 22) * .04 - aL.rotation.x) * k.g; aL.rotation.z += (.3 - aL.rotation.z) * k.g; fL.rotation.x *= 1 - k.g * .8; }
    jaw.rotation.x = damp(jaw.rotation.x, s.gb || s.w ? .62 : s.h ? .34 + Math.sin(t * 13) * .14 : .05 + up(Math.sin(t * 2.2)) * .07, 12, dt);
  } };
}
function buttafuori(body) {
  const J = rig(body, 'buttafuori', { len: .05, dens: 88 }), { torso, head, aL, fL, aR, fR } = J, T = J.b.at.torso, H = J.b.at.head, w = '#8d8676';
  joint(torso, 0, 0, 0, { solid: p => { const y = H[1] - T[1]; p.cyl(.035, .05, .07, 0, y - .11, -.27, '#4d0d0b', {}, 10); p.lat([[0, 0], [.055, .06], [.035, .42], [0, .42]], 0, y - .6, -.335, '#4d0d0b', { sz: .3, rx: .12 }, 12); } });
  const jw = joint(head, 0, .0, -.05, { solid: p => { for (const s of [-1, 1]) p.lat([[.026, 0], [.024, .08], [.012, .17], [.001, .22]], s * .085, -.03, -.36, w, { ...gl, rz: s * -.45, rx: .1 }, 12); } });
  joint(head, 0, .06, 0, { solid: p => { p.cyl(.088, .098, .045, 0, .015, -.545, '#20110d', { m: 'skin', rx: HX + .1 }, 24); for (const s of [-1, 1]) { p.sph(.018, s * .035, .02, -.566, '#0b0403', { ...gl, sy: 1.4 }, 10); p.sph(.034, s * .127, .185, -.232, '#0a0404', { m: 'eye' }, 16); p.sph(.009, s * .143, .192, -.262, '#ff7a3a', gw, 8); p.cap(.022, .07, s * .118, .232, -.235, '#1d130e', { rz: HX - s * .5, ry: s * .5 }); } p.tor(.02, .006, .19, .02, -.02, '#c9d0d2', { ...sh, ry: HX }); p.cap(.006, .2, .2, -.1, .04, '#0c0d10', gl); } });
  let ph = 0; const k = { h: 0, w: 0, d: 0, p: 0, l: 0, m: 0 };
  return { update(dt, s, t) {
    k.m = damp(k.m, s.mv ? 1 : 0, 9, dt); if (s.mv) ph += dt * (s.h ? 11 : 5.5); const q = Math.sin(ph) * k.m; k.h = damp(k.h, s.h ? 1 : 0, 7, dt); k.w = damp(k.w, s.w ? 1 : 0, 14, dt); k.d = damp(k.d, s.d ? 1 : 0, 7, dt); k.p = damp(k.p, s.gb === 'porta' ? 1 : 0, 10, dt); k.l = damp(k.l, s.gb === 'lancia' ? 1 : 0, 9, dt); const b = Math.sin(t * 6.5), D = k.d, br = Math.sin(t * 2.1);
    stride(J, ph, (.42 + k.h * .28) * k.m, (.6 + k.h * .6) * k.m, .06 + k.h * .2 + D * .15 + k.w * .25); J.lL.rotation.x += up(b) * .5 * D; J.kL.rotation.x -= up(b) * .8 * D; J.lR.rotation.x += up(-b) * .5 * D; J.kR.rotation.x -= up(-b) * .8 * D;
    body.position.y = (Math.abs(Math.cos(ph)) - .5) * .05 * k.m - k.h * .03 - k.w * .05 + Math.abs(b) * .06 * D; body.rotation.z = q * .04 + b * .1 * D; body.rotation.y = q * -.08;
    torso.scale.set(1 + br * .007, 1, 1 + br * .014); torso.rotation.set(-k.h * .28 + k.w * .32, q * .18 + b * .3 * D, s.st ? Math.sin(t * 7) * .1 : 0); head.rotation.set(k.h * .2 + Math.abs(b) * .25 * D, (1 - k.h) * (1 - D) * Math.sin(t * .8) * .65, b * -.2 * D + (s.st ? Math.sin(t * 15) * .3 : 0)); jw.rotation.x = (s.h ? .1 : 0) * Math.sin(t * 14);
    const fold = (1 - k.h) * (1 - D) * (1 - k.m * .75) * (1 - k.p) * (1 - k.l); // a riposo tiene le mani giunte davanti
    aL.rotation.set(fold * .42 + k.h * (.5 - q * .8) + k.w * 1.3 - q * .5 * (1 - k.h) + D * .9, 0, -.06 + fold * .1 - b * .5 * D - k.w * .4); aR.rotation.set(fold * .42 + k.h * (.5 + q * .8) + k.w * 1.3 + q * .5 * (1 - k.h) + D * .9, 0, .06 - fold * .1 - b * .5 * D + k.w * .4);
    fL.rotation.set(fold * .5 + k.h * 1.1 + D + .15 + k.w * .3, 0, fold * .85); fR.rotation.set(fold * .5 + k.h * 1.1 + D + .15 + k.w * .3, 0, -fold * .85);
    if (k.p > .02) { torso.rotation.x += (-.42 - torso.rotation.x) * k.p; torso.rotation.y += (-.45 + q * .1 - torso.rotation.y) * k.p; aR.rotation.x += (-.95 + q * .08 - aR.rotation.x) * k.p; fR.rotation.x *= 1 - k.p; fR.rotation.z *= 1 - k.p; }
    if (k.l > .02) { for (const a of [aL, aR]) a.rotation.x += (2.9 - a.rotation.x) * k.l; for (const f of [fL, fR]) f.rotation.set(.25, 0, 0); torso.rotation.x += (.25 - torso.rotation.x) * k.l; }
  } };
}
function procione(body) {
  const J = rig(body, 'procione', { len: .034, dens: 96 }), { spine, head, aL, fL, aR, fR, lL, lR } = J, G = '#5a554d', K = '#0c0b0a', B = J.b.at;
  joint(head, 0, 0, 0, { solid: p => { p.sph(.026, 0, .002, -.332, '#080606', { ...gl, sx: 1.2 }, 14); for (const s of [-1, 1]) { p.sph(.026, s * .082, .072, -.163, '#0a0605', { m: 'eye' }, 16); p.sph(.0095, s * .083, .075, -.184, '#cfe08a', gw, 10); for (let i = 0; i < 3; i++) p.cyl(.001, .006, .032, s * (.012 + i * .015), -.05, -.29 + i * .02, '#c8b98a', { ...gl, rx: Math.PI }, 6); } } });
  const tail = []; let pr = joint(spine, 0, -.24, .24); for (let i = 0; i < 7; i++) { pr = joint(pr, 0, i ? .085 : 0, i ? .075 : 0, { len: .045, dens: 80, hair: p => p.sph(.088 - Math.abs(i - 2.4) * .009, 0, 0, 0, i % 2 ? K : G, {}, 18) }); tail.push(pr); }
  const btl = joint(fR, 0, B.fR[1] * 0 - .3, -.12, { solid: p => { if (has('bottiglia1')) p.put('bottiglia1', 0, -.16, 0, { s: .95 }); else p.lat([[0, -.1], [.045, -.1], [.05, .1], [.02, .18], [.02, .25], [0, .25]], 0, 0, 0, '#1c5a36', gl); } }); let ph = 0, four = 0, m = 0;
  return { update(dt, s, t) {
    if (s.mv) ph += dt * 13; m = damp(m, s.mv ? 1 : 0, 12, dt); const q = Math.sin(ph) * m, q2 = Math.cos(ph) * m, c = s.c ? 1 : 0, e = 1 - four; four = damp(four, s.mv && !s.c ? 1 : 0, 7, dt);
    spine.rotation.set(-four * 1.2 + q2 * .12 * four, 0, e * Math.sin(t * 2.2) * .12); spine.position.set(0, .55 - four * .16 + Math.abs(q) * .07, .05 + four * .12); head.rotation.set(four * 1.1 - c * .15 - q2 * .1 * four, e * Math.sin(t * 1.3) * .6, Math.sin(t * 2) * .1 + (Math.sin(t * .7) > .93 ? Math.sin(t * 40) * .06 : 0));
    aL.rotation.set(c ? 2.85 : four ? 1.15 * four + q * .9 : .35 + Math.sin(t * 3.1) * .1, 0, c ? .15 : -.12 * e); aR.rotation.set(c ? 2.85 : four > .3 ? 1.15 * four - q * .9 : .5 + up(Math.sin(t * .8)) * .5, 0, c ? -.15 : .12); fL.rotation.x = c ? .2 : .75 * e + up(-q) * .6 * four; fR.rotation.x = c ? .2 : .75 * e + up(q) * .6 * four; btl.visible = !c && four < .3; btl.rotation.x = -aR.rotation.x - fR.rotation.x + .15 + up(Math.sin(t * .8)) * .5;
    lL.rotation.x = -q * .9; lR.rotation.x = q * .9; tail.forEach((g, i) => g.rotation.set(i ? -.09 : .1 + four * .5, Math.sin(t * 3 + i * .6) * .16, 0)); if (s.st) body.rotation.y += dt * 14; else body.rotation.y = damp(body.rotation.y % 6.2832, 0, 8, dt);
  } };
}
let clay;
function gnomo(body) { // la statua da giardino, vera: si muove solo quando non la guardi
  const g = new THREE.Group(); body.add(g); for (const { geo, mat } of model('gnomo')) { clay ||= Object.assign(mat.clone(), { color: new THREE.Color('#8d887c'), roughness: 1 }); if (!clay.onBeforeCompile.mine) { clay.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gy=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(gy)*vec3(.95,.97,.88),diffuseColor.rgb,.42);'); }; clay.onBeforeCompile.mine = 1; clay.customProgramCacheKey = () => 'clay'; } const m = new THREE.Mesh(geo, clay); m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(2.35); g.rotation.y = Math.PI;
  const eyes = joint(g, 0, 0, 0, { solid: p => { for (const s of [-1, 1]) p.sph(.0042, s * .0165, .385, .0585, '#ff4a26', gw, 10); } }); let was = 1, a = [0, 0, 0];
  return { whole: true, update(dt, s, t) { // cambia posa ogni volta che distogli lo sguardo
    if (s.mv && was) a = s.h ? [-.1 - Math.random() * .16, (Math.random() - .5) * .7, (Math.random() - .5) * .3] : [0, (Math.random() - .5) * .4, 0]; was = !s.mv; eyes.visible = !!s.h || !!s.gb; const q = Math.sin(t * 16);
    body.position.y = s.mv ? Math.abs(q) * .09 : 0; if (s.gb) body.rotation.set(-.28 + Math.sin(t * 27) * .09, Math.sin(t * 19) * .22, Math.sin(t * 23) * .08); else body.rotation.set(a[0], a[1] + (s.mv ? q * .25 : 0), a[2] + (s.mv ? q * .14 : s.st ? Math.sin(t * 30) * .05 : 0));
  } };
}
function boss(kind, body) { const J = rig(body, kind, { len: .11, dens: 88 }); return BOSS(kind, body, J, stride, eyeOf(J.b)); }
const KINDS = { mastro, buttafuori, procione };
export const makeBrute = (kind, body) => kind === 'gnomo' ? has('gnomo') && gnomo(body) : KINDS[kind] ? bodyOf(kind) && KINDS[kind](body) : bodyOf(kind) && ['re', 'capitano', 'dj'].includes(kind) && boss(kind, body);
