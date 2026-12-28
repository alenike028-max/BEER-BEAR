import * as THREE from 'three';
import { mulberry } from '../shared/physics.js';
const N = 512, cache = new Map();
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const canvas = (w = N, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const toTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function normalFrom(c, k) {
  const w = c.width, src = c.getContext('2d').getImageData(0, 0, w, w).data, out = canvas(w), g = out.getContext('2d'), im = g.createImageData(w, w), H = (x, y) => src[(((y + w) % w) * w + (x + w) % w) * 4];
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) / 255 * k, dy = (H(x, y + 1) - H(x, y - 1)) / 255 * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; im.data[i] = (dx / l * .5 + .5) * 255; im.data[i + 1] = (dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return toTex(out, false);
}
/** draw(colore, altezza, rnd): disegna le due mappe insieme. */
function make(key, depth, mat, draw) {
  if (cache.has(key)) return cache.get(key);
  const a = canvas(), b = canvas(), g = a.getContext('2d'), h = b.getContext('2d'), r = mulberry([...key].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7)); h.fillStyle = '#888'; h.fillRect(0, 0, N, N); draw(g, h, r);
  for (let i = 0; i < 46; i++) { const x = r() * N, y = r() * N, q = 14 + r() * 70, z = g.createRadialGradient(x, y, 0, x, y, q); z.addColorStop(0, `rgba(${r() < .7 ? '12,7,4' : '255,220,170'},${.05 + r() * .1})`); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const m = new THREE.MeshStandardMaterial({ map: toTex(a), normalMap: normalFrom(b, depth), ...mat }); cache.set(key, m); return m;
}
const planks = (g, h, r, c, ph, pw) => { for (let y = 0, j = 0; y < N; y += ph, j++) for (let x = -pw; x < N + pw; x += pw) { const X = x + (j % 3) * pw / 3, k = .72 + r() * .5; g.fillStyle = shade(c, k); g.fillRect(X, y, pw, ph); h.fillStyle = '#000'; h.fillRect(X, y, pw, ph); const v = 120 + r() * 60 | 0; h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(X + 2, y + 2, pw - 4, ph - 4); for (let i = 0; i < 16; i++) { const yy = y + 3 + r() * (ph - 6); g.strokeStyle = `rgba(20,8,2,${.08 + r() * .22})`; h.strokeStyle = `rgba(0,0,0,.16)`; for (const q of [g, h]) { q.lineWidth = .6 + r() * 1.4; q.beginPath(); q.moveTo(X + 3, yy); q.bezierCurveTo(X + pw * .3, yy + r() * 7 - 3.5, X + pw * .6, yy + r() * 7 - 3.5, X + pw - 3, yy); q.stroke(); } } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(X, y, pw, 2); g.fillRect(X, y, 2, ph); } };
const tiles = (g, h, r, c1, c2, s, round = 5) => { g.fillStyle = '#3a342e'; g.fillRect(0, 0, N, N); h.fillStyle = '#222'; h.fillRect(0, 0, N, N); for (let y = 0; y < N; y += s) for (let x = 0; x < N; x += s) { g.fillStyle = shade(((x + y) / s) % 2 ? c1 : c2, .86 + r() * .26); g.beginPath(); g.roundRect(x + 2, y + 2, s - 4, s - 4, round); g.fill(); const v = 150 + r() * 40 | 0; h.fillStyle = `rgb(${v},${v},${v})`; h.beginPath(); h.roundRect(x + 3, y + 3, s - 6, s - 6, round); h.fill(); } };
const speck = (g, h, r, n, a) => { for (let i = 0; i < n; i++) { const x = r() * N, y = r() * N, s = 1 + r() * 3, d = r() < .5; g.fillStyle = d ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(x, y, s, s); h.fillStyle = d ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.25)'; h.fillRect(x, y, s, s); } };

export const floorMat = (k, venue) => ({
  legno: () => make('f-legno', 2.4, { roughness: .42, envMapIntensity: .9 }, (g, h, r) => planks(g, h, r, '#8a5429', 64, 256)),
  moquette: () => make('f-moq' + venue, 2, { roughness: 1 }, (g, h, r) => { g.fillStyle = '#5c1f2b'; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 64) for (let x = 0; x < N; x += 64) { g.strokeStyle = '#c08a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 32, y + 8); g.lineTo(x + 56, y + 32); g.lineTo(x + 32, y + 56); g.lineTo(x + 8, y + 32); g.closePath(); g.stroke(); g.fillStyle = '#1f4a45'; g.fillRect(x + 26, y + 26, 12, 12); } speck(g, h, r, 14000, .1); }),
  piastrelle: () => make('f-pia', 3, { roughness: .2, envMapIntensity: 1.1 }, (g, h, r) => tiles(g, h, r, '#d9d2bd', '#3c6a68', 64)),
  pietra: () => make('f-pie', 3.2, { roughness: .78 }, (g, h, r) => { g.fillStyle = '#26221f'; g.fillRect(0, 0, N, N); h.fillStyle = '#111'; h.fillRect(0, 0, N, N); for (let y = 0, j = 0; y < N; y += 128, j++) for (let x = -128; x < N; x += 128) { g.fillStyle = shade('#75685a', .75 + r() * .5); h.fillStyle = `rgba(200,200,200,${.6 + r() * .4})`; for (const q of [g, h]) { q.beginPath(); q.roundRect(x + (j % 2) * 64 + 4, y + 4, 120, 120, 18); q.fill(); } } speck(g, h, r, 6000, .12); }),
  cemento: () => make('f-cem', 1.6, { roughness: .5, envMapIntensity: .8 }, (g, h, r) => { g.fillStyle = '#77766f'; g.fillRect(0, 0, N, N); speck(g, h, r, 9000, .09); g.strokeStyle = '#3e3d39'; h.strokeStyle = '#000'; g.lineWidth = h.lineWidth = 5; g.strokeRect(0, 0, N, N); h.strokeRect(0, 0, N, N); g.strokeStyle = 'rgba(20,18,16,.6)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { let x = r() * N, y = r() * N; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo(x += r() * 50 - 25, y += r() * 50 - 18); g.stroke(); } }),
})[k]();

export const wallMat = (v) => make('w-' + v, v === 'bar' ? 3 : 3.6, { roughness: v === 'magazzino' ? .55 : .8 }, (g, h, r) => {
  if (v === 'bar') {
    const top = N * .62; // carta da parati a rombi e boiserie
    g.fillStyle = '#1f5a50'; g.fillRect(0, 0, N, N); for (let y = -32; y < top; y += 64) for (let x = 0; x < N; x += 64) for (const q of [0, 1]) { const X = x + q * 32, Y = y + q * 32; g.strokeStyle = '#d0a24a66'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y + 12); g.quadraticCurveTo(X + 14, Y + 26, X, Y + 46); g.quadraticCurveTo(X - 14, Y + 26, X, Y + 12); g.stroke(); g.fillStyle = '#2c7566'; g.beginPath(); g.arc(X, Y + 30, 6, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.rect(0, top, N, N); g.clip(); h.save(); h.beginPath(); h.rect(0, top, N, N); h.clip(); g.translate(0, 0); planks(g, h, r, '#7a4421', 512, 64); g.restore(); h.restore();
    for (let x = 0; x < N; x += 128) { h.strokeStyle = '#fff'; h.lineWidth = 7; h.strokeRect(x + 18, top + 34, 92, 118); g.strokeStyle = 'rgba(20,8,2,.55)'; g.lineWidth = 4; g.strokeRect(x + 18, top + 34, 92, 118); g.strokeStyle = 'rgba(255,190,120,.25)'; g.strokeRect(x + 22, top + 38, 92, 118); }
    g.fillStyle = '#a5622f'; g.fillRect(0, top - 6, N, 16); h.fillStyle = '#fff'; h.fillRect(0, top - 6, N, 16);
  } else if (v === 'birreria') {
    g.fillStyle = '#4a3a31'; g.fillRect(0, 0, N, N); h.fillStyle = '#222'; h.fillRect(0, 0, N, N);
    for (let y = 0, j = 0; y < N; y += 32, j++) for (let x = -64; x < N; x += 64) { g.fillStyle = shade(r() < .12 ? '#6b4a3a' : '#a4512f', .7 + r() * .55); const q = 130 + r() * 110 | 0; h.fillStyle = `rgb(${q},${q},${q})`; for (const t of [g, h]) { t.beginPath(); t.roundRect(x + (j % 2) * 32 + 2, y + 2, 60, 28, 4); t.fill(); } } speck(g, h, r, 7000, .1);
  } else {
    for (let x = 0; x < N; x += 32) { const z = g.createLinearGradient(x, 0, x + 32, 0), q = h.createLinearGradient(x, 0, x + 32, 0); z.addColorStop(0, '#54655f'); z.addColorStop(.5, '#8a9d92'); z.addColorStop(1, '#54655f'); q.addColorStop(0, '#222'); q.addColorStop(.5, '#ddd'); q.addColorStop(1, '#222'); g.fillStyle = z; h.fillStyle = q; g.fillRect(x, 0, 32, N); h.fillRect(x, 0, 32, N); }
    const t = N * .7; g.fillStyle = '#2f4a4a'; g.fillRect(0, t, N, N); h.fillStyle = '#999'; h.fillRect(0, t, N, N); g.save(); g.beginPath(); g.rect(0, t - 26, N, 30); g.clip(); g.fillStyle = '#1d1d1d'; g.fillRect(0, t - 26, N, 30); g.fillStyle = '#e2ad2b'; for (let x = -40; x < N; x += 64) { g.beginPath(); g.moveTo(x, t + 4); g.lineTo(x + 32, t + 4); g.lineTo(x + 62, t - 26); g.lineTo(x + 30, t - 26); g.fill(); } g.restore();
    for (let i = 0; i < 12; i++) { const x = r() * N, l = 60 + r() * 160, z = g.createLinearGradient(0, 0, 0, l); z.addColorStop(0, 'rgba(130,60,20,.5)'); z.addColorStop(1, 'rgba(130,60,20,0)'); g.fillStyle = z; g.fillRect(x, 0, 6 + r() * 14, l); }
  }
});
export const yardMat = () => make('yard', 3, { roughness: .62, envMapIntensity: .7 }, (g, h, r) => { g.fillStyle = '#43474a'; g.fillRect(0, 0, N, N); speck(g, h, r, 16000, .12); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(10,14,20,.45)'; g.beginPath(); g.ellipse(r() * N, r() * N, 30 + r() * 60, 20 + r() * 30, r() * 3, 0, 7); g.fill(); } });

// --------------------------------------------------------------- scritte e immagini
export function label(w, h, draw, key) { if (key && cache.has(key)) return cache.get(key); const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = toTex(c); if (key) cache.set(key, t); return t; }
export function fit(g, s, x, y, max, size, font = '"Bowlby One", Impact, sans-serif') { let f = size; do g.font = `${f}px ${font}`; while (g.measureText(s).width > max && (f -= 2) > 10); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
export const neon = (text, color, key) => label(1024, 224, (g, w, h) => { g.lineJoin = 'round'; for (const [b, lw, c] of [[50, 10, color], [22, 6, color], [0, 3, '#fff7e0']]) { g.shadowColor = color; g.shadowBlur = b; g.lineWidth = lw; g.strokeStyle = c; let f = 130; do g.font = `${f}px "Bowlby One", Impact, sans-serif`; while (g.measureText(text).width > w - 120 && (f -= 3) > 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(text, w / 2, h / 2 + 4); } }, key);
const POSTERS = [['BEVI', 'E CORRI', '#c9402b', '#f6dfae'], ['OGGI', 'BIRRA', '#1f5a50', '#ffc43a'], ['DOMANI', 'GRATIS', '#e0a21e', '#3a1d10'], ['VIETATO', 'SVENIRE', '#24395f', '#f3e6c8'], ['CERCASI', 'BARISTA', '#f1e2bd', '#8c2f24']];
export const poster = (i) => { const [a, b, bg, fg] = POSTERS[i % POSTERS.length]; return label(256, 360, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = fg; fit(g, a, w / 2, 58, w - 50, 50); fit(g, b, w / 2, h - 52, w - 50, 50); g.fillRect(w / 2 - 44, 128, 80, 130); g.lineWidth = 14; g.beginPath(); g.arc(w / 2 + 42, 192, 30, -1.4, 1.4); g.stroke(); for (const [x, y, r] of [[-34, 128, 22], [-6, 116, 28], [24, 126, 24]]) { g.beginPath(); g.arc(w / 2 + x, y, r, 0, 7); g.fill(); } g.fillStyle = bg; for (const x of [-26, -4, 18]) g.fillRect(w / 2 + x, 158, 8, 80); g.globalAlpha = .12; for (let j = 0; j < 60; j++) { g.fillStyle = j % 2 ? '#000' : '#fff'; g.fillRect((j * 71) % w, (j * 137) % h, 30, 1.5); } }, 'po' + i); };
/** Sfumatura rotonda per aloni, ombre a terra, fumo. */
export const blob = () => label(128, 128, (g) => { const z = g.createRadialGradient(64, 64, 0, 64, 64, 64); z.addColorStop(0, 'rgba(255,255,255,1)'); z.addColorStop(.35, 'rgba(255,255,255,.55)'); z.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = z; g.fillRect(0, 0, 128, 128); }, 'blob');
export const puddle = (i, foam) => label(256, 256, (g) => {
  const r = mulberry(i * 51 + 9), pts = Array.from({ length: 14 }, (_, k) => { const a = k / 14 * 6.283, q = 78 + r() * 42; return [128 + Math.cos(a) * q, 128 + Math.sin(a) * q]; });
  const path = (s) => { g.beginPath(); for (let k = 0; k <= 14; k++) { const a = pts[k % 14], b = pts[(k + 1) % 14], f = (p) => p.map(v => 128 + (v - 128) * s), A = f(a), B = f(b); k ? g.quadraticCurveTo(...A, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2) : g.moveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); } };
  path(1); g.fillStyle = 'rgba(255,240,205,.95)'; g.fill(); path(.93); g.globalCompositeOperation = 'source-atop'; g.fillStyle = foam ? '#e4eef0' : '#d98a14'; g.fill(); path(.7); g.fillStyle = foam ? '#ffffff' : '#eea322'; g.fill();
  for (let k = 0; k < 70; k++) { const a = r() * 6.283, q = 40 + r() * 70; g.fillStyle = `rgba(255,244,214,${.4 + r() * .5})`; g.beginPath(); g.arc(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 1 + r() * 5, 0, 7); g.fill(); }
}, 'pu' + i + (foam ? 'f' : ''));
