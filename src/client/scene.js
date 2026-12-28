import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Parts, dispose } from './parts.js';
import { furnitureInto, makeTruck } from './models.js';
import { S, W, D, WALL_H, DOOR_W, WALL_T } from '../shared/constants.js';
import { mulberry } from '../shared/physics.js';

const THEME = {
  bar:       { low: '#5a3320', up: '#2c5a4a', floor: '#6d4427', lamp: '#ffb765', trim: '#3a2015' },
  birreria:  { low: '#7a3f2c', up: '#8f4c35', floor: '#8a7660', lamp: '#ffc981', trim: '#4a2c1a' },
  magazzino: { low: '#5f6a63', up: '#7c857b', floor: '#5b5c58', lamp: '#d9ecd0', trim: '#3a3f3c' },
};
const texCache = new Map();
function tex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h, mulberry(key.length * 97 + 5));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const grime = (g, w, h, r, n = 40) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = 10 + r() * 50, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, 'rgba(15,8,4,.16)'); a.addColorStop(1, 'rgba(15,8,4,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, q * 2, q * 2); } };
const wallTex = (v) => tex('wall' + v, 512, 512, (g, w, h, r) => {
  const t = THEME[v];
  if (v === 'bar') { // boiserie sotto, carta a righe sopra
    for (let x = 0; x < w; x += 32) { g.fillStyle = shade(t.up, x % 64 ? 1 : .82); g.fillRect(x, 0, 32, h); }
    g.fillStyle = t.low; g.fillRect(0, h * .64, w, h); for (let x = 0; x < w; x += 128) { g.fillStyle = shade(t.low, .7); g.fillRect(x, h * .64, 6, h); g.strokeStyle = shade(t.low, 1.35); g.lineWidth = 3; g.strokeRect(x + 22, h * .7, 90, h * .22); }
    g.fillStyle = shade(t.low, 1.4); g.fillRect(0, h * .625, w, 10);
  } else if (v === 'birreria') { // mattoni
    g.fillStyle = '#3b2620'; g.fillRect(0, 0, w, h);
    for (let y = 0, j = 0; y < h; y += 32, j++) for (let x = -64; x < w; x += 64) { g.fillStyle = shade(t.up, .75 + r() * .45); g.fillRect(x + (j % 2) * 32 + 2, y + 2, 60, 28); }
  } else { // lamiera e fascia di sicurezza
    for (let x = 0; x < w; x += 16) { g.fillStyle = shade(t.up, x % 32 ? .85 : 1); g.fillRect(x, 0, 16, h); }
    g.fillStyle = t.low; g.fillRect(0, h * .7, w, h); for (let x = -40; x < w; x += 64) { g.fillStyle = '#d1a22c'; g.beginPath(); g.moveTo(x, h * .7); g.lineTo(x + 32, h * .7); g.lineTo(x + 52, h * .66); g.lineTo(x + 20, h * .66); g.fill(); }
  }
  grime(g, w, h, r);
});
const floorTex = (v) => tex('floor' + v, 512, 512, (g, w, h, r) => {
  const c = THEME[v].floor;
  if (v === 'bar') for (let y = 0, j = 0; y < h; y += 64, j++) for (let x = -256; x < w; x += 256) { g.fillStyle = shade(c, .75 + r() * .4); g.fillRect(x + (j % 3) * 90, y, 254, 62); }
  else if (v === 'birreria') for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = shade((x + y) % 128 ? c : '#5a3a2c', .85 + r() * .25); g.fillRect(x + 1, y + 1, 62, 62); }
  else { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.07)`; g.fillRect(r() * w, r() * h, 3, 3); } g.strokeStyle = '#3c3d3a'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }
  grime(g, w, h, r);
});
const yardTex = () => tex('yard', 256, 256, (g, w, h, r) => { g.fillStyle = '#3d4038'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,22,18' : '120,115,90'},.25)`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } });

const boxUV = (x0, x1, y0, y1, z0, z1) => { // scatola con texture a scala di mondo
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, (Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i)) / 3.6, p.getY(i) / WALL_H);
  return g;
};
const plane = (x0, x1, z0, z1, y, down, k = 3) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(down ? Math.PI / 2 : -Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / k, p.getZ(i) / k); return g; };

