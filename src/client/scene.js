import { sight, inSight } from './sight.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Parts, dispose } from './parts.js';
import { furnitureInto, makeTruck, neon } from './props.js';
import { floorMat, wallMat, ceilMat, claws, yardMat, label, fit, poster, blob } from './textures.js';
import { TEAMS, S, W, D, WALL_H, DOOR_W, WALL_T, ROWS, COLS } from '../shared/constants.js';
import { has } from './models.js';
import { clutter } from './furnish.js';
import { mulberry } from '../shared/physics.js';

const THEME = { bar: { lamp: '#ffa04a', trim: '#33211a', ceil: '#5a4c3e', fog: '#070605' }, birreria: { lamp: '#ffac5c', trim: '#38241a', ceil: '#55483c', fog: '#080706' }, magazzino: { lamp: '#c4d6bc', trim: '#2c3432', ceil: '#434845', fog: '#050707' },
  discoteca: { lamp: '#b58ad0', trim: '#1a1420', ceil: '#2a2430', fog: '#070509' }, nave: { lamp: '#e8cfa0', trim: '#4a3524', ceil: '#4c5250', fog: '#05080a' }, castello: { lamp: '#ff9a44', trim: '#33211a', ceil: '#463d33', fog: '#080605' } };
const NEON = [['Birra', '#d8842a'], ['Bier', '#b8362a'], ['Aperto', '#4f9a86'], ['Alla spina', '#d8842a'], ['Bar', '#6f93a8'], ['Ultimo giro', '#b8362a']];
const HX = Math.PI / 2;
const boxUV = (x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i)) / 3.6, p.getY(i) / WALL_H); return g; };
const plane = (x0, x1, z0, z1, y, down, k = 3) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(down ? HX : -HX); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); if (k) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / k, p.getZ(i) / k); } return g; };
const softRect = () => label(64, 64, (g, w) => { const im = g.createImageData(w, w), s = (v) => { const e = Math.min(1, Math.min(v, 1 - v) / .38); return e * e * (3 - 2 * e); }; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) im.data[(y * w + x) * 4 + 3] = 255 * s((x + .5) / w) * s((y + .5) / w); g.putImageData(im, 0, 0); }, 'softrect');
const quad = (w, h, x, y, z, ry, uv) => { const g = new THREE.PlaneGeometry(w, h); if (uv) { const u = g.attributes.uv, [a, b, c, d] = uv; u.setXY(0, a, d); u.setXY(1, c, d); u.setXY(2, a, b); u.setXY(3, c, b); } g.rotateY(ry); g.translate(x, y, z); return g; };
const FACE = { n: [0, -1, 0], s: [0, 1, Math.PI], w: [-1, 0, HX], e: [1, 0, -HX] }; // parete della stanza -> direzione e rotazione di chi la guarda da dentro

