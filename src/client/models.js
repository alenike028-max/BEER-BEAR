import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import FILE from 'modelli';

/** Modelli veri (scansioni e pezzi fatti in Blender): nome -> [{ geo, mat }]. Finché non arrivano si usano le forme di riserva. */
const lib = new Map();
export const has = (n) => lib.has(n);
export const model = (n) => lib.get(n);

const floats = (a) => { const n = a.itemSize, o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = a.getComponent(i, k); return new THREE.BufferAttribute(o, n); };
export async function fetchBytes(FILE) { if (!FILE.startsWith('data:')) { const r = await fetch(FILE); if (!r.ok) throw new Error(FILE + ' ' + r.status); return r.arrayBuffer(); } const b = atob(FILE.slice(FILE.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
export const ready = (async () => {
  const data = await fetchBytes(FILE), keep = self.createImageBitmap; let g;
  try { if (SOLO) self.createImageBitmap = undefined; const l = new GLTFLoader(); if (!SOLO) l.setMeshoptDecoder(MeshoptDecoder); g = await l.parseAsync(data, ''); } finally { self.createImageBitmap = keep; }
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!o.isMesh) return; let top = o; while (top.parent !== g.scene) top = top.parent; const geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) if (o.geometry.attributes[k]) geo.setAttribute(k, floats(o.geometry.attributes[k])); if (o.geometry.index) geo.setIndex(o.geometry.index); geo.applyMatrix4(o.matrixWorld); geo.userData.keep = true;
    const m = o.material; if (top.name.startsWith('bottiglia') && !m.userData.d) { m.color.multiplyScalar(.42); m.userData.d = 1; } for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 4; m.envMapIntensity = 1.1; if (m.transparent) m.depthWrite = true; if (m.isMeshPhysicalMaterial && m.transmission) m.transmission = 0;
    (lib.get(top.name) || lib.set(top.name, []).get(top.name)).push({ geo, mat: m });
  });
  return true;
})().catch((e) => { console.warn('modelli', e.message); return false; });
