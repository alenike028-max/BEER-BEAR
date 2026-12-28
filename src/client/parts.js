import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { model } from './models.js';

export const NOISE = `
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
#ifdef LITE
float vn(vec3 p){vec3 q=p+sin(p.zxy*1.31)*.9;return .5+.5*sin(q.x*2.1+q.y*.7)*sin(q.y*1.9+q.z*2.3);}
#else
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
#endif
`;

/** Venature, usura e ombra di contatto calcolate nello shader: dettaglio senza texture. */
function detail(mat, { contact = false, amount = 1, skin = false, metal = false } = {}) {
  mat.userData.det = true;
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp;float dN,dD,dF;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wood=smoothstep(.02,.12,diffuseColor.r-diffuseColor.b)*smoothstep(.75,.3,diffuseColor.r);
        float fade=1.-smoothstep(.004,.03,max(fwidth(vOp.x),max(fwidth(vOp.y),fwidth(vOp.z))));
        float grain=vn(vec3(vOp.x*26.,vOp.y*5.,vOp.z*26.)+vn(vOp*3.)*4.), wear=vn(vOp*5.)*.6+vn(vOp*17.)*.4;
        dN=mix(wear,grain,wood);
        dF=fade;dD=smoothstep(.5,.78,vn(vOp*2.1+3.)*.55+vn(vOp*8.)*.3+vn(vOp*31.)*.15*fade+.08);
        ${skin ? `float ve=1.-smoothstep(.0,.055,abs(vn(vOp*7.+vn(vOp*19.)*.6)-.5));float bl=vn(vOp*4.3+9.);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.36,.36),smoothstep(.45,.8,bl)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.05,.1),ve*.42);diffuseColor.rgb*=.72+.5*vn(vOp*46.);` : `diffuseColor.rgb*=mix(1.,mix(.66+.55*wear,.5+.75*grain,wood),${amount.toFixed(2)}*mix(.45,1.,fade));
        diffuseColor.rgb=mix(diffuseColor.rgb,${metal ? 'vec3(.16,.065,.028)*(.5+vn(vOp*23.))' : 'diffuseColor.rgb*vec3(.34,.28,.22)'},dD*${metal ? '.8' : '.72'});`}
        ${contact ? 'diffuseColor.rgb*=mix(.5,1.,smoothstep(0.,.32,vOp.y));' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(dN-.5)*.38+dD*${skin ? '-.1' : '.45'},.08,1.);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dD*.85;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 bx=dFdx(-vViewPosition),by=dFdy(-vViewPosition),r1=cross(by,normal),r2=cross(normal,bx);float de=dot(bx,r1);float hh=dN-dD*.7;normal=normalize(abs(de)*normal-sign(de)*(dFdx(hh)*r1+dFdy(hh)*r2)*dF*${skin ? '.012' : '.007'});}`);
  };
  mat.customProgramCacheKey = () => `d${contact}${amount}${skin}${metal}`; return mat;
}
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const glass = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.17, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false });
const liquid = std({ roughness: 0.12, emissive: '#8a4a08', emissiveIntensity: 0.14, envMapIntensity: .7 });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); glow.color.setScalar(1.35); // sopra 1: accende il bloom
const lamp = new THREE.MeshBasicMaterial({ vertexColors: true }); lamp.color.setScalar(.55);
/** Tutto qui dentro è vecchio: i colori perdono saturazione e i bianchi ingialliscono. */
const AGE = { matte: .5, gloss: .5, shiny: .4, skin: .25, glass: .4, liquid: .15, glow: .25, lamp: .3 };
function aged(c, m) { const k = AGE[m] ?? .4, l = c.r * .3 + c.g * .59 + c.b * .11, d = m === 'glow' || m === 'lamp' || m === 'liquid' ? 1 : .8; c.r = (c.r + (l - c.r) * k) * d; c.g = (c.g + (l - c.g) * k) * d * .95; c.b = (c.b + (l - c.b) * k) * d * .86; return c; }
const soft = { glass, liquid, glow, lamp };
/** Materiali per gli oggetti appoggiati a terra (con ombra di contatto) e per i personaggi. */
export const MAT = { matte: detail(std({ roughness: 0.72 }), { contact: true }), shiny: detail(std({ roughness: 0.36, metalness: 0.85, envMapIntensity: 1.3 }), { contact: true, amount: 0.8, metal: true }), gloss: detail(std({ roughness: 0.4, metalness: 0.02, envMapIntensity: 1 }), { contact: true, amount: 0.8 }), ...soft };
export const MATC = { matte: detail(std({ roughness: 0.88 }), { amount: 1 }), shiny: detail(std({ roughness: 0.36, metalness: 0.85, envMapIntensity: 1.3 }), { amount: 0.8, metal: true }), gloss: detail(std({ roughness: 0.34, metalness: 0.02, envMapIntensity: 1.1 }), { amount: 0.6 }), skin: detail(std({ roughness: 0.5, envMapIntensity: .8 }), { skin: true }), eye: std({ roughness: .06, envMapIntensity: 2.4 }), ...soft };

const cache = new Map();
const geo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); cache.set(key, g); } return g; };
const o = new THREE.Object3D(), col = new THREE.Color();

/** Accumula forme colorate e le fonde in una mesh per materiale: pochi draw call. */
export class Parts {
  constructor(mats = MAT) { this.mats = mats; this.l = {}; this.models = new Map(); this.base = new THREE.Matrix4(); }
  at(x = 0, z = 0, ry = 0, y = 0) { this.base.makeRotationY(ry).setPosition(x, y, z); return this; }
  add(g, color, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, m = 'matte', paint = null } = {}) {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const q = g.clone().applyMatrix4(o.matrix).applyMatrix4(this.base), P = q.attributes.position, n = P.count, a = new Float32Array(n * 3);
    aged(col.set(color), m); for (let i = 0; i < n; i++) { if (paint) aged(col.set(paint(P.getX(i), P.getY(i), P.getZ(i)) || color), m); a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); (this.l[m] ||= []).push(q); return this;
  }
  box(w, h, d, x, y, z, c, t) { return this.add(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, x, y, z, t); }
  rbox(w, h, d, r, x, y, z, c, t) { return this.add(geo(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, r < .035 ? 1 : r < .07 ? 2 : 3, r)), c, x, y, z, t); }
  cyl(a, b, h, x, y, z, c, t, n = 20) { return this.add(geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), c, x, y, z, t); }
  sph(r, x, y, z, c, t, n = 22) { n = Math.min(n, r < .035 ? 8 : r < .08 ? 12 : r < .16 ? 18 : 99); return this.add(geo(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.ceil(n * .7))), c, x, y, z, t); }
  tor(r, w, x, y, z, c, t, arc = 6.2832) { return this.add(geo(`t${r},${w},${arc}`, () => new THREE.TorusGeometry(r, w, w < .02 ? 6 : 10, r < .12 ? 16 : 26, arc)), c, x, y, z, t); }
  cap(r, h, x, y, z, c, t) { return this.add(geo(`k${r},${h}`, () => new THREE.CapsuleGeometry(r, h, r < .05 ? 2 : r < .1 ? 4 : 6, r < .05 ? 8 : r < .1 ? 12 : 16)), c, x, y, z, t); }
  /** Solido di rotazione da coppie [raggio, altezza]. */
  lat(pts, x, y, z, c, t, n = 24, from = 0, len = 6.2832) { if (Math.max(...pts.map(p => p[0])) < .1) n = Math.min(n, 14); return this.add(geo(`l${pts.flat()},${n},${from},${len}`, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n, from, len)), c, x, y, z, t); }
  /** Un modello vero, appoggiato in (x, y, z): s scala tutto, sx/sy/sz un asse alla volta. */
  put(name, x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(s * sx, s * sy, s * sz); o.updateMatrix(); const M = o.matrix.clone().premultiply(this.base); (this.models.get(name) || this.models.set(name, []).get(name)).push(M); return this; }
  merged(k) { const l = this.l[k]; return l && (l.length > 1 ? mergeGeometries(l) : l[0]); }
  group(shadow = true) {
    const g = new THREE.Group();
    for (const k in this.l) { const m = new THREE.Mesh(this.merged(k), this.mats[k]), lit = k !== 'glow' && k !== 'lamp'; m.castShadow = shadow && lit && k !== 'glass'; m.receiveShadow = lit; if (k === 'glass') m.renderOrder = 2; g.add(m); }
    for (const [name, M] of this.models) for (const { geo, mat } of model(name)) { let m; if (M.length === 1) { m = new THREE.Mesh(geo, mat); m.applyMatrix4(M[0]); } else { m = new THREE.InstancedMesh(geo, mat, M.length); M.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); } m.castShadow = shadow && (geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere)).radius > .24; m.receiveShadow = true; g.add(m); }
    return g;
  }
}
export const dispose = (obj) => obj.traverse(c => { if (c.isInstancedMesh) c.dispose(); if (!c.geometry?.userData.keep) c.geometry?.dispose(); });

// --------------------------------------------------------------- pelliccia a gusci
export const furQuality = { shells: 14 };
const furMats = new Map(), I4 = new THREE.Matrix4();
export function furMat(len, dens, vary = false) { // vary: la lunghezza la decide uv.x (muso corto, criniera lunga)
  const k = `${len},${dens},${vary}`; if (furMats.has(k)) return furMats.get(k);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); // opaco: la luce completa costerebbe il doppio e non si noterebbe
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp;varying float vH;attribute float aN;${vary ? 'varying float vL;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vary ? 'vL=uv.x;' : ''}vOp=position;vH=1.-float(gl_InstanceID)/aN;/* dal guscio esterno: quelli coperti non si calcolano */transformed+=normalize(objectNormal+vec3(0.,-.95*vH,.2*vH)+(vec3(sin(position.y*31.),0.,sin(position.x*37.+position.y*11.)))*.34*vH)*${len.toFixed(4)}*vH${vary ? '*uv.x' : ''};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp;varying float vH;${vary ? 'varying float vL;' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 g=vOp*${dens.toFixed(1)}${vary ? '*(vL<.3?2.6:vL<.62?1.6:1.)' : ''};vec3 c=floor(g),f=fract(g)-.5;float r=h31(c);
        float tall=.35+.65*r;if(vH>.001&&(vViewPosition.z<.3||vH>tall||length(f)>.78*(1.-vH/tall*.8)))discard;
        float mat_=vn(vOp*6.)*.6+vn(vOp*17.)*.4;diffuseColor.rgb*=(.2+1.0*vH*vH+.15*vH)*(.7+.6*h31(c+7.))*(.5+.85*mat_);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.42,.36),smoothstep(.55,.75,vn(vOp*3.3+5.)));`);
  };
  m.customProgramCacheKey = () => 'fur' + k; furMats.set(k, m); return m;
}
/** Dice al materiale quanti gusci ha questa forma. */
export const shellsOf = (g, n) => g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array([Math.max(1, n - 1)]), 1, false, 1e4));
/** Trasforma le forme raccolte in `p` (materiale matte) in un manto di pelo. */
export function fur(p, len = 0.045, dens = 62) {
  const n = furQuality.shells, geo = p.merged('matte'); shellsOf(geo, n);
  const m = new THREE.InstancedMesh(geo, furMat(len * 1.25, dens * 1.35), n); for (let i = 0; i < n; i++) m.setMatrixAt(i, I4);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.fur = n; return m;
}
/** Contorno luminoso per l'oggetto puntato. */
export const outlineMat = new THREE.MeshBasicMaterial({ color: '#d9cba8', side: THREE.BackSide }); outlineMat.color.multiplyScalar(.8);
outlineMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normalize(position-vec3(0.,.25,0.))*.009;'); };
