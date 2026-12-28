import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const NOISE = `
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/** Venature, usura e ombra di contatto calcolate nello shader: dettaglio senza texture. */
function detail(mat, { contact = false, amount = 1 } = {}) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp;float dN;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wood=smoothstep(.02,.12,diffuseColor.r-diffuseColor.b)*smoothstep(.75,.3,diffuseColor.r);
        float fade=1.-smoothstep(.004,.03,max(fwidth(vOp.x),max(fwidth(vOp.y),fwidth(vOp.z))));
        float grain=vn(vec3(vOp.x*26.,vOp.y*5.,vOp.z*26.)+vn(vOp*3.)*4.), wear=vn(vOp*5.)*.6+vn(vOp*17.)*.4;
        dN=mix(wear,grain,wood);
        diffuseColor.rgb*=mix(1.,mix(.8+.36*wear,.62+.62*grain,wood),${amount.toFixed(2)}*mix(.35,1.,fade));
        ${contact ? 'diffuseColor.rgb*=mix(.5,1.,smoothstep(0.,.32,vOp.y));' : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(dN-.5)*.38,.05,1.);');
  };
  mat.customProgramCacheKey = () => `d${contact}${amount}`; return mat;
}
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const glass = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 0.42, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false });
const liquid = std({ roughness: 0.12, emissive: '#c26a08', emissiveIntensity: 0.28, envMapIntensity: 1.6 });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); glow.color.setScalar(2.1); // sopra 1: accende il bloom
const lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
const soft = { glass, liquid, glow, lamp };
/** Materiali per gli oggetti appoggiati a terra (con ombra di contatto) e per i personaggi. */
export const MAT = { matte: detail(std({ roughness: 0.72 }), { contact: true }), shiny: detail(std({ roughness: 0.26, metalness: 0.75, envMapIntensity: 1.3 }), { contact: true, amount: 0.5 }), gloss: detail(std({ roughness: 0.2, metalness: 0.05, envMapIntensity: 1.2 }), { contact: true, amount: 0.4 }), ...soft };
export const MATC = { matte: detail(std({ roughness: 0.8 }), { amount: 0.7 }), shiny: detail(std({ roughness: 0.25, metalness: 0.75, envMapIntensity: 1.3 }), { amount: 0.5 }), gloss: detail(std({ roughness: 0.16, metalness: 0.02, envMapIntensity: 1.4 }), { amount: 0.3 }), ...soft };

const cache = new Map();
const geo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); cache.set(key, g); } return g; };
const o = new THREE.Object3D(), col = new THREE.Color();

/** Accumula forme colorate e le fonde in una mesh per materiale: pochi draw call. */
export class Parts {
  constructor(mats = MAT) { this.mats = mats; this.l = {}; this.base = new THREE.Matrix4(); }
  at(x = 0, z = 0, ry = 0, y = 0) { this.base.makeRotationY(ry).setPosition(x, y, z); return this; }
  add(g, color, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, m = 'matte', paint = null } = {}) {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const q = g.clone().applyMatrix4(o.matrix).applyMatrix4(this.base), P = q.attributes.position, n = P.count, a = new Float32Array(n * 3);
    col.set(color); for (let i = 0; i < n; i++) { if (paint) col.set(paint(P.getX(i), P.getY(i), P.getZ(i)) || color); a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); (this.l[m] ||= []).push(q); return this;
  }
  box(w, h, d, x, y, z, c, t) { return this.add(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, x, y, z, t); }
  rbox(w, h, d, r, x, y, z, c, t) { return this.add(geo(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r)), c, x, y, z, t); }
  cyl(a, b, h, x, y, z, c, t, n = 20) { return this.add(geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), c, x, y, z, t); }
  sph(r, x, y, z, c, t, n = 22) { return this.add(geo(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.ceil(n * .7))), c, x, y, z, t); }
  tor(r, w, x, y, z, c, t, arc = 6.2832) { return this.add(geo(`t${r},${w},${arc}`, () => new THREE.TorusGeometry(r, w, 10, 26, arc)), c, x, y, z, t); }
  cap(r, h, x, y, z, c, t) { return this.add(geo(`k${r},${h}`, () => new THREE.CapsuleGeometry(r, h, 6, 16)), c, x, y, z, t); }
  /** Solido di rotazione da coppie [raggio, altezza]. */
  lat(pts, x, y, z, c, t, n = 24, from = 0, len = 6.2832) { return this.add(geo(`l${pts.flat()},${n},${from},${len}`, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n, from, len)), c, x, y, z, t); }
  merged(k) { const l = this.l[k]; return l && (l.length > 1 ? mergeGeometries(l) : l[0]); }
  group(shadow = true) {
    const g = new THREE.Group();
    for (const k in this.l) { const m = new THREE.Mesh(this.merged(k), this.mats[k]), lit = k !== 'glow' && k !== 'lamp'; m.castShadow = shadow && lit && k !== 'glass'; m.receiveShadow = lit; if (k === 'glass') m.renderOrder = 2; g.add(m); }
    return g;
  }
}
export const dispose = (obj) => obj.traverse(c => { c.geometry?.dispose(); });

// --------------------------------------------------------------- pelliccia a gusci
export const furQuality = { shells: 14 };
const furMats = new Map(), I4 = new THREE.Matrix4();
function furMat(len, dens) {
  const k = `${len},${dens}`; if (furMats.has(k)) return furMats.get(k);
  const m = std({ roughness: 0.95, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uN = furMat.n;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp;varying float vH;uniform float uN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOp=position;vH=float(gl_InstanceID)/uN;transformed+=normalize(objectNormal+vec3(0.,-.55*vH,.15*vH))*${len.toFixed(4)}*vH;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOp;varying float vH;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 g=vOp*${dens.toFixed(1)};vec3 c=floor(g),f=fract(g)-.5;float r=h31(c);
        float tall=.35+.65*r;if(vH>.001&&(vH>tall||length(f)>.78*(1.-vH/tall*.8)))discard;
        diffuseColor.rgb*=(.42+.78*vH)*(.82+.36*h31(c+7.))*(.86+.28*vn(vOp*9.));`);
  };
  m.customProgramCacheKey = () => 'fur' + k; furMats.set(k, m); return m;
}
furMat.n = { value: 14 };
/** Trasforma le forme raccolte in `p` (materiale matte) in un manto di pelo. */
export function fur(p, len = 0.045, dens = 62) {
  const n = furQuality.shells; furMat.n.value = Math.max(1, n - 1);
  const m = new THREE.InstancedMesh(p.merged('matte'), furMat(len, dens), n); for (let i = 0; i < n; i++) m.setMatrixAt(i, I4);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.fur = n; return m;
}
/** Contorno luminoso per l'oggetto puntato. */
export const outlineMat = new THREE.MeshBasicMaterial({ color: '#ffd34d', side: THREE.BackSide }); outlineMat.color.multiplyScalar(1.6);
outlineMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normalize(position-vec3(0.,.25,0.))*.022;'); };
