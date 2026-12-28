import * as THREE from 'three';
import { mulberry } from '../shared/physics.js';
import { NOISE } from './parts.js';
import MATS from 'materiali';
const N = 512, R2 = 2, cache = new Map();
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const canvas = (w = N, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const toTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
/** Rumore che si ripete senza giunture, in quattro grane. */
const fbm = (() => { let F; return () => { if (F) return F; const W = N * R2, r = mulberry(77), out = new Float32Array(W * W); for (const [n, k] of [[6, .42], [19, .28], [64, .18], [230, .12]]) { const g = Float32Array.from({ length: n * n }, () => r()), ix = new Int32Array(W), fx = new Float32Array(W); for (let i = 0; i < W; i++) { const u = i / W * n; ix[i] = u | 0; const f = u - ix[i]; fx[i] = f * f * (3 - 2 * f); } for (let y = 0; y < W; y++) { const a = ix[y] * n, b = (ix[y] + 1) % n * n, v = fx[y]; for (let x = 0; x < W; x++) { const c = ix[x], d = (c + 1) % n, u = fx[x], p = g[a + c] + (g[a + d] - g[a + c]) * u, q = g[b + c] + (g[b + d] - g[b + c]) * u; out[y * W + x] += (p + (q - p) * v) * k; } } } return F = out; }; })();
/** draw(colore, altezza, rnd) disegna le due mappe; poi tutto invecchia: sporco, umidità, rilievo e rugosità. */
function make(key, depth, mat, draw, { damp = .5, sat = .55, wall = false, dark = 1 } = {}) {
  if (cache.has(key)) return cache.get(key);
  const W = N * R2, a = canvas(W), b = canvas(W), g = a.getContext('2d', { willReadFrequently: true }), h = b.getContext('2d', { willReadFrequently: true }), r = mulberry([...key].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7)); g.scale(R2, R2); h.scale(R2, R2); h.fillStyle = '#888'; h.fillRect(0, 0, N, N); draw(g, h, r);
  if (wall) for (let i = 0; i < 26; i++) { const x = r() * N, y = r() < .6 ? 0 : r() * N * .6, l = 60 + r() * 260, w = 2 + r() * 16, z = g.createLinearGradient(0, y, 0, y + l); z.addColorStop(0, `rgba(18,12,6,${.25 + r() * .35})`); z.addColorStop(1, 'rgba(18,12,6,0)'); g.fillStyle = z; g.fillRect(x, y, w, l); }
  const F = fbm(), A = g.getImageData(0, 0, W, W), P = A.data, H = h.getImageData(0, 0, W, W).data, nc = canvas(W), rc = canvas(W), nx = nc.getContext('2d'), rx = rc.getContext('2d'), NI = nx.createImageData(W, W), RI = rx.createImageData(W, W), D = NI.data, Q = RI.data, M = W - 1, o1 = r() * W | 0, o2 = r() * W | 0, hgt = new Float32Array(W * W);
  for (let i = 0; i < W * W; i++) hgt[i] = H[i * 4] / 255 + F[i] * .5;
  for (let y = 0; y < W; y++) { const v = y / W, edge = wall ? Math.max(0, 1 - v / .16) * .7 + Math.max(0, (v - .82) / .18) * .9 : 0; for (let x = 0; x < W; x++) {
    const i = y * W + x, j = i * 4, f = F[((y + o1) & M) * W + ((x + o2) & M)], q = Math.max(0, Math.min(1, (f + edge * .22 - .52) * 5.5)) * damp + edge * .3, m = Math.max(0, 1 - q * .85) * (.72 + F[i] * .56) * dark, l = P[j] * .3 + P[j + 1] * .59 + P[j + 2] * .11;
    P[j] = (l + (P[j] - l) * sat) * m; P[j + 1] = (l + (P[j + 1] - l) * sat) * m * .97; P[j + 2] = (l + (P[j + 2] - l) * sat) * m * .9;
    const dx = (hgt[y * W + (x - 1 & M)] - hgt[y * W + (x + 1 & M)]) * depth * 1.5, dy = (hgt[(y + 1 & M) * W + x] - hgt[(y - 1 & M) * W + x]) * depth * 1.5, n = 127.5 / Math.sqrt(dx * dx + dy * dy + 1); D[j] = dx * n + 127.5; D[j + 1] = dy * n + 127.5; D[j + 2] = n + 127.5; D[j + 3] = 255;
    Q[j] = 0; Q[j + 1] = 255 * Math.min(1, .55 + F[i] * .5 + q * .35); Q[j + 2] = 0; Q[j + 3] = 255; } }
  g.putImageData(A, 0, 0); nx.putImageData(NI, 0, 0); rx.putImageData(RI, 0, 0);
  const m = new THREE.MeshStandardMaterial({ map: toTex(a), normalMap: toTex(nc, false), roughnessMap: toTex(rc, false), ...mat }); cache.set(key, m); return m;
}
const planks = (g, h, r, c, ph, pw) => { for (let y = 0, j = 0; y < N; y += ph, j++) for (let x = -pw; x < N + pw; x += pw) { const X = x + (j % 3) * pw / 3, k = .72 + r() * .5; g.fillStyle = shade(c, k); g.fillRect(X, y, pw, ph); h.fillStyle = '#000'; h.fillRect(X, y, pw, ph); const v = 120 + r() * 60 | 0; h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(X + 2, y + 2, pw - 4, ph - 4); for (let i = 0; i < 16; i++) { const yy = y + 3 + r() * (ph - 6); g.strokeStyle = `rgba(20,8,2,${.08 + r() * .22})`; h.strokeStyle = `rgba(0,0,0,.16)`; for (const q of [g, h]) { q.lineWidth = .6 + r() * 1.4; q.beginPath(); q.moveTo(X + 3, yy); q.bezierCurveTo(X + pw * .3, yy + r() * 7 - 3.5, X + pw * .6, yy + r() * 7 - 3.5, X + pw - 3, yy); q.stroke(); } } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(X, y, pw, 2); g.fillRect(X, y, 2, ph); } };
const tiles = (g, h, r, c1, c2, s, round = 5) => { g.fillStyle = '#3a342e'; g.fillRect(0, 0, N, N); h.fillStyle = '#222'; h.fillRect(0, 0, N, N); for (let y = 0; y < N; y += s) for (let x = 0; x < N; x += s) { g.fillStyle = shade(((x + y) / s) % 2 ? c1 : c2, .86 + r() * .26); g.beginPath(); g.roundRect(x + 2, y + 2, s - 4, s - 4, round); g.fill(); const v = 150 + r() * 40 | 0; h.fillStyle = `rgb(${v},${v},${v})`; h.beginPath(); h.roundRect(x + 3, y + 3, s - 6, s - 6, round); h.fill(); } };
const speck = (g, h, r, n, a) => { for (let i = 0; i < n; i++) { const x = r() * N, y = r() * N, s = 1 + r() * 3, d = r() < .5; g.fillStyle = d ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(x, y, s, s); h.fillStyle = d ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.25)'; h.fillRect(x, y, s, s); } };

const IMG = MATS, load = new THREE.TextureLoader();
/** Materiale fotografato: colore, rilievo e rugosità veri, più macchie grandi che rompono la ripetizione. */
function photo(key, { rep = 1, tint = '#fff', wet = 0, rough = 1, depth = 1, wall = false, env = 1 } = {}) {
  const id = [key, rep, tint, wet].join(); if (cache.has(id)) return cache.get(id);
  const tx = (s, srgb) => { const t = load.load(IMG[`${key}_${s}`]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, a = tx('a');
  const m = new THREE.MeshStandardMaterial({ map: tx('d', true), normalMap: tx('n'), roughnessMap: a, metalnessMap: a, aoMap: a, metalness: .9, roughness: rough, color: tint, envMapIntensity: env, normalScale: new THREE.Vector2(depth, depth) });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;float gD,gW;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gD=vn(vWp*.55)*.5+vn(vWp*1.7+4.)*.32+vn(vWp*6.)*.18;
        float st=smoothstep(.46,.78,gD);diffuseColor.rgb*=mix(1.08,.42,st);diffuseColor.rgb*=.86+.3*vn(vWp*.21+7.);
        ${wall ? `float dr=vn(vec3(vWp.x*5.,vWp.y*.5,vWp.z*5.))*vn(vWp*.8+2.);diffuseColor.rgb*=1.-smoothstep(.3,.62,dr)*.5;diffuseColor.rgb*=mix(.5,1.,smoothstep(0.,.45,vWp.y+gD*.2-.1))*mix(1.,.55,smoothstep(2.9,3.6,vWp.y+gD*.4-.2));` : ''}
        gW=${wet ? `smoothstep(${(.74 - wet * .3).toFixed(2)},${(.8 - wet * .3).toFixed(2)},vn(vWp*.8+21.)*.7+vn(vWp*2.6)*.3)` : '0.'};diffuseColor.rgb*=1.-gW*.45;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor,.2,1.),.09,gW);')
      .replace('#include <normal_fragment_maps>', 'vec3 nG=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nG,gW*.9));');
  };
  m.customProgramCacheKey = () => `foto${wet}${wall}`; cache.set(id, m); return m;
}
export const floorMat = (k, venue) => ({
  legno: () => photo('legno', { env: 1.2, rough: .85 }), moquette: () => photo('moquette', { rep: 1.6, tint: venue === 'discoteca' ? '#a89ac8' : '#fff' }), piastrelle: () => photo('piastrelle', { rep: 1.4, wet: .45, rough: .7, env: 1.3 }),
  pietra: () => photo('pietra', { wet: .4, depth: 1.4 }), cemento: () => photo('cemento', { wet: .55, env: 1.2 }),
  pista: () => { const m = make('f-pista', 1.5, { roughness: .12, envMapIntensity: 1.2 }, (g, h, r) => { tiles(g, h, r, '#2a1747', '#1a1030', 128, 8); const C = ['#ff4fa3', '#38d8ff', '#8d4bff', '#ffb52e', '#2fe0a0']; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const z = g.createRadialGradient(x * 128 + 64, y * 128 + 64, 4, x * 128 + 64, y * 128 + 64, 74), c = C[(x * 2 + y * 3) % 5]; z.addColorStop(0, c); z.addColorStop(1, c + '22'); g.fillStyle = z; g.globalAlpha = (x + y) % 2 ? .75 : .28; g.beginPath(); g.roundRect(x * 128 + 6, y * 128 + 6, 116, 116, 8); g.fill(); g.globalAlpha = 1; } }); m.emissive.set('#fff'); m.emissiveMap = m.map; m.emissiveIntensity = .12; return m; },
})[k]();

