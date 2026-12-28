import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const MAT = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
  shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const cache = new Map();
const geo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); cache.set(key, g); } return g; };
const o = new THREE.Object3D(), col = new THREE.Color();

/** Accumula forme colorate e le fonde in una mesh per materiale: pochi draw call. */
export class Parts {
  constructor() { this.l = { matte: [], shiny: [], glow: [] }; this.base = new THREE.Matrix4(); this.mat = 'matte'; }
  at(x = 0, z = 0, ry = 0, y = 0) { this.base.makeRotationY(ry).setPosition(x, y, z); return this; }
  use(m) { this.mat = m; return this; }
  add(g, color, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, m } = {}) {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const q = g.clone().applyMatrix4(o.matrix).applyMatrix4(this.base), n = q.attributes.position.count, a = new Float32Array(n * 3);
    col.set(color); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.l[m || this.mat].push(q); return this;
  }
  box(w, h, d, x, y, z, c, t) { return this.add(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, x, y, z, t); }
  rbox(w, h, d, r, x, y, z, c, t) { return this.add(geo(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)), c, x, y, z, t); }
  cyl(a, b, h, x, y, z, c, t, n = 16) { return this.add(geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), c, x, y, z, t); }
  sph(r, x, y, z, c, t, n = 18) { return this.add(geo(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.ceil(n * .7))), c, x, y, z, t); }
  tor(r, w, x, y, z, c, t) { return this.add(geo(`t${r},${w}`, () => new THREE.TorusGeometry(r, w, 8, 20)), c, x, y, z, t); }
  group(shadow = true) {
    const g = new THREE.Group();
    for (const k in this.l) if (this.l[k].length) {
      const m = new THREE.Mesh(this.l[k].length > 1 ? mergeGeometries(this.l[k]) : this.l[k][0], MAT[k]);
      m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; g.add(m);
    }
    return g;
  }
}
export const dispose = (obj) => obj.traverse(c => { c.geometry?.dispose(); });