export function buildLevel(lv) {
  const root = new THREE.Group(), th = THEME[lv.venue], rnd = mulberry(lv.seed + 1), own = [];
  const mesh = (geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; };
  const mine = (m) => { own.push(m); return m; };
  const wg = [...lv.walls, ...lv.pillars].map(w => boxUV(w.x0, w.x1, 0, WALL_H, w.z0, w.z1)), trim = new Parts(), g = DOOR_W / 2;
  for (const d of lv.doors) {
    const t = WALL_T / 2; wg.push(d.vert ? boxUV(d.x - t, d.x + t, 2.6, WALL_H, d.z - g, d.z + g) : boxUV(d.x - g, d.x + g, 2.6, WALL_H, d.z - t, d.z + t));
    trim.at(d.x, d.z, d.vert ? HX : 0); for (const s of [-1, 1]) { trim.rbox(.18, 2.62, .46, .03, s * g, 1.31, 0, th.trim, { m: 'gloss' }); trim.rbox(.24, .22, .52, .03, s * g, .11, 0, '#1c1310'); } trim.rbox(DOOR_W + .36, .18, .48, .03, 0, 2.62, 0, th.trim, { m: 'gloss' });
  }
  mesh(mergeGeometries(wg), wallMat(lv.venue), true); root.add(trim.group());
  const fl = {}; for (const r of lv.rooms) (fl[r.floor] ||= []).push(plane(r.c * S, r.c * S + S, r.r * S, r.r * S + S, 0, false)); for (const k in fl) mesh(mergeGeometries(fl[k]), floorMat(k, lv.venue));
  mesh(plane(0, W, 0, D, WALL_H, true), ceilMat(lv.venue)); mesh(plane(-70, W + 70, D, D + 70, -.01, false, 5), yardMat());
  // ombra morbida ai piedi di muri e mobili: stacca le forme dal pavimento
  const ao = []; for (const b of [...lv.walls, ...lv.furniture, ...lv.pillars]) ao.push(plane(b.x0 - .42, b.x1 + .42, b.z0 - .42, b.z1 + .42, .012, false, 0)); for (const T of lv.trucks) ao.push(plane(T.x - 2.6, T.x + 2.6, T.z - 3.4, T.z + 5.8, .012, false, 0));
  const am = mesh(mergeGeometries(ao), mine(new THREE.MeshBasicMaterial({ map: softRect(), color: '#000', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }))); am.receiveShadow = false;

  // --- arredi e lampade, stanza per stanza
  const lamps = [], shafts = [], pools = [], inside = new Map();
  for (const r of lv.rooms) {
    const p = new Parts(); for (const f of lv.furniture) if (Math.floor(f.x / S) === r.c && Math.floor(f.z / S) === r.r) furnitureInto(p.at(f.x, f.z, f.rot * HX), f.kind, rnd);
    p.at(r.cx, r.cz); const on = r.lit;
    if (has('botte')) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = x * (S / 2 - .62), Z = z * (S / 2 - .62); if (rnd() < .55 && !lv.furniture.some(f => r.cx + X > f.x0 - .5 && r.cx + X < f.x1 + .5 && r.cz + Z > f.z0 - .5 && r.cz + Z < f.z1 + .5)) { p.cx = x; p.cz = z; clutter(p, rnd, lv.venue, X, Z); } }
    if (lv.venue === 'magazzino') { for (const z of [-3, 3]) { p.box(S, .24, .1, 0, 3.46, z, '#59656a', { m: 'shiny' }); p.box(S, .03, .26, 0, 3.33, z, '#59656a', { m: 'shiny' }); } p.cyl(.16, .16, S, -2, 3.38, 0, '#8c979a', { m: 'shiny', rx: HX }); for (const s of [-1, 1]) { p.rbox(.24, .1, 1.9, .03, s * .9, 3.02, 0, '#d8dedb'); p.cap(.045, 1.6, s * .9, 2.95, 0, on ? '#eafff0' : '#5d6763', { m: on ? 'glow' : 'matte', rx: HX }); for (const z of [-.7, .7]) p.cyl(.01, .01, .5, s * .9, 3.3, z, '#222', {}, 5); } }
    else { for (const z of [-3, 0, 3]) p.rbox(S, .22, .26, .02, 0, WALL_H - .1, z, th.trim); if (lv.venue === 'birreria') { p.cyl(.1, .1, S, 3.4, 3.3, 0, '#c9783a', { m: 'shiny', rx: HX }); for (const z of [-2.4, 2.4]) p.cyl(.14, .14, .16, 3.4, 3.3, z, '#8a4a20', { m: 'shiny', rx: HX }); }
      if (lv.venue === 'nave') for (const z of [-1.6, 1.2]) { p.cyl(.08, .08, S, -3.2 + z * .2, 3.32, 0, z < 0 ? '#c8372a' : '#dfe3dc', { m: 'gloss', rx: HX }); }
      if (lv.venue === 'discoteca') for (const [a, c] of [[.8, '#ff4fa3'], [2.4, '#38d8ff'], [3.9, '#8d4bff'], [5.5, '#ffb52e']]) { const x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; p.cyl(.09, .13, .26, x, 3.12, z, '#14141c', { m: 'gloss', rx: Math.sin(a) * .5, rz: -Math.cos(a) * .5 }); p.sph(.09, x * .97, 3, z * .97, on ? c : '#333', { m: on ? 'glow' : 'matte' }, 12); }
      p.cyl(.012, .012, .8, 0, 3.05, 0, '#111', {}, 5); if (lv.venue === 'discoteca') { p.sph(.34, 0, 2.55, 0, '#dfe8f2', { m: 'shiny', paint: (x, y, z) => ((x * 23 | 0) + (y * 23 | 0) + (z * 23 | 0)) % 2 ? '#8fa0b8' : '#f4f8ff' }, 22); if (on) p.tor(.37, .015, 0, 2.55, 0, '#ff7ad0', { m: 'glow', rx: HX }); }
      else if (lv.venue === 'castello') { p.tor(.62, .05, 0, 2.55, 0, '#4d2d18', { rx: HX }); p.tor(.1, .03, 0, 2.95, 0, '#4a5059', { m: 'shiny' }); for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * .62, z = Math.sin(a) * .62; p.cyl(.035, .035, .16, x, 2.66, z, '#f4ead0'); p.sph(.045, x, 2.79, z, on ? '#ffcf6a' : '#3a332c', { m: on ? 'glow' : 'matte', sy: 1.8 }, 10); if (i % 2) p.cap(.01, .7, x * .5, 2.75, z * .5, '#4a5059', { m: 'shiny', rz: Math.cos(a) * 1, rx: -Math.sin(a) * 1 }); } }
      else if (has('lampada') && lv.venue !== 'nave') { p.put('lampada', 0, 3.58, 0, { s: .88 }); p.sph(.1, 0, 2.42, 0, on ? th.lamp : '#3a332c', { m: on ? 'glow' : 'matte' }, 14); } else p.lat([[.05, .28], [.09, .24], [.12, .18], [.42, .02], [.44, 0]], 0, 2.42, 0, lv.venue === 'bar' ? '#1c6b45' : '#c9783a', { m: lv.venue === 'bar' ? 'gloss' : 'shiny' }, 30); if (['bar', 'birreria', 'nave'].includes(lv.venue)) p.lat([[.42, .015], [.1, .17]], 0, 2.42, 0, on ? '#ffd9a0' : '#5b4c3c', { m: on ? 'lamp' : 'matte' }, 30); if (['bar', 'birreria', 'nave'].includes(lv.venue)) p.sph(.1, 0, 2.47, 0, on ? '#fff0c8' : '#4a3c30', { m: on ? 'glow' : 'matte' }, 14); }
    for (const s of [-1, 1]) { p.box(S - .4, .045, .03, 0, 3.36, s * (S / 2 - .19), r.tint); p.box(.03, .045, S - .4, s * (S / 2 - .19), 3.36, 0, r.tint); }
    const grp = p.group(); root.add(grp); inside.set(r, grp); if (!on) continue; lamps.push({ r, x: r.cx, z: r.cz, flicker: r.flicker || rnd() < .3, ph: rnd() * 9 });
    const c = new THREE.CylinderGeometry(.4, 2.5, 2.45, 28, 1, true); c.translate(r.cx, 1.22, r.cz); shafts.push(c); pools.push(plane(r.cx - 4.2, r.cx + 4.2, r.cz - 4.2, r.cz + 4.2, .016, false, 0));
  }
  const beam = []; const add = (o) => mine(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: th.lamp, ...o }));
  if (shafts.length) { mesh(mergeGeometries(shafts), beam[0] = add({ map: label(4, 128, (x, w, h) => { const z = x.createLinearGradient(0, 0, 0, h); z.addColorStop(0, '#fff'); z.addColorStop(1, '#000'); x.fillStyle = z; x.fillRect(0, 0, w, h); }, 'shaft'), opacity: .035, side: THREE.DoubleSide })).receiveShadow = false; mesh(mergeGeometries(pools), beam[1] = add({ map: blob(), opacity: .07 })).receiveShadow = false; }

  // --- cartelli: il nome della stanza oltre la porta e la via d'uscita
  const names = [...new Set(lv.rooms.map(r => r.name))], RH = 64, H = Math.ceil((names.length + 1) / 2) * RH, slot = (i) => [(i % 2) / 2, 1 - ((i / 2 | 0) + 1) * RH / H, (i % 2) / 2 + .5, 1 - (i / 2 | 0) * RH / H];
  const atlas = label(1024, H, (c) => { [null, ...names].forEach((n, i) => { const x = (i % 2) * 512, y = (i / 2 | 0) * RH; c.fillStyle = n ? '#8d8267' : '#0f4a2c'; c.fillRect(x, y, 512, RH); c.strokeStyle = n ? '#2a2018' : '#a8c8b0'; c.lineWidth = 2; c.strokeRect(x + 6, y + 6, 500, RH - 12); c.fillStyle = n ? '#15100b' : '#c8e6d0'; fit(c, n ? n.toUpperCase() : 'USCITA', x + (n ? 280 : 256), y + 34, n ? 410 : 460, 38); if (n) { c.fillStyle = lv.rooms.find(r => r.name === n).tint; c.fillRect(x + 14, y + 14, 44, RH - 28); } }); });
  const plates = [], exits = [], back = new Parts(), room = (c, r) => lv.rooms[r * COLS + c];
  const put = (list, uv, side, r, w, h, y, off) => { const [dx, dz, ry] = FACE[side]; list.push(quad(w, h, r.cx + dx * (S / 2 - off), y, r.cz + dz * (S / 2 - off), ry, uv)); back.at(r.cx + dx * (S / 2 - off + .035), r.cz + dz * (S / 2 - off + .035), ry).rbox(w + .08, h + .08, .06, .02, 0, y, 0, '#1a1210'); };
  const other = (r, s) => { const [dx, dz] = FACE[s]; return r.c + dx < 0 || r.c + dx >= COLS || r.r + dz < 0 || r.r + dz >= ROWS ? null : room(r.c + dx, r.r + dz); };
  const edge = (r, s) => { if (s === 'n' || s === 'w') return r.sides[s]; const o = other(r, s); return o ? o.sides[s === 's' ? 'n' : 'w'] : (s === 's' && r.steps === 0 ? 'door' : 'wall'); };
  const posters = {}, neons = {}, scars = [];
  for (const r of lv.rooms) for (const s of 'nswe') {
    const e = edge(r, s), o = other(r, s);
    if (e === 'door' && o) put(plates, slot(1 + names.indexOf(o.name)), s, r, 2.3, .3, 2.66, .3);
    if (r.out === s) put(exits, slot(0), s, r, 2.3, .29, 3.06, e === 'open' ? .02 : .21);
    if (e === 'wall') { const [dx, dz, ry] = FACE[s], x = r.cx + dx * (S / 2 - .17), z = r.cz + dz * (S / 2 - .17), k = rnd(); const px = dz ? .55 : 0, pz = dx ? .55 : 0;
      if (k < .5) { const i = rnd() * 5 | 0; (posters[i] ||= []).push(quad(.86, 1.2, x - px, 1.85, z - pz, ry)); if (rnd() < .6) (posters[(i + 2) % 5] ||= []).push(quad(.86, 1.2, x + px, 1.8, z + pz, ry)); }
      else if (k < .64) { const n = NEON[(r.c * 3 + r.r * 5 + (rnd() * 2 | 0)) % NEON.length]; (neons[n[0]] ||= { c: n[1], l: [] }).l.push(quad(2.5, .55, x - dx * .06, 2.25, z - dz * .06, ry)); } else if (k < .8) scars.push(quad(1.5, 1.5, x + dx * .012, 1.7, z + dz * .012, ry)); }
  }
  if (scars.length) mesh(mergeGeometries(scars), mine(new THREE.MeshStandardMaterial({ map: claws(), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
  if (plates.length) mesh(mergeGeometries(plates), mine(new THREE.MeshStandardMaterial({ map: atlas, roughness: .5, emissive: '#fff', emissiveMap: atlas, emissiveIntensity: .1 })));
  const ex = mine(new THREE.MeshBasicMaterial({ map: atlas })); ex.color.setScalar(.9); mesh(mergeGeometries(exits), ex); root.add(back.group(false));
  for (const i in posters) mesh(mergeGeometries(posters[i]), mine(new THREE.MeshStandardMaterial({ map: poster(+i), roughness: .95, transparent: true })));
  for (const n in neons) { const m = add({ map: neon(n, neons[n].c, 'neon' + n), color: '#fff' }); m.color.setScalar(.75); mesh(mergeGeometries(neons[n].l), m).receiveShadow = false; }

  // --- bottigliera finta davanti alla stanza segreta: gira sui cardini quando cede
  let hatch = null; if (lv.secret) { const s = lv.secret, p = new Parts(), w = DOOR_W; p.at(w / 2, 0); furnitureInto(p.at(w / 2, .02), 'bottigliera', rnd); p.at(w / 2, 0); for (let i = 0; i < 6; i++) p.rbox(w / 6 - .015, 2.56, .07, .01, (i - 2.5) * w / 6, 1.29, -.27, i % 2 ? '#3a281b' : '#2f2016'); for (const y of [.5, 2.1]) p.rbox(w - .1, .14, .05, .01, 0, y, -.33, '#241811'); p.rbox(w, .24, .5, .02, 0, 2.46, 0, th.trim); hatch = p.group(); hatch.position.set(s.x - Math.cos(s.rot * HX) * w / 2, 0, s.z + Math.sin(s.rot * HX) * w / 2); hatch.rotation.y = s.rot * HX; hatch.userData.a = lv.secret.open ? 1 : 0; root.add(hatch); }
  // --- cortile
  const y = new Parts(), yd = lv.yard, X = lv.doorX;
  for (const f of lv.fence) { const lx = f.x1 - f.x0, lz = f.z1 - f.z0, al = lx > lz, n = Math.ceil(Math.max(lx, lz) / .42); for (let i = 0; i < n; i++) { const k = (i + .5) / n; y.rbox(al ? .38 : .06, 2.1 + rnd() * .16, al ? .06 : .38, .015, f.x0 + (al ? lx * k : lx / 2), 1.08, f.z0 + (al ? lz / 2 : lz * k), rnd() < .5 ? '#6b4630' : '#573726'); } }
  for (const s of [-1, 1]) { y.cyl(.07, .12, 4.8, X + s * 7, 2.4, D + 4, '#20262b', { m: 'shiny' }); y.cap(.04, .7, X + s * 6.7, 4.75, D + 4, '#20262b', { m: 'shiny', rz: HX }); y.lat([[.08, .3], [.38, 0]], X + s * 6.3, 4.45, D + 4, '#20262b', { m: 'shiny' }); y.sph(.17, X + s * 6.3, 4.5, D + 4, '#ffe3a4', { m: 'glow' }); }
  for (let i = 0; i <= 26; i++) { const k = i / 26, yy = 4.7 - Math.sin(k * Math.PI) * .75; y.sph(.065, X - 7 + k * 14, yy, D + 4, i % 5 === 2 ? '#e0b070' : '#2a241c', { m: i % 5 === 2 ? 'glow' : 'gloss' }, 8); y.box(.56, .015, .015, X - 7 + k * 14, yy + .07, D + 4, '#111', { rz: -Math.cos(k * Math.PI) * -.16 }); }
  furnitureInto(y.at(X - 9, D + 3, 1.2), 'casse', rnd); furnitureInto(y.at(X + 9.5, D + 8, 0), 'pallet', rnd); furnitureInto(y.at(X + 9.6, D + 2, 0), 'botte', rnd); y.at();
  for (let i = 0; i < 34; i++) { const a = -1.35 + i / 33 * 2.7, R = 62 + rnd() * 20, h = 6 + rnd() * 17, w = 5 + rnd() * 5, x = X + Math.sin(a) * R, z = D + 4 + Math.cos(a) * R; y.box(w, h, w, x, h / 2, z, '#07090d'); for (let j = 0; j < 7; j++) if (rnd() < .12) y.box(.5, .7, .1, x + (rnd() - .5) * w * .7, 1 + rnd() * (h - 2), z - Math.cos(a) * (w / 2 + .3), '#ffc66b', { m: 'lamp' }); }
  // pozze sull'asfalto e coni di luce sotto i lampioni
  const wet = []; for (let i = 0; i < 11; i++) { const w = new THREE.CircleGeometry(.5 + rnd() * .9, 26), P = w.attributes.position; for (let j = 1; j < P.count; j++) { const a = (j - 1) / 26 * 6.2832, k = 1 + Math.sin(a * 3 + i) * .12 + Math.sin(a * 2 + i * 2) * .1; P.setXY(j, P.getX(j) * k * 1.5, P.getY(j) * k); } w.rotateX(-HX).rotateY(rnd() * 3).translate(X - 10 + rnd() * 20, .004, D + 1.5 + rnd() * 12); wet.push(w); }
  mesh(mergeGeometries(wet), mine(new THREE.MeshStandardMaterial({ color: '#12161c', roughness: .34, metalness: .1, envMapIntensity: 1.6, polygonOffset: true, polygonOffsetFactor: -2 })));
  mesh(mergeGeometries([-1, 1].map(s => new THREE.CylinderGeometry(.3, 2.7, 4.3, 28, 1, true).translate(X + s * 6.3, 2.2, D + 4))), add({ map: label(4, 128, (x, w, h) => { const z = x.createLinearGradient(0, 0, 0, h); z.addColorStop(0, '#fff'); z.addColorStop(1, '#000'); x.fillStyle = z; x.fillRect(0, 0, w, h); }, 'shaft'), color: '#ffb266', opacity: .06, side: THREE.DoubleSide })).receiveShadow = false;
  const outside = [y.group()]; root.add(outside[0]); mesh(mergeGeometries([boxUV(0, X - g - .16, 0, WALL_H, D + .15, D + .2), boxUV(X + g + .16, W, 0, WALL_H, D + .15, D + .2), boxUV(X - g - .2, X + g + .2, 2.7, WALL_H, D + .15, D + .2), boxUV(0, W, WALL_H, WALL_H + 2, D - .3, D + .2)]), wallMat(lv.venue === 'bar' ? 'birreria' : lv.venue)); // facciata
  const sg = mesh(quad(8.4, 1.84, X, 4.6, D + .4, 0), add({ map: neon(lv.name, '#c8702a', null), color: '#fff' })); own.push(sg.material.map); sg.material.color.setScalar(.95); root.add(new Parts().rbox(8.8, 1.5, .1, .05, X, 4.6, D + .28, '#14101a', { m: 'gloss' }).group());
  const sky = mesh(new THREE.SphereGeometry(150, 24, 16), mine(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(vec3(.022,.026,.03),vec3(.003,.005,.01),smoothstep(0.,.5,y));vec3 g=floor(d*110.);float s=step(.9965,h(g))*smoothstep(.5,.0,length(fract(d*110.)-.5));c+=s*vec3(.3,.32,.35)*smoothstep(.05,.3,y);float m=dot(d,normalize(vec3(.42,.5,.9)));c+=vec3(.62,.6,.52)*smoothstep(.9982,.9986,m)+vec3(.09,.1,.11)*pow(max(m,0.),26.);gl_FragColor=vec4(c,1.);}' }))); sky.position.set(X, 0, D); sky.receiveShadow = false;
  // --- furgone con zona di carico
  const trucks = lv.trucks.map((T, i) => { const o = makeTruck(); o.root.position.set(T.x, 0, T.z); root.add(o.root); outside.push(o.root); o.b = o.v = 0; return o; });
  const beams = trucks.flatMap(truck => [-1, 1].map(s => { const c = new THREE.Mesh(new THREE.ConeGeometry(1.7, 7, 24, 1, true).translate(0, -3.5, 0).rotateX(-HX - .06), add({ map: label(4, 64, (x, w, h) => { const z = x.createLinearGradient(0, 0, 0, h); z.addColorStop(0, '#aaa'); z.addColorStop(.75, '#000'); x.fillStyle = z; x.fillRect(0, 0, w, h); }, 'beam'), color: '#ffd9a0', opacity: .1, side: THREE.DoubleSide })); c.position.set(s * 1.15, 1.02, 5); truck.root.add(c); return c; }));
  const zoneMats = lv.trucks.map(({ zone: z }, i) => { const zoneMat = add({ map: label(128, 192, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 7; c.setLineDash([22, 12]); c.strokeRect(6, 6, w - 12, h - 12); c.setLineDash([]); c.lineWidth = 12; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(34, 66 + i * 34); c.lineTo(64, 42 + i * 34); c.lineTo(94, 66 + i * 34); c.stroke(); } }, 'zone'), color: lv.trucks.length > 1 ? TEAMS[i][1] : '#8fae8a' }), zone = new THREE.Mesh(new THREE.PlaneGeometry(z.x1 - z.x0, z.z1 - z.z0).rotateX(-HX).rotateY(Math.PI), zoneMat); zone.position.set((z.x0 + z.x1) / 2, .16, (z.z0 + z.z1) / 2); root.add(zone); return zoneMat; });
  let seen = null;
  return { root, lamps, trucks,
    /** Accende solo le stanze che si vedono da (x, z). */
    look(x, z, far, all) { seen = all ? null : sight(lv, edge, x, z, far); for (const [r, g] of inside) g.visible = !seen || seen.has(r); const o = inSight(lv, seen, lv.doorX, D + 6, 0); for (const g of outside) g.visible = o; },
    sees: (x, z, pad) => inSight(lv, seen, x, z, pad), lit: (r) => !seen || seen.has(r),
    truck: trucks[0], color: new THREE.Color(th.lamp), fog: th.fog, room: (x, zz) => x > 0 && x < W && zz > 0 && zz < D ? room(Math.floor(x / S), Math.floor(zz / S)) : null, edge, other,
    power(k) { if (beam[0]) { beam[0].opacity = .035 * k; beam[1].opacity = .07 * k; } },
    thump(i = 0) { (trucks[i] || trucks[0]).v -= 1.3; },
    update(dt, t, holding) { if (hatch && lv.secret.open && hatch.userData.a < 1) { const a = hatch.userData.a = Math.min(1, hatch.userData.a + dt * 1.1); hatch.rotation.y = lv.secret.rot * HX + (1 - (1 - a) ** 3) * 1.62; } for (const q of trucks) { q.v += (-q.b * 190 - q.v * 7) * dt; q.b += q.v * dt; q.root.position.y = Math.max(-.14, q.b); q.root.rotation.z = q.b * .12 + Math.sin(t * 38) * .0009; } for (const m of zoneMats) m.opacity = holding ? .35 + Math.sin(t * 3) * .12 : .08; for (const b of beams) b.material.opacity = .09 + Math.sin(t * 31) * .008; },
    dispose() { for (const m of own) m.dispose(); atlas.dispose(); dispose(root); root.removeFromParent(); } };
}