export const ceilMat = (venue) => ['bar', 'birreria', 'castello', 'nave'].includes(venue) ? photo('travi', { tint: '#b0a294' }) : photo('soffitto', { tint: '#a8a6a0' });
export const wallMat = (v) => photo('w-' + v, { wall: true, depth: v === 'castello' ? 1.6 : 1.2 });
export const yardMat = () => photo('asfalto', { wet: .75, env: 1.6 });

// --------------------------------------------------------------- scritte e immagini
export function label(w, h, draw, key) { if (key && cache.has(key)) return cache.get(key); const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = toTex(c); if (key) cache.set(key, t); return t; }
export function fit(g, s, x, y, max, size, font = '"Barlow Condensed", "Arial Narrow", sans-serif') { let f = size; do g.font = `600 ${f}px ${font}`; while (g.measureText(s).width > max && (f -= 2) > 10); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
export const neon = (text, color, key) => label(1024, 224, (g, w, h) => { g.lineJoin = 'round'; for (const [b, lw, c] of [[50, 10, color], [22, 6, color], [0, 3, '#fff7e0']]) { g.shadowColor = color; g.shadowBlur = b; g.lineWidth = lw; g.strokeStyle = c; let f = 130; do g.font = `700 ${f}px "Grenze Gotisch", serif`; while (g.measureText(text).width > w - 120 && (f -= 3) > 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(text, w / 2, h / 2 + 4); } }, key);
/** Carta vecchia attaccata ai muri: ognuna racconta che qui è successo qualcosa. */
const POSTERS = [['DISPERSO', 'visto l\'ultima volta in cantina', 'orso'], ['CHIUSO', 'per lutto del mastro birraio', 'croce'], ['Doppelbock', 'scura come la notte, dal 1931', 'fusto'], ['VIETATO', 'scendere da soli dopo la chiusura', 'porta'], ['CERCASI', 'barista, turno di notte, vitto escluso', 'mani']];
export const poster = (i) => { const [a, b, k] = POSTERS[i % POSTERS.length]; return label(384, 540, (g, w, h) => {
  const r = mulberry(i * 91 + 5); g.fillStyle = ['#8f8468', '#857c66', '#6e5b36', '#8a7f63', '#7f7759'][i % 5]; g.fillRect(0, 0, w, h); const ink = i === 2 ? '#1c1008' : '#17120d', x = w / 2; g.fillStyle = ink;
  fit(g, a, x, 66, w - 50, i === 2 ? 74 : 82, i === 2 ? '"Grenze Gotisch", serif' : undefined); g.fillRect(28, 108, w - 56, 3);
  g.save(); g.translate(x, 268); if (k === 'orso') { g.fillStyle = '#2a231b'; g.fillRect(-112, -132, 224, 250); g.fillStyle = '#0b0806'; for (const [q, y, rx, ry] of [[0, 90, 96, 92], [0, -18, 62, 60], [-46, -68, 20, 20], [46, -68, 20, 20]]) { g.beginPath(); g.ellipse(q, Math.min(y, 90), rx, y === 90 ? 40 : ry, 0, 0, 7); g.fill(); } g.fillRect(-80, 60, 160, 58); g.fillStyle = '#b9ad8a'; for (const q of [-20, 20]) { g.beginPath(); g.arc(q, -24, 3.2, 0, 7); g.fill(); } } else if (k === 'croce') { g.fillRect(-9, -110, 18, 220); g.fillRect(-60, -56, 120, 18); } else if (k === 'fusto') { g.beginPath(); g.ellipse(0, 0, 84, 104, 0, 0, 7); g.fill(); g.strokeStyle = '#6e5b36'; g.lineWidth = 5; for (const y of [-62, -30, 30, 62]) { g.beginPath(); g.moveTo(-90, y); g.quadraticCurveTo(0, y + 14, 90, y); g.stroke(); } } else if (k === 'porta') { g.fillRect(-70, -112, 140, 224); g.fillStyle = '#5b1a12'; g.save(); g.rotate(-.72); g.fillRect(-140, -12, 280, 24); g.restore(); } else for (let n = 0; n < 5; n++) { g.save(); g.rotate((n - 2) * .16); g.lineWidth = 10 - Math.abs(n - 2) * 1.5; g.strokeStyle = '#3a0f0a'; g.lineCap = 'round'; g.beginPath(); g.moveTo((n - 2) * 24, -100 + Math.abs(n - 2) * 22); g.quadraticCurveTo((n - 2) * 28 + 8, 0, (n - 2) * 22, 104 - Math.abs(n - 2) * 18); g.stroke(); g.restore(); } g.restore();
  g.fillStyle = ink; const ws = b.split(' '), m = Math.ceil(ws.length / 2); fit(g, ws.slice(0, m).join(' '), x, h - 108, w - 60, 40); fit(g, ws.slice(m).join(' '), x, h - 62, w - 60, 40);
  for (let q = 0; q < 26; q++) { const X = r() * w, Y = r() * h, R = 20 + r() * 110, z = g.createRadialGradient(X, Y, 0, X, Y, R); z.addColorStop(0, `rgba(26,15,6,${.12 + r() * .3})`); z.addColorStop(1, 'rgba(26,15,6,0)'); g.fillStyle = z; g.fillRect(0, 0, w, h); } g.strokeStyle = 'rgba(20,12,6,.35)'; g.lineWidth = 2; for (const y of [h * .33, h * .67]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 4); g.stroke(); } g.globalCompositeOperation = 'destination-out'; for (const [X, Y] of [[0, 0], [w, 0], [w, h], [0, h]]) if (r() < .6) { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (X ? -1 : 1) * (20 + r() * 60), Y); g.lineTo(X, Y + (Y ? -1 : 1) * (20 + r() * 60)); g.fill(); }
}, 'po' + i); };
/** Graffi profondi lasciati sul muro. */
export const claws = () => label(512, 512, (g) => { g.lineCap = 'round'; for (let n = 0; n < 4; n++) for (const [w, c, o] of [[15, 'rgba(150,130,100,.35)', 3], [11, 'rgba(6,3,2,.95)', 0]]) { const x = 120 + n * 74; for (let k = 0; k < 26; k++) { const q = k / 26, W = w * Math.sin(Math.min(1, q * 1.15) * 3) + 1; g.lineWidth = Math.max(1, W); g.strokeStyle = c; g.beginPath(); g.moveTo(x + q * 90 + Math.sin(q * 9 + n) * 5 + o, 40 + n * 12 + q * 400); g.lineTo(x + (q + .04) * 90 + Math.sin(q * 9 + .36 + n) * 5 + o, 40 + n * 12 + (q + .04) * 400); g.stroke(); } } }, 'graffi');
/** Sfumatura rotonda per aloni, ombre a terra, fumo. */
export const blob = () => label(128, 128, (g) => { const z = g.createRadialGradient(64, 64, 0, 64, 64, 64); z.addColorStop(0, 'rgba(255,255,255,1)'); z.addColorStop(.35, 'rgba(255,255,255,.55)'); z.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = z; g.fillRect(0, 0, 128, 128); }, 'blob');
export const puddle = (i, foam) => label(256, 256, (g) => {
  const r = mulberry(i * 51 + 9), pts = Array.from({ length: 14 }, (_, k) => { const a = k / 14 * 6.283, q = 78 + r() * 42; return [128 + Math.cos(a) * q, 128 + Math.sin(a) * q]; });
  const path = (s) => { g.beginPath(); for (let k = 0; k <= 14; k++) { const a = pts[k % 14], b = pts[(k + 1) % 14], f = (p) => p.map(v => 128 + (v - 128) * s), A = f(a), B = f(b); k ? g.quadraticCurveTo(...A, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2) : g.moveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); } };
  path(1); g.fillStyle = 'rgba(120,98,66,.8)'; g.fill(); path(.93); g.globalCompositeOperation = 'source-atop'; g.fillStyle = foam ? '#a9aeac' : '#6d4310'; g.fill(); path(.7); g.fillStyle = foam ? '#c4c6c2' : '#7e4f14'; g.fill();
  for (let k = 0; k < 70; k++) { const a = r() * 6.283, q = 40 + r() * 70; g.fillStyle = `rgba(190,170,130,${.2 + r() * .3})`; g.beginPath(); g.arc(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 1 + r() * 5, 0, 7); g.fill(); }
}, 'pu' + i + (foam ? 'f' : ''));
