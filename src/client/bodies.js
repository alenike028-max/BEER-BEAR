import * as THREE from 'three';
import FILE from 'corpi';
import MATS from 'materiali';
import { MATC, furMat, furQuality, shellsOf } from './parts.js';
import { fetchBytes } from './models.js';

/** Corpi interi, pesati sugli snodi (vedi blender/corpi.py). */
const lib = new Map();
export const bodyOf = (n) => lib.get(n);
const load = new THREE.TextureLoader(), tex = new Map(), mats = new Map();
const tx = (k, srgb) => { if (!tex.has(k)) { let ok; const done = new Promise(r => { ok = r; }), t = load.load(MATS[k], ok, null, ok); t.done = done; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; tex.set(k, t); } return tex.get(k); };
const WEAVE = { cloth: ['t-lana', 1, 1], linen: ['t-lino', 1, .8], leather: ['t-cuoio', .85, 1.2], denim: ['t-denim', 1, 1.1] };
export const ready = (async () => {
  const buf = await new Response(new Blob([await fetchBytes(FILE)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl;
  for (const k in head) {
    const b = head[k]; b.at = Object.fromEntries(b.j.map((n, i) => [n, b.piv[i]]));
    for (const p of b.prims) {
      const q = new Uint16Array(buf, at + p.p, p.n * 4), v = new Float32Array(p.n * 3), c8 = new Uint8Array(buf, at + p.c, p.n * 4), c = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let a = 0; a < 3; a++) { v[i * 3 + a] = p.lo[a] + q[i * 4 + a] / 65535 * p.s[a]; c[i * 3 + a] = (c8[i * 4 + a] / 255) ** 2; }
      const g = p.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, at + p.r, p.n * 4), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(new Uint16Array(buf, at + p.u, p.n * 2), THREE.DataUtils.fromHalfFloat), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, at + p.j, p.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, at + p.w, p.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + p.i, p.t), 1)); g.userData.keep = true;
    }
    lib.set(k, b);
  }
  const T = Object.keys(WEAVE).flatMap(k => ['_d', '_n', '_a'].map(s => WEAVE[k][0] + s)); await Promise.race([Promise.all(T.map(k => tx(k, k.endsWith('_d')).done)), new Promise(r => setTimeout(r, 4000))]);
  return true;
})().catch((e) => { console.warn('corpi', e.message); return false; });

const stuff = (m, color = '#fff') => { if (!WEAVE[m]) return MATC[m]; const id = m + color; if (!mats.has(id)) { const [t, rough, n] = WEAVE[m]; mats.set(id, new THREE.MeshStandardMaterial({ map: tx(t + '_d', true), normalMap: tx(t + '_n'), roughnessMap: tx(t + '_a'), roughness: rough, normalScale: new THREE.Vector2(n, n), vertexColors: true, color, side: THREE.DoubleSide, envMapIntensity: .7 })); } return mats.get(id); };
/** Lo stesso manto con meno gusci: da lontano la differenza non si vede. */
const furs = new Map();
function coats(geo, n) {
  let L = furs.get(geo); if (L?.n === n) return L; L = [n, Math.max(4, Math.round(n * .6)), Math.max(3, Math.round(n * .35))].map(k => { const g = new THREE.InstancedBufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); g.setIndex(geo.index); g.instanceCount = k; shellsOf(g, k); g.userData.keep = true; return g; });
  L.n = n; furs.set(geo, L); return L;
}
const caster = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), I = new THREE.Matrix4(), hues = new Map();
/** Ricolora i vertici una volta per ogni aspetto (pelliccia chiara sulla pancia, scura sotto le zampe). */
function dyed(geo, key, fn) {
  const id = geo.uuid + key; if (hues.has(id)) return hues.get(id); const g = geo.clone(), a = geo.attributes.color, P = geo.attributes.position, c = new Float32Array(a.count * 3), o = new THREE.Color(), v = new Float32Array(P.array);
  for (let i = 0; i < a.count; i++) { fn(o, [a.getX(i), a.getY(i), a.getZ(i)], v, i * 3); c[i * 3] = o.r; c[i * 3 + 1] = o.g; c[i * 3 + 2] = o.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.userData.keep = true; hues.set(id, g); if (hues.size > 60) { const k = hues.keys().next().value; hues.get(k).dispose(); hues.delete(k); } return g;
}
/** Veste gli snodi `J` ({ nome: Group }, in posa di riposo) con il corpo `name`. opt: { mat, dye, key, len, dens, color } */
export function wearBody(parent, name, J, { mat = {}, dye, key = '', len = .05, dens = 62, color = {}, skip = [] } = {}) {
  const b = lib.get(name), bones = b.j.map(n => J[n]), inv = b.piv.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])), skel = new THREE.Skeleton(bones, inv), out = {};
  const add = (geo, m) => { const s = new THREE.SkinnedMesh(geo, m); s.bind(skel, I); s.frustumCulled = false; s.receiveShadow = true; parent.add(s); return s; };
  for (const p of b.prims) {
    if (skip.includes(p.m)) continue; let geo = p.geo; if (dye?.[p.m]) geo = dyed(geo, key + p.m, dye[p.m]);
    if (p.m === 'fur' && !mat.fur) { const L = coats(geo, furQuality.shells), f = add(L[0], furMat(len, dens, true)); f.userData.x = 1; f.onBeforeRender = (r, s, cam) => { const e = f.matrixWorld.elements, c = cam.matrixWorld.elements, d = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]); f.geometry = L[d < 5.5 ? 0 : d < 10 ? 1 : 2]; }; const s = add(geo, caster); s.castShadow = true; s.receiveShadow = false; s.userData.x = 1; continue; }
    const s = add(geo, mat[p.m] || stuff(p.m, color[p.m])); s.castShadow = p.m !== 'eye'; s.userData.x = 1; (out[p.m] ||= []).push(s);
  }
  return out;
}