function sign(text) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#1a1016'; g.fillRect(0, 0, 1024, 192); g.strokeStyle = '#ffb52e'; g.lineWidth = 8; g.strokeRect(14, 14, 996, 164);
  let f = 104; do g.font = `${f}px "Bowlby One", sans-serif`; while (g.measureText(text).width > 930 && (f -= 4) > 30);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff8a1e'; g.shadowBlur = 26; g.fillStyle = '#ffd98a'; g.fillText(text, 512, 102); g.fillText(text, 512, 102);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildLevel(lv) {
  const root = new THREE.Group(), th = THEME[lv.venue], rnd = mulberry(lv.seed + 1);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: .9, ...o });
  const mesh = (geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; };
  const wg = [...lv.walls, ...lv.pillars].map(w => boxUV(w.x0, w.x1, 0, WALL_H, w.z0, w.z1));
  const trim = new Parts(), g = DOOR_W / 2;
  for (const d of lv.doors) { // architravi e cornici
    const t = WALL_T / 2; wg.push(d.vert ? boxUV(d.x - t, d.x + t, 2.7, WALL_H, d.z - g, d.z + g) : boxUV(d.x - g, d.x + g, 2.7, WALL_H, d.z - t, d.z + t));
    trim.at(d.x, d.z, d.vert ? Math.PI / 2 : 0); for (const s of [-1, 1]) trim.box(.14, 2.7, .42, s * g, 1.35, 0, th.trim); trim.box(DOOR_W + .28, .16, .42, 0, 2.7, 0, th.trim);
  }
  mesh(mergeGeometries(wg), std({ map: wallTex(lv.venue) }), true); root.add(trim.group());
  mesh(plane(0, W, 0, D, 0, false), std({ map: floorTex(lv.venue), roughness: .6 }));
  mesh(plane(0, W, 0, D, WALL_H, true), std({ color: shade(th.trim, .8) }));
  mesh(plane(-60, W + 60, D, D + 70, -.01, false), std({ map: yardTex() }));

  // arredi fusi stanza per stanza (il culling lavora per stanza)
  const lamps = [];
  for (const r of lv.rooms) {
    const p = new Parts();
    for (const f of lv.furniture) if (Math.floor(f.x / S) === r.c && Math.floor(f.z / S) === r.r) furnitureInto(p.at(f.x, f.z, f.rot * Math.PI / 2), f.kind, rnd);
    p.at(r.cx, r.cz); for (const z of [-3, 0, 3]) p.box(S, .2, .22, 0, WALL_H - .1, z, th.trim);
    if (lv.venue === 'magazzino') { p.box(1.6, .08, .3, 0, 3.15, 0, '#444'); p.box(1.5, .04, .2, 0, 3.1, 0, r.lit ? '#f2ffe6' : '#565a52', { m: r.lit ? 'glow' : 'matte' }); for (const s of [-.6, .6]) p.cyl(.015, .015, .4, s, 3.35, 0, '#222', {}, 5); }
    else { p.cyl(.015, .015, .9, 0, 3.15, 0, '#111', {}, 5); p.cyl(.08, .4, .28, 0, 2.62, 0, lv.venue === 'bar' ? '#2f6b3c' : '#a05a2c'); p.sph(.12, 0, 2.5, 0, r.lit ? '#ffe3a8' : '#4a3c30', { m: r.lit ? 'glow' : 'matte' }, 10); }
    root.add(p.group()); if (r.lit) lamps.push({ x: r.cx, z: r.cz, flicker: r.flicker, ph: rnd() * 9 });
  }
  // cortile
  const y = new Parts(), yd = lv.yard;
  for (const f of lv.fence) { const lx = f.x1 - f.x0, lz = f.z1 - f.z0, n = Math.ceil(Math.max(lx, lz) / .5); for (let i = 0; i < n; i++) { const k = (i + .5) / n; y.box(lx > lz ? .44 : .08, 2.1 + rnd() * .25, lx > lz ? .08 : .44, f.x0 + (lx > lz ? lx * k : lx / 2), 1.1, f.z0 + (lx > lz ? lz / 2 : lz * k), rnd() < .5 ? '#5a4030' : '#4b3527'); } }
  for (const s of [-1, 1]) { y.cyl(.07, .1, 4.6, lv.doorX + s * 7, 2.3, D + 4, '#2a2d31'); y.box(.7, .12, .4, lv.doorX + s * 6.8, 4.6, D + 4, '#2a2d31'); y.box(.55, .04, .3, lv.doorX + s * 6.8, 4.53, D + 4, '#ffe0a0', { m: 'glow' }); }
  furnitureInto(y.at(lv.doorX - 9, D + 3, 1.2), 'casse', rnd); furnitureInto(y.at(lv.doorX + 9.5, D + 8, 0), 'pallet', rnd); furnitureInto(y.at(lv.doorX + 9.6, D + 2, 0), 'botte', rnd);
  y.at(); root.add(y.group());
  const truck = makeTruck(); truck.position.set(lv.truck.x, 0, lv.truck.z); root.add(truck);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.4), new THREE.MeshBasicMaterial({ map: sign(lv.name.toUpperCase()) })); sg.position.set(lv.doorX, 4.35, D + .25); root.add(sg);
  mesh(boxUV(yd.x0 - 4 < 0 ? 0 : 0, W, WALL_H, WALL_H + 1.8, D - .3, D + .1), std({ map: wallTex(lv.venue) }));

  const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: '#f7e6b5', fog: false })); moon.position.set(lv.doorX + 30, 38, -50); root.add(moon);
  return { root, lamps, color: new THREE.Color(th.lamp), dispose() { dispose(root); sg.material.map.dispose(); root.removeFromParent(); } };
}

/** Piccole particelle a cubetti: schiuma, schegge, scintille. */
export class Fx {
  constructor(scene) {
    this.n = 260; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), this.n); this.m.frustumCulled = false;
    this.p = Array.from({ length: this.n }, () => ({ life: 0 })); this.k = 0; this.o = new THREE.Object3D(); this.c = new THREE.Color();
    for (let i = 0; i < this.n; i++) this.m.setColorAt(i, this.c); scene.add(this.m);
  }
  burst(x, y, z, n, colors, power = 3, size = .06) {
    for (let i = 0; i < n; i++) { const q = this.p[this.k], a = Math.random() * 6.28, v = Math.random() * power; Object.assign(q, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + Math.random() * power, life: .5 + Math.random() * .7, s: size * (.5 + Math.random()) }); this.m.setColorAt(this.k, this.c.set(colors[i % colors.length])); this.k = (this.k + 1) % this.n; }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    this.p.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .03) { q.y = .03; q.vy *= -.4; q.vx *= .8; q.vz *= .8; } }
      this.o.position.set(q.x || 0, q.y || 0, q.z || 0); this.o.scale.setScalar(q.life > 0 ? q.s * Math.min(1, q.life * 3) : 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
