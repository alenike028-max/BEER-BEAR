/** Birra a Raggi X: sagome accese dei pezzi nascosti dietro i muri. Si disegna solo dove qualcosa li copre. */
import * as THREE from 'three';
import { MATC } from './parts.js';
const mats = new Map();
const mat = (c) => { if (!mats.has(c)) { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .6, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false }); m.color.multiplyScalar(1.3); mats.set(c, m); } return mats.get(c); };
export class XRay {
  constructor() { this.on = new Map(); }
  /** `list`: coppie [oggetto, colore] da mostrare adesso. Chi non è in lista torna normale. */
  show(list) {
    const now = new Map(list);
    for (const [o, e] of this.on) if (now.get(o) !== e.c) { e.l.forEach(m => m.removeFromParent()); this.on.delete(o); }
    for (const [o, c] of now) {
      if (this.on.has(o)) continue; const src = [], l = [];
      o.traverse(m => { if (m.isMesh && !m.userData.x && m.material !== MATC.glass && !m.material.transparent) src.push(m); });
      for (const s of src) { const m = new THREE.Mesh(s.geometry, mat(c)); m.userData.x = true; m.renderOrder = 8; m.frustumCulled = s.frustumCulled; m.raycast = () => {}; s.add(m); l.push(m); }
      this.on.set(o, { c, l });
    }
  }
}
