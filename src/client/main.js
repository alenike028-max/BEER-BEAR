import './style.css';
import * as THREE from 'three';
import * as K from '../shared/constants.js';
import { generateLevel } from '../shared/level.js';
import { moveCircle, segBlocked } from '../shared/physics.js';
import { reach, facing, nearCart } from '../shared/reach.js';
import { EVENTS } from '../shared/chaos.js';
import { BREWS } from '../shared/brews.js';
import { XRay } from './xray.js';
import { Patrons, makeGuest, say } from './patrons.js';
import { Photo } from './photo.js';
import { GUESTS } from '../shared/guests.js';
import { Surprise } from './surprise.js';
import { BossFx } from './bosses.js';
import { find, EMOTES, BEAR } from '../shared/looks.js';
import { makeGfx, QUALITY } from './gfx.js';
import { FACES } from './faces.js';
import { buildLevel } from './scene.js';
import { ready as models } from './models.js';
import { ready as bodies } from './bodies.js';
import { unlock as unlockRoom, hits as secretHits } from '../shared/secret.js';
import { Fx, Puddles, groundShadow } from './fx.js';
import { mug, itemModel } from './props.js';
import { makeBear, makeGhost, makeMonster } from './characters.js';
import { Parts, MATC, fur, outlineMat } from './parts.js';
import { Sound } from './audio.js';
import { Score, mood } from './score.js';
import { Voice } from './voice.js';
import { Chat } from './chat.js';
import { MapView, pct, text } from './hud.js';
import { led } from './led.js';
import { UI, esc, foeHtml, FOES } from './ui.js';
import { Panels, ask, flash } from './panels.js';
import { Input } from './input.js';
import { RingFx, Vote, roleHtml } from './versus.js';
import { Held, HELP } from './held.js';
import { Social } from './social.js';
import { Lesson } from './lesson.js';
import { me as acc, store } from './account.js';
import { daily } from '../shared/daily.js';
import { connectLocal, connectServer, hostPeer, joinPeer } from './net.js';

const $ = (id) => document.getElementById(id), D = K.D, { ITEMS, fwd } = K;
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const opt = { q: 'media', sens: clamp(Number(store.get('sens')) || 1, .3, 2.5), calm: store.get('calm') ? store.get('calm') === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches };

// --------------------------------------------------------------- scena
const STEPS = Object.keys(QUALITY);
/** La grafica di partenza dipende dalla scheda video. Se l'hai scelta tu nelle Opzioni, resta la tua. */
const gfx = makeGfx($('view'), (card) => { const old = store.get('q'), best = card.soft ? 'minima' : card.weak || matchMedia('(hover: none) and (pointer: coarse)').matches ? 'bassa' : 'media'; return opt.q = QUALITY[old] ? store.get('qm') === '1' ? old : STEPS[Math.min(STEPS.indexOf(old), STEPS.indexOf(best))] : best; }), { renderer, scene, cam, post, render, resize, set: setQ } = gfx;
const hemi = new THREE.HemisphereLight('#76899a', '#1c1814', .24); scene.add(hemi);
const spot = (int, shadow, size) => { const l = new THREE.SpotLight('#fff1da', int, 34, .56, .6, 1.05); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(size, size); l.shadow.bias = -.0005; l.shadow.normalBias = .03; l.shadow.camera.near = .25; l.shadow.radius = 3; } scene.add(l, l.target); return l; };
/** Il fascio di una torcia vera: centro caldo, anelli e bordo irregolare. */
const cookie = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const z = g.createRadialGradient(128, 128, 0, 128, 128, 126); for (const [k, v] of [[0, 255], [.16, 235], [.24, 150], [.36, 128], [.5, 132], [.62, 84], [.8, 48], [.93, 26], [1, 0]]) z.addColorStop(k, `rgb(${v},${v * .95 | 0},${v * .86 | 0})`); g.fillStyle = z; g.fillRect(0, 0, 256, 256); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; })();
const torch = spot(12, true, 512), others = [spot(0), spot(0), spot(0)];
// la lampada più vicina e la luna fanno ombra: danno peso a mobili, orsi e furgone
const over = spot(0, true, 512); over.angle = 1.15; over.penumbra = .9; over.distance = 12; over.shadow.autoUpdate = false;
const moon = new THREE.DirectionalLight('#9dbcff', 0); moon.castShadow = true; moon.shadow.autoUpdate = false; moon.shadow.bias = -.0006; moon.shadow.normalBias = .05; moon.shadow.radius = 4; Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 }); scene.add(moon, moon.target);
function lights() { const Q = QUALITY[opt.q]; for (const [l, n] of [[torch, Q.shadow || 512], [over, Q.lamp || 512], [moon, Q.moon || 512]]) if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.needsUpdate = true; } over.visible = !!Q.lamp; rim.visible = !Q.lite; torch.castShadow = !!Q.shadow; yardL[1].visible = !Q.lite; yardL[0].intensity = Q.lite ? 40 : 26; if (glows[1]) glows[1].visible = !Q.lite; lamps.forEach((l, i) => { l.visible = i < Q.lights; if (!l.visible) { l.intensity = 0; l.userData.r = null; } }); over.castShadow = !!Q.lamp; moon.castShadow = !!Q.moon; }
torch.map = cookie;
const lamps = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#fff', 0, 13, 1); scene.add(l); return l; });
const yardL = [-1, 1].map(() => { const l = new THREE.PointLight('#ffb266', 26, 22, 1.5); scene.add(l); return l; });
const rim = new THREE.DirectionalLight('#7f97a8', .1); rim.position.set(12, 20, 16); scene.add(rim);
const glows = [0, 1].map(() => { const l = new THREE.PointLight('#fff4c8', 0, 20, 1); scene.add(l); return l; });
lights();
const fx = new Fx(scene), snd = new Sound(), puds = new Puddles(scene), map = new MapView(), surprise = new Surprise(scene), bossFx = new BossFx(scene), ringFx = new RingFx(scene), patrons = new Patrons(scene), photo = new Photo({ renderer, scene, torch, resize, done: () => ui.draw() });
// luccichio sugli oggetti da prendere: ambra la birra, verde acqua i valori
const GN = 200, gp = new Float32Array(GN * 3), gc = new Float32Array(GN * 4), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('aC', new THREE.BufferAttribute(gc, 4));
const glint = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: fx.u.h }, vertexShader: 'attribute vec4 aC;varying vec4 c;uniform float h;void main(){c=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=.09*h/max(.6,-m.z);}', fragmentShader: 'varying vec4 c;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,length(p));gl_FragColor=vec4(mix(c.rgb,vec3(1.,.85,.6),.6),a*a*c.a);}' })); glint.frustumCulled = false; scene.add(glint);

// zampe e pancia in prima persona
const paws = new THREE.Group(), belly = new THREE.Group(); cam.add(paws); scene.add(belly); let pawL, pawR;
const sipMug = new THREE.Group(); { const p = new Parts(MATC); mug(p, 0, 0, 0, 1.15); sipMug.add(p.group(false)); sipMug.position.set(.1, -.8, -.5); }
function dressMe() {
  paws.clear(); belly.clear(); paws.add(sipMug); const F = find('fur', acc.look.fur).c, C = find('suit', acc.look.suit).c;
  const paw = (s) => { const g = new THREE.Group(), h = new Parts(MATC), p = new Parts(MATC); h.cap(.085, .3, 0, 0, .1, F, { rx: Math.PI / 2 }); h.sph(.105, 0, 0, -.15, F); for (let i = -1; i <= 1; i++) { h.sph(.043, i * .062, .01, -.24, F, {}, 12); p.cyl(.002, .013, .05, i * .062, .012, -.3, '#1a1210', { m: 'gloss', rx: -Math.PI / 2 - .3 }, 8); } const f = fur(h, .026, 95); f.castShadow = false; g.add(f, p.group(false)); paws.add(g); return g; };
  pawL = paw(-1); pawR = paw(1); paws.scale.setScalar(.82);
  const b = new Parts(MATC); b.sph(.52, 0, .8, 0, C, { sy: .85 }, 30); b.sph(.4, 0, 1.02, 0, F, { sy: .6 }, 26); for (const s of [-1, 1]) b.box(.08, .5, .02, s * .17, 1.02, -.36, C, { rx: .55 }); belly.add(b.group(false));
}

// --------------------------------------------------------------- stato
let conn = null, myId = null, meta = null, lv = null, built = null, snap = null, t = 0, gained = 0, target = null, bigMap = false, third = 0;
snd.light = !!QUALITY[opt.q].lite; snd.wall = (x, z) => playing() && !seesMe(x, z);
const held = new Held(), items = new Map(), bears = new Map(), marks = []; let mons = [];
const me = { x: 0, z: 0, vx: 0, vz: 0, ix: 0, iz: 0, yaw: 0, pitch: 0, stam: 1, winded: false, step: 0, roll: 0, eye: 1.5, shake: 0, hurt: 0, sip: 0, lunge: 0, noise: 0, speed: 0, emote: 0 };
let role = null, sabo = 0, saboMax = 1, relock = 0; const mode = () => meta?.mode || 'notte', voting = () => !!snap?.vo && playing(), teamOf = (id) => mode() === 'duello' ? meta.players.find(p => p.id === id)?.team ?? 0 : 0;
const tune = new Score(snd, clamp(Number(store.get('mus') ?? .6), 0, 1));
const keys = new Set(); let locked = false, free = false, paused = false;
const mine = () => snap?.p.find(p => p.id === myId), playing = () => meta?.phase === 'playing', act = (m) => conn?.send(m);
const voice = new Voice((w) => { if (playing()) act({ t: 'spell', id: w }); }, (tr) => chat.setTrack(tr)), chat = new Chat(snd, act); chat.on = store.get('voci') !== '0'; { const n = (k, d, m) => clamp(Number(store.get(k) ?? d), 0, m); snd.level(n('vol', 1, 1)); chat.vol = n('vociv', 1, 2); voice.ptt = store.get('ptt') === '1'; voice.dev = store.get('dev') || ''; }

function setLevel(seed, night, crew, how, quota) {
  built?.dispose(); lv = generateLevel(seed, night, crew, how); if (quota) lv.quota = quota; built = buildLevel(lv); scene.add(built.root); map.reset(lv); map.edge = built.edge; built.truck.screen(0, lv.quota.litres, 0, lv.quota.money);
  yardL.forEach((l, i) => l.position.set(lv.doorX + (i ? 6.3 : QUALITY[opt.q].lite ? -2 : -6.3), 4.2, D + 4)); lamps.forEach(l => { l.color.copy(built.color); l.intensity = 0; l.userData.r = null; }); over.color.copy(built.color); moon.position.set(lv.doorX + 13, 17, D + 32); moon.target.position.set(lv.doorX, 0, D + 4); moon.shadow.needsUpdate = true; rim.target.position.set(lv.doorX, 0, D); scene.add(rim.target);
  for (const it of items.values()) it.obj.removeFromParent(); items.clear(); for (const m of mons) { m.root.removeFromParent(); } mons = []; trail.length = 0; bossFx.clear(); patrons.seen.clear(); prep();
}
/** I modelli veri arrivano mentre il menu è già aperto: si rifà la stanza senza toccare la partita. */
models.then((ok) => { if (!ok || !lv) return; const old = built; built = buildLevel(lv); scene.add(built.root); map.edge = built.edge; old.dispose(); for (const it of items.values()) { const o = it.obj; it.obj = itemModel(it.kind, it.tint); it.obj.position.copy(o.position); it.obj.rotation.copy(o.rotation); scene.add(it.obj); o.removeFromParent(); scene.add(it.sh); it.obj.addEventListener('removed', () => it.sh.removeFromParent()); } });
function myTruck() { const T = lv?.trucks[teamOf(myId)]; if (T) { lv.truck = T; lv.zone = T.zone; } } // nella sfida a squadre ognuno ha il suo
function setItem(a) {
  const [id, kind, x, y, z, yaw, value, litres, loaded, by, hp, cart, fuse, ch] = a; let it = items.get(id);
  if (!it) { const o = snap?.p.find(p => !p.a && Math.hypot(p.x - x, p.z - z) < 3), who = meta?.players.find(p => p.id === o?.id); const tint = kind === 'peluche' ? K.COLORS[who?.color ?? 0] : '#ffffff'; it = { id, kind, tint, obj: itemModel(kind, tint) }; const s = groundShadow(ITEMS[kind].r * 3.4, .5); it.sh = s; scene.add(s); it.obj.addEventListener('removed', () => s.removeFromParent()); it.obj.position.set(x, y, z); it.obj.rotation.y = yaw; scene.add(it.obj); items.set(id, it); }
  Object.assign(it, { x, y, z, yaw, value, litres, loaded: !!loaded, tk: loaded - 1, by, hp, cart, fuse, ch });
}
const stock = () => { const l = []; for (const it of items.values()) if (it.kind === 'carrello') { it.cargo = []; l.push(it); } for (const it of items.values()) if (it.cart) items.get(it.cart)?.cargo.push(it.id); return l; };
function onMsg(m) {
  if (m.t === 'you') myId = m.id;
  else if (m.t === 'err') quit(m.msg);
  else if (m.t === 'rtc') chat.signal(m.from, m.d);
  else if (m.t === 'tp') { me.x = m.x; me.z = m.z; me.ix = me.iz = me.vx = me.vz = 0; if ('yaw' in m) { me.yaw = m.yaw; me.pitch = 0; } }
  else if (m.t === 'ruolo') { role = m.r; sabo = saboMax = 20; }
  else if (m.t === 'sabo') { sabo = saboMax = m.cd; snd.play('sputa', null, { vol: .4 }); toast(m.k === 'evt' ? 'Guaio in arrivo. Nessuno sa che sei stato tu.' : `Sparito dal furgone: ${ITEMS[m.k].name}.`, 3); }
  else if (m.t === 'imp') { me.ix += m.vx; me.iz += m.vz; me.shake = .5; }
  else if (m.t === 'level') { setLevel(m.seed, m.night, m.crew, m.mode, m.quota); if (m.quota) lesson.start(lv); myTruck(); m.items.forEach(setItem); stock(); puds.set(m.puddles); }
  else if (m.t === 'meta') { const was = meta?.phase; meta = m; myTruck(); chat.ice = acc.cfg.ice || []; chat.sync(myId, m.players.map(p => p.id)); if (was !== m.phase) phase(m.phase, was); ui.draw(); }
  else if (m.t === 's') { snap = m; if (m.so && lv?.secret && !lv.secret.open) unlockRoom(lv); m.i.forEach(setItem); m.gone?.forEach(id => { items.get(id)?.obj.removeFromParent(); items.delete(id); }); stock(); if (m.pd) puds.set(m.pd); for (const e of m.ev) event(e); ballot(); if (lesson.show(playing() ? m.gu : null)) snd.play('coin'); hud(); }
}
const START = { traditore: () => `Riempite il furgone: ${lv.quota.litres} litri e ${lv.quota.money} €. Le votazioni arrivano da sole.`, duello: () => `Sei nei ${K.TEAMS[teamOf(myId)][0]}: riempi il tuo furgone. Un euro vale 1 punto, un litro 10.`, rissa: () => 'Panciate (clic), bottiglie e birre agitate (R). Resta dentro il cerchio!' };
const vote = new Vote((id) => { act({ t: 'vota', id }); snd.play('tap'); });
function ballot() { // il gioco si ferma: il mouse serve per votare, poi si riprende da dove si era
  const was = vote.open; vote.show(playing() ? snap?.vo : null, meta, myId, snap?.ou || [], colorOf, inp.mode === 'mouse'); if (was === vote.open) return;
  if (vote.open) { keys.clear(); inp.reset(); bigMap = false; setPause(false); unlock(); } else if (playing() && inp.mode === 'mouse' && !free && !locked) { relock = performance.now(); try { $('view').requestPointerLock?.()?.catch?.(() => {}); } catch { /* si riprende con un clic */ } }
}
/** Chi c'era stanotte, per farlo spuntare nella foto: prima il boss, poi mostri e clienti diversi tra loro. */
const foes = () => [...new Set([lv.boss, ...mons.filter(Boolean).map(m => m.kind), ...patrons.seen].filter(Boolean))];
/** Quando c'è già altra musica nel locale, la colonna sonora tace. */
const jukebox = () => { const f = snap.fx; return f?.k === 'karaoke' && Math.hypot(f.x - me.x, f.z - me.z) < 26; }, inArena = () => { const a = lv.arena; return !!a && me.x > a.x0 && me.x < a.x1 && me.z > a.z0 && me.z < a.z1; };
function phase(p, was) {
  $('hud').hidden = p !== 'playing'; if (p === 'playing') tune.start(lv.venue); else tune.menu(); ui.view = 'gioca'; ballot(); drawInvite(); social.ping(); if (p !== 'playing') role = null;
  if (p === 'playing') { photo.clear(); $('bigpic').close(); ui.picErr = ''; hud.c = null; me.stam = 1; me.pitch = 0; met.clear(); $('intro').hidden = true; introT = 0; document.documentElement.dataset.mode = mode(); if (role) { $('intro').innerHTML = `<div class="sign">${inp.hint(roleHtml(role))}</div>`; $('intro').hidden = false; introT = 12; snd.play('sting'); } if (!meta.guide) toast(START[mode()]?.() || `${lv.name}: ${lv.quota.litres} litri e ${lv.quota.money} € da portare al furgone.${lv.boss ? ` Prima però va battuto ${K.BOSSES[lv.boss].name}: è nella sala segnata in oro sulla mappa (Tab).` : ''}${lv.mod !== 'niente' ? ' ' + K.MODS[lv.mod].desc : ''}`, 8); lock(); }
  document.documentElement.toggleAttribute('data-play', p === 'playing');
  if (p !== 'playing') { unlock(); freeSoon(300); freeSoon(1200); setPause(false); keys.clear(); inp.reset(); bigMap = false; if (was === 'playing' && meta.result) { snd.play(p === 'shop' || meta.result.winners?.includes(myId) ? 'win' : 'lose'); gained = 0; acc.won = []; if (meta.guide) return void store.set('guidato', 1); photo.book(meta, foes()); acc.result(meta.result, myId).then(async g => { gained = g; if (acc.won.length) snd.play('coin'); if (meta?.day) await ui.loadDay(); ui.draw(); }); } }
}

// --------------------------------------------------------------- eventi
const nameOf = (id) => meta?.players.find(p => p.id === id)?.name || 'Un orso', tint = (m) => mode() === 'duello' ? K.TEAMS[m?.team ?? 0][1] : K.COLORS[m?.color ?? 0], colorOf = (id) => tint(meta?.players.find(p => p.id === id));
let toastT = 0; const toast = (s, sec = 3) => { $('toast').textContent = inp.hint(s); $('toast').classList.add('on'); toastT = sec; };
const pv = new THREE.Vector3(); const project = (x, y, z) => { pv.set(x, y, z).project(cam); return pv.z > 1 ? null : [(pv.x + 1) * 50, (1 - pv.y) * 50]; };
function float(x, y, z, s, color) { const p = project(x, y, z); if (!p || !playing()) return; const b = document.createElement('b'); b.textContent = s; b.style.cssText = `left:${p[0]}%;top:${p[1]}%;color:${color}`; $('floats').append(b); setTimeout(() => b.remove(), 1400); }
const bearOf = (id) => bears.get(id)?.bear, nearMon = (e, k) => mons.filter(m => m && (!k || m.kind === k)).sort((a, b) => Math.hypot(a.root.position.x - e.x, a.root.position.z - e.z) - Math.hypot(b.root.position.x - e.x, b.root.position.z - e.z))[0];
const loudness = (n) => { me.noise = Math.max(me.noise, n); };
function event(e) {
  const own = e.id === myId, at = own ? null : e, d = ITEMS[e.k], close = Math.hypot(e.x - me.x, e.z - me.z) < 3;
  switch (e.e) {
    case 'crash': case 'break': snd.play(e.e, e, { vol: .9 }); if (d.litres) { fx.splash(e.x, e.z, e.e === 'break'); if (e.e === 'break' && close) me.wet = 1; } fx.shards(e.x, .4, e.z, e.e === 'break' ? 26 : 7); fx.puff(e.x, .2, e.z, 4, '#c8b79c', { alpha: .25 }); if (e.v > 0) float(e.x, 1.1, e.z, `-${e.v} €`, '#ffa28c'); if (close) loudness(.8); if (e.e === 'break') toast(`In frantumi: ${d.name}.`, 2); break;
    case 'load': snd.play('load', e, { vol: .7, range: 60 }); built.thump(e.tk); fx.ring(e.x, e.z, 2.2, d.litres ? '#ffb52e' : '#5dffb0', .2); fx.burst(e.x, 1, e.z, 20, d.litres ? ['#ffc24d', '#fff4da'] : ['#ffe27a', '#5dffb0'], 3, .04); fx.puff(e.x, .3, e.z - 2.5, 5, '#b9a98e', { alpha: .3, size: .6 }); float(e.x, 1.5, e.z, d.litres ? `+${e.l} l` : `+${e.v} €`, d.litres ? '#ffc24d' : '#7dffb0'); if (e.tk === undefined || e.tk === teamOf(myId)) toast(d.litres ? `Caricato: ${d.name}, ${e.l} litri` : `Caricato: ${d.name}, ${e.v} €`, 2.2); break;
    case 'segreta': snd.play('break', at, { vol: 1 }); snd.play('creak', at, { vol: 1 }); snd.play('fanfara', null, { vol: .5 }); fx.puff(e.x, 1, e.z, 26, '#b9a98e', { alpha: .5, spread: 1.4 }); fx.shards(e.x, 1.2, e.z, 20); toast('Stanza segreta! Il rumore avrà svegliato qualcuno: svuotatela in fretta.', 5); break;
    case 'bump': snd.play('bump', at); bearOf(e.id)?.play('bump'); if (own) { me.lunge = .35; loudness(.4); } fx.puff(e.x, .8, e.z, 3, '#fff1d0', { alpha: .2, life: .5 }); break;
    case 'throw': snd.play('bump', e, { vol: .3 }); bearOf(e.id)?.play('throw'); if (own) me.lunge = .3; break;
    case 'spell': snd.play(e.s, at, { vol: .7 }); bearOf(e.id)?.play('cast'); if (own) loudness(.8); if (e.s === 'spingi') { for (let i = 1; i < 4; i++) fx.ring(e.x, e.z, i * 2.1, '#7fe0ff', .1 + i * .35); fx.puff(e.x, .5, e.z, 16, '#bfeaff', { alpha: .35, spread: 1.6, size: .8, life: .8 }); me.shake = Math.max(me.shake, own ? .4 : .1); } else { fx.ring(e.x, e.z, 9, '#ffe9a0', .08); fx.puff(e.x, 1.6, e.z, 12, '#fff4c8', { alpha: .6, spread: .9 }); } break;
    case 'drink': snd.play('drink', at); bearOf(e.id)?.play('drink'); fx.puff(e.x - Math.sin(own ? me.yaw : 0) * .5, 1.35, e.z - Math.cos(own ? me.yaw : 0) * .5, 4, '#fff4da', { alpha: .5, size: .16, life: .7 }); if (own) { me.sipT = 1.15; } break;
    case 'brew': { const w = BREWS[e.k]; snd.play('magia', at, { vol: .8, k: { gigante: .5, raggi: 1.5, storta: .8 }[e.k] }); fx.ring(e.x, e.z, 2.6, w.color, .2); fx.ring(e.x, e.z, 1.6, w.color, 1); fx.puff(e.x, 1.1, e.z, 14, w.color, { alpha: .55, spread: .7, up: .8 }); if (own) { me.shake = .4; toast(`${ITEMS[e.k].name}. ${w.desc}`, 5); } else if (close) toast(`${nameOf(e.id)}: ${w.short}!`, 2); break; }
    case 'brewend': snd.play('svanisce', at, { vol: .6 }); fx.puff(e.x, 1.1, e.z, 8, '#fff4da', { alpha: .4, spread: .6 }); if (own) toast('L\'effetto è svanito.', 1.6); break;
    case 'hic': snd.play('hic', at, { vol: .8 }); fx.puff(e.x, 1.7, e.z, 3, '#ffe2a0', { size: .14, alpha: .7, up: .9 }); if (own) { me.pitch += .12; me.shake = .25; loudness(.7); } break;
    case 'fall': snd.play('thud', at, { vol: .9 }); fx.puff(e.x, .15, e.z, 10, '#cdbb9b', { alpha: .4, spread: 1, size: .6 }); if (own) { me.shake = .7; inp.rumble(.7); loudness(.8); toast(e.s > 4 ? 'Hai bevuto troppo: collasso.' : 'Ti sei ribaltato.', 2); } break;
    case 'hurt': snd.play('hurt', at, { vol: .9 }); bearOf(e.id)?.play('hurt'); fx.burst(e.x, 1.2, e.z, 10, ['#ffe27a', '#ff7a5e'], 3, .04); if (e.v) float(e.x, 1.9, e.z, `-${e.v}`, '#ffa28c'); if (own) { me.hurt = 1; me.shake = 1; inp.rumble(1); if (e.k === 'cliente') { snd.play('strillo', null, { vol: .8 }); toast('Un cliente arrabbiato ti ha strillato in faccia. LUCE (1) lo scaccia.', 3); } if (FOES[e.k]) toast(`Colpito: ${FOES[e.k][0]}.${K.BOSSES[e.k] ? '' : ' ' + FOES[e.k][2]}`, K.BOSSES[e.k] ? 1.5 : 3.5); } break;
    case 'wind': snd.play('growl', e, { vol: .8, range: 14 }); break;
    case 'slam': snd.play('thud', e, { vol: 1, range: 26 }); nearMon(e, e.k || 'mastro')?.slam(); fx.ring(e.x, e.z, 2.4, '#ff8a3c'); fx.burst(e.x, .1, e.z, 16, ['#8a7a66', '#5b4a3a'], 4, .06); fx.puff(e.x, .2, e.z, 9, '#b7a58a', { alpha: .45, spread: 1.1, size: .8 }); if (Math.hypot(e.x - me.x, e.z - me.z) < 7) me.shake = Math.max(me.shake, .6); break;
    case 'death': snd.play('death', at, { vol: .7, range: 50 }); fx.puff(e.x, .8, e.z, 14, '#bfe6ff', { alpha: .5, up: 1.4 }); toast(mode() === 'rissa' ? (own ? 'Sei fuori! Da fantasma puoi ancora fare BOO.' : `${nameOf(e.id)} è al tappeto!`) : mode() === 'duello' ? (own ? 'Al tappeto: torni tra 8 secondi.' : `${nameOf(e.id)} è al tappeto.`) : own ? 'Sei un fantasma. Clicca per fare BOO e distrarre il Mastro.' : `${nameOf(e.id)} è al tappeto. Porta il suo peluche al furgone.`, 5); break;
    case 'spare': toast('Vita di scorta usata. La prossima è l\'ultima.', 4); break;
    case 'revive': snd.play('revive', e, { range: 80 }); fx.ring(e.x, e.z, 2.5, '#7dffb0'); toast(`${nameOf(e.id)} è tornato!`, 3); break;
    case 'growl': snd.play('growl', e, { vol: 1, range: 34 }); break;
    case 'steal': snd.play('steal', e, { vol: .7, range: 26 }); fx.puff(e.x, .6, e.z, 5, '#d8d2c6', { alpha: .3 }); if (Math.hypot(e.x - me.x, e.z - me.z) < 14) toast(`Il Procione ha rubato: ${d.name}. Panciata!`, 2.5); break;
    case 'mhit': snd.play('thud', e); fx.burst(e.x, 1.2, e.z, 12, ['#ffe27a', '#fff'], 3, .04); break;
    case 'horn': snd.play('horn', e, { range: 90, k: meta.players.find(p => p.id === e.id)?.look.horn }); built.thump(e.tk); fx.puff(e.x + 1.5, .5, e.z + 4.6, 10, '#9aa0a8', { alpha: .5, size: .7 }); if (!snap.ok && mode() !== 'duello' && mode() !== 'rissa') toast(theBoss() ? `Non si parte finché ${K.BOSSES[lv.boss].name} è in piedi.` : 'Quota non raggiunta: non si parte.', 2.5); break;
    case 'grab': snd.play('grab', e); break;
    case 'boo': snd.play('boo', e, { vol: .8 }); fx.ring(e.x, e.z, 3, '#a8ddff', .8); fx.puff(e.x, 1.2, e.z, 12, '#dff4ff', { alpha: .4 }); break;
    case 'emote': bearOf(e.id)?.play(e.n); snd.play({ ciao: 'grab', balla: 'coin', brinda: 'clink', pancia: 'drum' }[e.n], playing() ? at : null, { vol: .5 }); if (own && playing()) { me.emote = { ciao: 2, balla: 4 }[e.n] || 2.2; me.camYaw = me.yaw; } break;
    case 'shake': snd.play('agita', at, { vol: .8 }); bearOf(e.id)?.play('pancia'); if (own) { me.lunge = .35; toast('Agitata! Lanciala prima che scoppi.', 2); } break;
    case 'boom': snd.play('boom', e, { vol: 1, range: 45 }); fx.splash(e.x, e.z, 1); fx.splash(e.x, e.z, 1); for (let i = 1; i < 4; i++) fx.ring(e.x, e.z, e.r * i / 3, i % 2 ? '#ffc24d' : '#fff4da', .1 + i * .2); fx.puff(e.x, .6, e.z, 26, '#fff4da', { alpha: .7, spread: e.r * .35, size: 1, up: 1.1, life: 1.5 }); fx.shards(e.x, .6, e.z, 22); { const q = Math.hypot(e.x - me.x, e.z - me.z); if (q < e.r * 2.2) me.shake = Math.max(me.shake, 1.4 - q / e.r * .5); if (q < e.r) loudness(1); } break;
    case 'spray': { snd.play('schiuma', at, { vol: .8 }); bearOf(e.id)?.play('cast'); const [a, b] = fwd(own ? me.yaw : e.yaw); for (let i = 1; i < 8; i++) fx.puff(e.x + a * i * .55, 1.15 - i * .09, e.z + b * i * .55, 3, '#f4fbff', { alpha: .75, size: .22 + i * .13, spread: .06 + i * .09, up: .1, life: .9, grow: 1 }); if (own) { me.shake = .25; me.ix -= a * 1.6; me.iz -= b * 1.6; loudness(.5); } break; }
    case 'empty': snd.play('vuoto', at); if (own) toast('Estintore vuoto.', 1.5); break;
    case 'ride': snd.play('grab', at); if (own) toast('In carrozza! Guida chi spinge.', 2); break;
    case 'stow': snd.play('drop', e); fx.puff(e.x, .5, e.z, 3, '#cdbb9b', { alpha: .3 }); break;
    case 'clang': snd.play('clang', e, { vol: .9 }); fx.burst(e.x, .5, e.z, 14, ['#ffe27a', '#fff'], 4, .03, 2); if (close) { me.shake = .5; loudness(.8); } break;
    case 'bite': snd.play('morso', e, { vol: 1 }); fx.burst(e.x, .7, e.z, 16, ['#fff3d6', '#e0475f'], 3.4, .04); fx.ring(e.x, e.z, 1.6, '#ff5a3c'); break;
    case 'presa': { const me1 = own; if (me1) { me.shake = 1.1; inp.rumble(.9); } if (e.k === 'lancia') { snd.play('ehi', at, { vol: .9, range: 28 }); break; } snd.play({ porta: 'afferra', gola: 'strozza', morso: 'ingoia', faccia: 'balzo', urlo: 'strillo' }[e.k], at, { vol: 1, range: 28 }); if (e.k === 'porta') toast(me1 ? 'Il Buttafuori ti ha preso!' : `Il Buttafuori sta portando fuori ${nameOf(e.id)}: fermalo con una panciata!`, 3); else if (!me1 && close) toast(`${nameOf(e.id)} è nei guai: panciata!`, 2); break; }
    case 'strattone': snd.play('strappo', at, { vol: .6 }); if (own) { held.tug = 1; inp.rumble(.4); } break;
    case 'libero': snd.play('strappo', at, { vol: 1 }); fx.puff(e.x, .9, e.z, 8, '#9a9184', { alpha: .3 }); if (own) { me.shake = .6; toast('Libero! Scappa.', 1.6); } break;
    case 'volo': snd.play('vola', at, { vol: .9, range: 24 }); break;
    case 'tonfo': snd.play('thud', at, { vol: 1 }); fx.puff(e.x, 1, e.z, 10, '#8d8375', { alpha: .4, spread: .8 }); if (own) { me.shake = 1.2; me.hurt = Math.max(me.hurt, .5); inp.rumble(1); } break;
    case 'atterra': snd.play('atterra', at, { vol: 1, range: 26 }); fx.puff(e.x, .12, e.z, 14, '#8d8375', { alpha: .45, spread: 1.2, size: .8 }); fx.shards(e.x, .1, e.z, 6, ['#4c4439', '#6b6153']); if (own) { me.shake = 1.3; inp.rumble(1); } break;
    case 'scaglia': snd.play('growl', e, { vol: 1 }); break;
    case 'sputato': snd.play('sputa', e, { vol: 1 }); fx.splash(e.x, e.z, 0); break;
    case 'svanito': snd.play('svanisce', e, { vol: .7 }); fx.puff(e.x, .8, e.z, 22, '#2b2a30', { alpha: .75, spread: .7, size: .8, up: .9, life: 1.3 }); break;
    case 'cough': snd.play('sputa', e, { vol: 1 }); fx.splash(e.x, e.z, 0); if (Math.hypot(e.x - me.x, e.z - me.z) < 12) toast(`Il barile ha sputato: ${d.name}!`, 2.5); break;
    case 'hey': snd.play('ehi', e, { vol: 1, range: 26 }); break;
    case 'kick': snd.play('calcio', at, { vol: 1, range: 40 }); fx.puff(e.x, .8, e.z, 14, '#fff1d0', { alpha: .5, spread: .9 }); if (own) me.shake = 1.3; toast(own ? 'Buttato fuori! Per rientrare indisturbato, balla davanti a lui (4).' : `${nameOf(e.id)} è volato fuori dal locale.`, 3.5); break;
    case 'boss': snd.play('ruggito', null, { vol: .9 }); fx.ring(e.x, e.z, 8, '#ffd23e'); me.shake = Math.max(me.shake, .8); toast(`${K.BOSSES[e.k].name} si è svegliato!`, 3.5); break;
    case 'mossa': snd.play(e.k === 'lancio' ? 'fischio' : 'growl', e, { vol: .8, range: 30 }); if (e.k === 'onda' && K.BOSSES[e.w] && Math.hypot(e.x - me.x, e.z - me.z) < 18) toast('Arriva l\'onda: balla (4) o mettiti dietro il pilastro!', 2.2); break;
    case 'lancio': bossFx.shot(e); break;
    case 'schiocco': snd.play('crash', e, { vol: .9, range: 30 }); fx.splash(e.x, e.z, 1); fx.shards(e.x, .4, e.z, 14); fx.ring(e.x, e.z, 1.6, '#ff8a3c'); if (close) me.shake = Math.max(me.shake, .6); break;
    case 'carica': snd.play('ehi', e, { vol: 1, range: 30 }); fx.puff(e.x, .2, e.z, 12, '#cdbb9b', { alpha: .5, spread: 1 }); break;
    case 'schianto': snd.play('boom', e, { vol: .8, range: 34 }); fx.shards(e.x, 1, e.z, 26, ['#9a8a72', '#cdbb9b', '#5b4a3a']); fx.puff(e.x, 1, e.z, 14, '#cdbb9b', { alpha: .5, spread: 1, size: .8 }); me.shake = Math.max(me.shake, .7); toast('È stordito: adesso!', 2); break;
    case 'getto': snd.play('schiuma', e, { vol: .9, range: 28 }); break;
    case 'ancora': snd.play('clang', e, { vol: 1, range: 30 }); fx.ring(e.x, e.z, 5, '#ff8a3c', .5); fx.ring(e.x, e.z, 5, '#fff4da', 1.1); fx.puff(e.x, .3, e.z, 18, '#cdbb9b', { alpha: .4, spread: 2.4 }); break;
    case 'onda': snd.play('onda', e, { vol: 1, range: 40 }); bossFx.pulse(e); break;
    case 'ritmo': fx.ring(e.x, e.z, 1.4, '#7dffb0', .3); if (own) { snd.play('coin'); float(e.x, 1.9, e.z, 'A tempo!', '#7dffb0'); } break;
    case 'bosshit': snd.play('colpo', e, { vol: 1, range: 30 }); fx.burst(e.x, 1.5, e.z, 18, ['#ffe27a', '#fff', '#f4a21a'], 4, .05); float(e.x, 2.6, e.z, `-${e.v}`, '#ffd23e'); break;
    case 'bossko': snd.play('fanfara', null, { vol: .8 }); for (let i = 1; i < 5; i++) fx.ring(e.x, e.z, i * 2.4, i % 2 ? '#ffd23e' : '#fff4da', .1 + i * .3); fx.splash(e.x, e.z, 1); fx.splash(e.x, e.z, 1); fx.puff(e.x, 1.2, e.z, 34, '#ffe9a0', { alpha: .7, spread: 1.8, size: 1, up: 1.4, life: 1.8 }); fx.shards(e.x, 1, e.z, 40, ['#ffc93a', '#a3202e', '#fff4da']); me.shake = 1.2; toast(`${K.BOSSES[e.k].name} è a terra! Raccogli la corona e completa le quote.`, 6); break;
    case 'evt': snd.play(e.k === 'blackout' ? 'buio' : 'allarme', null, { vol: .7 }); toast(`${EVENTS[e.k].name}${e.k === 'blackout' ? '' : ': ' + e.room}! ${EVENTS[e.k].desc}`, 5.5); break;
    case 'evtend': if (e.k === 'blackout') { snd.play('luce', null, { vol: .5 }); toast('Torna la luce.', 1.8); } else { fx.puff(e.x, 1.4, e.z, 10, '#cfd8e8', { alpha: .5 }); toast(e.k === 'karaoke' ? 'Karaoke spento.' : 'Il tubo si è svuotato.', 1.8); } break;
    case 'riunione': snd.play('allarme', null, { vol: .8 }); me.shake = .4; break;
    case 'voto': snd.play(e.id && e.bad ? 'fanfara' : 'sting', null, { vol: .7 }); toast(!e.id ? 'Nessuno esce. Si riprende, e il traditore è ancora qui.' : e.bad ? `${nameOf(e.id)} era il traditore!` : own ? 'Ti hanno buttato fuori, e non eri tu.' : `${nameOf(e.id)} è fuori, ma era onesto.`, 6); break;
    case 'furto': snd.play('steal', e, { vol: .9, range: 60 }); fx.ring(e.x, e.z, 2, K.TEAMS[1 - e.tk][1], .2); toast(own ? `Rubato: ${d.name}. Portalo al tuo furgone!` : e.tk === teamOf(myId) ? `${nameOf(e.id)} vi sta rubando: ${d.name}. Panciata!` : `${nameOf(e.id)} ha preso ${d.name} dal loro furgone.`, 3); break;
    case 'scotta': fx.burst(e.x, .6, e.z, 8, ['#ff8a3c', '#ffd23e'], 2.4, .04); if (own) { me.hurt = .7; snd.play('frizza', null, { vol: .9 }); toast('Sei fuori dal cerchio: torna dentro!', 1.4); } break;
    case 'pioggia': fx.ring(e.x, e.z, 1.2, '#ffd23e'); snd.play('coin', e, { vol: .5 }); break;
    case 'ordine': snd.play('spettro', e, { vol: .9, range: 20 }); fx.ring(e.x, e.z, 1.6, '#8fe8ff', .6); if (Math.hypot(e.x - me.x, e.z - me.z) < 18 || e.again) toast(say.ordine(e), 4); break;
    case 'servito': snd.play('grazie', e, { vol: .9, range: 60 }); fx.puff(e.x, 1, e.z, 20, e.pace ? '#dff4ff' : GUESTS[e.k].color, { alpha: .6, spread: .7, up: 1.3, life: 1.3 }); fx.burst(e.x, 1.4, e.z, 18, ['#ffe27a', '#fff4da', '#8fe8ff'], 3, .04); fx.ring(e.x, e.z, 2.6, '#8fe8ff', .3); if (e.v) { snd.play('coin', e); float(e.x, 2, e.z, `+${e.v} €`, '#ffe27a'); } toast(say.servito(e), 4); break;
    case 'furia': snd.play('strillo', e, { vol: 1, range: 40 }); fx.ring(e.x, e.z, 3, '#ff5a3c', .5); fx.puff(e.x, 1, e.z, 14, '#ff6a3c', { alpha: .5, spread: .8, up: 1 }); toast(say.furia(e), 5.5); break;
    case 'addio': snd.play('svanisce', e, { vol: .8, range: 24 }); fx.puff(e.x, 1, e.z, 16, '#dff4ff', { alpha: .5, spread: .6, up: 1.3 }); toast(say.addio(e), 3); break;
    case 'tip': snd.play('coin', e, { vol: .5 }); float(e.x, 2, e.z, `+${e.v} €`, '#ffe27a'); break;
    case 'ping': { snd.play('tick', null, { vol: .6 }); marks.push({ x: e.x, z: e.z, c: colorOf(e.id), t: 6, p: 0, who: nameOf(e.id), what: d?.name }); fx.ring(e.x, e.z, 1.2, colorOf(e.id)); break; }
  }
}

// --------------------------------------------------------------- interfaccia di gioco
const WORDS = [[99, 'collassato'], [75, 'ti ribalti'], [55, 'ubriaco'], [30, 'alticcio'], [8, 'allegro'], [0, '']], met = new Set(), known = new Set((store.get('met') || '').split(','));
const brewOf = () => { const p = mine(); return p?.a && p.br || ''; };
let lastTime = 0; const theBoss = () => snap?.m.find(m => m.b);
function hud() {
  const p = mine(); if (!p || !playing()) return; const q = lv.quota;
  text('litres', `${snap.litres} / ${q.litres} l`); text('money', `${snap.money} / ${q.money} €`); score(p); $('litres').className = snap.litres >= q.litres ? 'ok' : ''; $('money').className = snap.money >= q.money ? 'ok' : ''; if (snap.te) snap.te.forEach((n, i) => built.trucks[i]?.score(K.TEAMS[i][0], n, K.TEAMS[i][1])); else built.truck.screen(snap.litres, q.litres, snap.money, q.money);
  $('beer').style.height = Math.min(1, snap.litres / q.litres) * 88 + '%'; $('beer').style.opacity = snap.litres ? 1 : 0; pct($('moneybar'), snap.money / q.money);
  if (snap.gu) text('time', 'Guida'); else text('time', `${snap.time / 60 | 0}:${String(snap.time % 60).padStart(2, '0')}`); $('time').className = snap.time <= 60 ? 'low' : ''; if (snap.time !== lastTime) { lastTime = snap.time; if (snap.time <= 10) snd.play('tick'); if (snap.time === 60) toast('Un minuto alla fine.', 3); }
  { const top = 100 + meta.up.pancia * 25; text('hpn', Math.ceil(p.hp)); text('hptop', `/${top}`); text('stamn', Math.round(me.stam * 100)); $('vita').className = 'meter vital' + (p.hp <= top * .3 ? ' low' : ''); }
  pct($('hp'), p.hp / (100 + meta.up.pancia * 25)); pct($('drunk'), p.dr / 100); text('drunkword', p.a ? WORDS.find(w => p.dr >= w[0])[1] : snap.ou?.includes(myId) ? 'fuori' : 'fantasma');
  { const w = BREWS[p.br]; $('brew').hidden = !w; if (w) { text('brewname', w.short); text('brewsec', `${Math.ceil(p.bt)} s`); pct($('brewbar'), p.bt / w.secs); $('brewbar').style.background = w.color; } }
  { const m = p.a ? menace() : ''; text('hunt', m); $('hunt').hidden = !m; }
  pct2('sk-luce', p.cd[0] / K.SPELLS.luce.cd); pct2('sk-spingi', p.cd[1] / K.SPELLS.spingi.cd);
  { const e = snap.fx; $('evt').hidden = !e; if (e) text('evt', `${EVENTS[e.k].name}, ${e.t} s`); }
  { const b = theBoss(); $('boss').hidden = !b || !!b.b.z; if (b) { text('bossname', K.BOSSES[b.k].name + (b.st ? ', stordito' : '')); $('boss').className = b.st ? 'daze' : ''; pct($('bosshp'), b.b.h / 100); } }
  patrons.board($('orders'), snap.cl, s => built.room(s.x, s.z)?.name);
  const crew = meta.players.length > 1 ? meta.players.filter(m => m.id !== myId).map(m => { const s = snap.p.find(x => x.id === m.id); return `<li data-who="${m.id}" class="${s?.a ? '' : 'dead'}"><i class="dot" style="background:${tint(m)}"></i>${esc(m.name)}${snap.ou?.includes(m.id) ? ', fuori' : ''}<span class="bar red"><i style="width:${Math.max(0, s?.hp || 0) / (1 + meta.up.pancia * .25)}%"></i></span></li>`; }).join('') : ''; if (crew !== hud.c) $('crew').innerHTML = hud.c = crew;
}
let scoreS = ''; function score(p) { // sfide tra orsi: il punteggio prende il posto delle quote
  const k = mode(), vs = k === 'duello' || k === 'rissa', up = snap.p.filter(o => o.a).length, h = snap.te ? snap.te.map((n, i) => `<p class="${i === teamOf(myId) ? 'us' : ''}" style="--c:${K.TEAMS[i][1]}"><b>${n}</b><span>${K.TEAMS[i][0]}</span></p>`).join('') : k === 'rissa' ? `<p class="us" style="--c:var(--beer)"><b>${up}</b><span>${up === 1 ? 'in piedi' : 'ancora in piedi'}</span></p>` : '';
  $('goal').hidden = vs; $('score').hidden = !vs; $('nav').hidden = k === 'rissa'; if (h !== scoreS) $('score').innerHTML = scoreS = h;
  const bad = role === 'traditore' && !snap.ou?.includes(myId); $('sk-sabo').hidden = !bad; if (bad) pct2('sk-sabo', sabo / saboMax);
}
const pct2 = (id, k) => { $(id).firstElementChild.style.height = clamp(k, 0, 1) * 100 + '%'; };
const outline = new THREE.Group(); scene.add(outline);
function setTarget(it) { if (target === it) return; target = it; outline.clear(); if (it) it.obj.traverse(o => { if (o.isMesh && !o.userData.x && o.material !== MATC.glass) { const m = new THREE.Mesh(o.geometry, outlineMat); outline.add(m); } }); $('cross').className = it ? 'hot' : ''; }
function prompt(p) {
  let s = '', tg = null; const verbs = {}, tch = inp.mode === 'touch', T = lv.truck, self = { x: me.x, z: me.z, yaw: me.yaw }, k = (a, b) => { verbs[a] = b; return tch ? '' : `<kbd>${inp.kbd(a)}</kbd> ${b}`; };
  if (p?.ri) s = k('R', 'scendi dal carrello');
  else if (p?.a && !p.down && !me.emote) {
    const h = items.get(p.held), near = Math.hypot(me.x - T.x, me.z - T.z) < 7;
    const kar = snap.fx?.k === 'karaoke' && Math.hypot(me.x - snap.fx.x, me.z - snap.fx.z) < 2.6, crew = meta.players.length > 1;
    const Q = lv.secret, spot = Q && !Q.open && Math.hypot(Q.x - me.x, Q.z - me.z) < 2.1 && secretHits(self, Q, 2.1, .35);
    const cl = patrons.hint(self, snap.cl, lv.colliders, h, k);
    $('prompt').classList.toggle('card', !!cl);
    if (h && cl) s = cl;
    else if (h?.kind === 'carrello') s = `Carrello, ${h.cargo.length} su 4\n` + k('E', 'lascia') + '&emsp;' + k('Clic', 'spingi via');
    else if (h && nearCart(self, items, h, lv.colliders)) s = k('E', 'metti sul carrello');
    else if (h?.kind === 'estintore') s = h.ch ? k('R', `spruzza (${h.ch})`) + '&emsp;' + k('E', 'posa') : 'Vuoto\n' + k('E', 'posa') + '&emsp;' + k('Clic', 'lancia');
    else if (h?.fuse) s = k('Clic', 'lancia, sta per scoppiare!');
    else if (h) { const Z = lv.zone, inZone = h.x > Z.x0 && h.x < Z.x1 && h.z > Z.z0 && h.z < Z.z1, alone = ITEMS[h.kind].mass === 3 && h.by.length < 2 && brewOf() !== 'gigante'; s = [k('E', inZone ? 'carica qui' : 'posa'), k('Clic', 'lancia'), K.drinkable(h.kind) ? k('Q', 'bevi') : '', K.SHAKE[h.kind] ? k('R', 'agita') : ''].filter(Boolean).join('&emsp;') + (alone && meta.players.length > 1 ? '\nPesante: fatti aiutare' : ''); }
    else { let it = reach(self, items.values(), lv.colliders, i => i.by.length < (ITEMS[i.kind].mass === 3 ? 2 : 1), mode() === 'duello' ? teamOf(myId) : -1); const cart = facing(self, [...items.values()].filter(i => i.kind === 'carrello'), 2.4, lv.colliders), fake = facing(self, snap.m.filter(m => m.k === 'mimo' && m.f), 2.4, lv.colliders);
      if (fake && (!it || Math.hypot(fake.x - me.x, fake.z - me.z) < Math.hypot(it.x - me.x, it.z - me.z))) s = `${ITEMS.fusto.name}, ${ITEMS.fusto.litres} l, ${ITEMS.fusto.value} €\n` + k('E', 'solleva (pesante)') + '&emsp;' + k('Q', 'bevi'); // il mimo mente anche qui
      else if (kar && !it) s = k('Clic', 'stacca la spina') + '&emsp;' + k('4', 'balla per le mance');
      else if (it?.kind === 'carrello' || !it && cart) { tg = it; const c = it || cart; s = `Carrello, ${c.cargo.length} su 4\n` + [it ? k('E', 'spingi') : '', c.cargo.length ? k('R', 'prendi un pezzo') : crew ? k('R', 'sali') : ''].filter(Boolean).join('&emsp;'); }
      else if (it?.kind === 'estintore') { tg = it; s = `Estintore${it.ch ? '' : ', vuoto'}\n` + k('E', 'prendi'); }
      else if (it) { tg = it; const d = ITEMS[it.kind], v = [it.litres >= .5 ? `${Math.round(it.litres)} l` : '', it.value ? `${it.value} €` : ''].filter(Boolean).join(', '); s = `${d.name}${v ? `, ${v}` : ''}\n` + k('E', it.loaded ? 'ruba' : d.mass === 3 ? 'solleva (pesante)' : 'prendi') + (K.drinkable(it.kind) ? '&emsp;' + k('Q', 'bevi') : ''); } else if (cl) s = cl; else if (spot) s = 'Questa bottigliera suona vuota\n' + k('Clic', 'sfondala a panciate'); else if (near && snap.ok) s = k('H', 'suona il clacson e parti'); }
  }
  if (tch) s = s.replace(/&emsp;/g, '').trim(); inp.verbs(verbs, !p?.a); $('t-H').classList.toggle('ready', !!snap.ok && !!p?.a && Math.hypot(me.x - T.x, me.z - T.z) < 7);
  setTarget(tg); if (prompt.s !== s) $('prompt').innerHTML = prompt.s = s;
}
const seesMe = (x, z) => !segBlocked(me.x, me.z, x, z, lv.colliders);
let introT = 0; function introduce(dt) { // la prima volta che ne incontri uno, il gioco te lo presenta
  if (snap.gu) return;
  if (introT > 0 && (introT -= dt) <= 0) $('intro').hidden = true;
  for (const m of snap.m) { if (m.f || met.has(m.k) || introT > 0) continue; const dx = m.x - me.x, dz = m.z - me.z, d = Math.hypot(dx, dz), [fx1, fz1] = fwd(me.yaw); if (d > 13 || (dx * fx1 + dz * fz1) / d < .6 || !seesMe(m.x, m.z)) continue; met.add(m.k); if (known.has(m.k + '3')) continue; const n = [1, 2, 3].find(i => !known.has(m.k + i)); known.add(m.k + n); store.set('met', [...known].join(',')); $('intro').innerHTML = `<div class="sign">${inp.hint(foeHtml(m.k, ui.img[m.k]))}</div>`; $('intro').hidden = false; $('intro').style.animation = 'none'; void $('intro').offsetWidth; $('intro').style.animation = ''; introT = 7; snd.play('sting'); }
}

// --------------------------------------------------------------- menu
const lesson = new Lesson(null), inp = lesson.inp = new Input({ press: (c) => press(c), release: (c) => release(c), playing, voting, paused: () => paused || voting(), sens: () => opt.sens, look: (dx, dy) => { me.yaw -= dx; me.pitch = clamp(me.pitch - dy, -1.45, 1.45); }, back: () => back(), changed: () => { prompt.s = null; if (inp.mode !== 'mouse') edge = 0; if (paused) panels.draw(); else if (!playing() && ui.view === 'guida') ui.draw(); } });
let camp = 0; const social = new Social({ where: () => ({ code: conn && !conn.solo ? meta?.code || null : null, playing: playing() }), changed: () => { drawInvite(); if (!playing() && ['amici', 'gioca'].includes(ui.view)) ui.draw(); else ui.dot(); }, invited: (i) => { snd.play('coin'); if (playing()) toast(`${i.name} ti invita in squadra. Trovi l'invito nel menu.`, 5); } });
const framed = SOLO && window.self !== window.top; $('mic').hidden = framed; // nei riquadri incorporati il microfono è vietato
const panels = new Panels({ gfx, get perf() { return perf; }, opt, snd, tune, voice, chat, inp, framed, meta: () => meta, me: () => myId, nameOf: (id) => nameOf(id), colorOf: (id) => colorOf(id) });
const settings = () => panels.settings(), refresh = () => { ui.draw(); if (paused) panels.draw(); };
const ui = new UI({ social, hint: (s) => inp.hint(s), mode: () => inp.mode,
  click: () => { snd.start(); snd.play('tap'); }, state: () => meta && conn ? { ...meta, lv, me: myId, solo: meta.code === 'SOLO', p2p: acc.cfg.mode === 'p2p', gained, won: acc.won, photo: photo.job && { url: photo.url, can: photo.canShare, framed }, canOpen: 'open' in conn, open: conn.open } : null, invite: new URLSearchParams(location.search).get('squadra')?.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase() || '',
  async enter(kind, code) {
    if (conn) return; snd.start(); const who = { name: acc.name, look: acc.look }, close = (m) => quit(m), cfg = acc.cfg;
    try {
      if (kind === 'solo') { conn = { send() {}, close() {} }; conn = connectLocal(who, onMsg); }
      else if (kind === 'guidata') { conn = { send() {}, close() {} }; conn = connectLocal(who, onMsg, null, true); ui.h.start(); }
      else if (kind === 'day') { conn = { send() {}, close() {} }; conn = connectLocal(who, onMsg, daily(await ui.loadDay())); }
      else if (cfg.mode === 'ws') conn = connectServer(cfg, who, kind === 'join' ? code : '', onMsg, close);
      else if (kind === 'join') conn = await joinPeer(cfg, who, code, onMsg, close);
      else { conn = { send() {}, close() {} }; conn = await hostPeer(cfg, who, false, onMsg, close); }
      tune.menu(); ready();
    } catch (e) { conn = null; ui.err = e.message; }
  },
  start: () => { lock(); act({ t: 'start' }); }, gamemode: (v) => act({ t: 'mode', v }), team: () => act({ t: 'team' }), ready: () => act({ t: 'ready' }), from: (n) => act({ t: 'from', n: +n }), emote: (id) => act({ t: 'emote', id }), buy: (id) => { act({ t: 'buy', id }); snd.play('coin'); }, open: () => { conn.open = !conn.open; ui.draw(); }, quit: () => leave(),
  next: (v) => { quit(); ui.act('enter', v, { dataset: {} }); },
  joinFriend: async (code) => { social.dismiss(); if (conn) await leave(); if (conn) return; await ui.act('enter', 'join', { dataset: { code } }); }, signed: () => social.reset(),
  snap: () => { photo.again(); snd.play('tap'); }, share: () => photo.share(), copyPic: () => photo.copy(), savePic: () => photo.save(),
  honk: (k) => snd.play('horn', null, { vol: .5, k }), dress: () => { dressMe(); hero(); act({ t: 'look', look: acc.look }); }, settings, set: (v) => setOpt(v), option: slide, leave, bye, hum: () => { tune.menu(); }, voice: () => framed ? '' : panels.voice(), ear: (id) => panels.ear(id, myId), copyInvite, framed,
});
chat.changed = refresh; voice.lost = () => { toast('Il microfono si è scollegato.', 4); refresh(); };
/** Microfono: la scelta si ricorda, così nella prossima squadra è già pronto. */
async function mic() { panels.note = await voice.toggleMic(); if (!panels.note) store.set('micro', voice.on ? 1 : 0); snd.play(voice.on ? 'tick' : 'tap'); if (playing() && !paused) toast(panels.note || (voice.on ? voice.ptt ? 'Microfono acceso: tieni premuto T per parlare.' : 'Microfono acceso.' : 'Microfono spento.'), panels.note ? 5 : 2); refresh(); }
/** Entrando in squadra il microfono si riaccende solo se l'ultima volta era acceso e il browser lo permette già. */
async function ready() { if (framed || voice.on || store.get('micro') !== '1') return; try { if ((await navigator.permissions.query({ name: 'microphone' })).state === 'granted' && conn && !conn.solo && !voice.on) { await voice.toggleMic(); refresh(); } } catch { /* il browser non lo dice: si accende a mano */ } }
async function setOpt(v) {
  const [k, x] = v.split(/:(.*)/s); panels.note = '';
  if (k === 'eco') { panels.note = ''; snd.start(); voice.echo(); return refresh(); } if (k === 'mic') return mic(); if (k === 'tab') panels.tab = x; if (k === 'q') { store.set('qm', '1'); quality(x); } if (k === 'full') { if (document.fullscreenElement) await document.exitFullscreen(); else await wide(); }
  if (k === 'calm') { opt.calm = !opt.calm; store.set('calm', opt.calm ? 1 : 0); } if (k === 'ptt') { voice.setPtt(!voice.ptt); store.set('ptt', voice.ptt ? 1 : 0); }
  if (k === 'voci') { chat.toggle(); store.set('voci', chat.on ? 1 : 0); } if (k === 'zitto') chat.mute(x); if (k === 'words') panels.note = voice.toggleWords(); refresh();
}
function slide(k, v) {
  const n = +v; if (k === 'sens') { opt.sens = n; store.set('sens', v); } if (k === 'vol') { snd.start(); snd.level(n); store.set('vol', v); } if (k === 'mus') { snd.start(); tune.setVol(n); store.set('mus', v); } if (k === 'voci') { chat.vol = n; store.set('vociv', v); }
  if (k === 'dev') { store.set('dev', v); voice.use(v).then(m => { panels.note = m; refresh(); }); } if (k.startsWith('pal:')) { const id = k.slice(4); chat.muted.delete(id); chat.gain.set(id, n); }
}
/** Cambio di qualità a gioco aperto: si rifanno luci, effetti e pelo. */
function quality(q) { if (q === opt.q || !QUALITY[q]) return; opt.q = q; store.set('q', q); setQ(q); lights(); dressMe(); reborn(); prep(); }
const wide = () => document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => { panels.note = 'Qui lo schermo intero non è permesso.'; }); document.addEventListener('fullscreenchange', refresh);
let pauseT = 0; function setPause(v) { v = v && playing() && !voting(); if (v === paused) return; paused = v; pauseT = performance.now(); $('pause').hidden = !paused; if (conn?.solo) conn.paused = paused; if (paused) { keys.clear(); inp.reset(); voice.hold(false); unlock(); panels.open(); } }
const resume = () => { setPause(false); lock(true); };
$('pause').addEventListener('click', async (e) => {
  if (e.target === $('pause')) return resume(); const b = e.target.closest('button'); if (!b) return; snd.play('tap'); if (b.dataset.do === 'set') return setOpt(b.dataset.v); const p = b.dataset.p;
  if (p === 'resume') resume(); else if (p === 'skip') { act({ t: 'salta' }); resume(); } else if (p === 'leave') quit(); else if (p === 'lobby') act({ t: 'lobby' }); else if (p === 'invite') copyInvite(meta.code).then(ok => ok ? flash(b, 'Copiato') : (panels.note = invite(meta.code), panels.draw())); else if (p) panels.go(p);
});
function invite(c) { return `${location.origin}${location.pathname}?squadra=${c}`; }
async function copyInvite(c) { try { await navigator.clipboard.writeText(invite(c)); return true; } catch { return false; } }
$('pause').addEventListener('input', (e) => { const k = e.target.dataset.opt; if (k) { slide(k, e.target.value); const o = e.target.nextElementSibling; if (o?.tagName === 'OUTPUT') o.value = `${Math.round(e.target.value * 100)}%`; } });
/** Uscita dalla lobby o dai risultati: si chiede conferma solo se c'è qualcuno da lasciare. */
async function leave() { if (!conn) return; const n = meta?.players.length > 1, boss = meta?.host === myId; if (n && !await ask({ title: 'Lasciare la squadra?', text: boss ? 'Sei il capo: se esci, la squadra si scioglie per tutti.' : 'Gli altri restano. Puoi rientrare con lo stesso codice.', yes: 'Lascia' })) return; quit(); }
/** Un sito non può chiudere da solo la scheda: si spegne tutto e lo si dice. */
async function bye() { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); window.close(); setTimeout(() => { tune.on = false; heroB?.play('ciao'); ui.go('addio'); }, 120); }
addEventListener('beforeunload', (e) => { if (conn && (playing() ? !meta.guide : meta?.players.length > 1)) e.preventDefault(); });
function drawInvite() { const i = social.list.invites[0], el = $('invite'); el.hidden = !i || playing(); if (!el.hidden) el.innerHTML = `<p><b>${esc(i.name)}</b> ti invita in squadra</p><div class="row"><button data-do="joinFriend" data-v="${esc(i.code)}" class="yes">Entra</button><button data-do="dismiss">Non ora</button></div>`; }
$('invite').addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'dismiss') social.dismiss(); else ui.h.joinFriend(b.dataset.v); });
/** ESC, o B sul controller: sempre un passo indietro. */
function back() {
  if (paused) { if (!panels.back()) resume(); return; } if (playing()) return setPause(true);
  if (ui.view === 'addio') return ui.act('stay'); if (ui.view !== 'gioca') return ui.go('gioca'); if (conn && meta) leave();
}
function quit(msg = '') { $('ask').open && $('ask').close('no'); if (voice.on) voice.toggleMic(); chat.reset(); conn?.close(); conn = null; meta = snap = role = null; photo.clear(); paused = false; ballot(); ringFx.root.visible = false; $('pause').hidden = $('hud').hidden = true; for (const b of bears.values()) b.root.removeFromParent(); bears.clear(); $('tags').innerHTML = ''; social.ping(); ui.err = msg; ui.view = 'gioca'; unlock(); tune.menu(); demo(); ui.go('gioca'); ui.err = msg; ui.draw(); }

// --------------------------------------------------------------- comandi
// Dopo ESC il browser rifiuta di riprendere il mouse per poco più di un secondo, e senza un clic lo rifiuta sempre: si aspetta e si riprova, senza arrendersi.
let everLocked = false, escT = -9e9, relockT = 0, byMe = false;
/** La cattura del mouse arriva in ritardo: se intanto la partita è finita, nei menu il mouse va restituito. */
const freeSoon = (ms) => setTimeout(() => { if (locked && (!playing() || paused || voting())) unlock(); }, ms);
function unlock() { if (document.pointerLockElement) { byMe = true; document.exitPointerLock?.(); } }
function lock(click = false) {
  if (inp.mode === 'touch') return fullscreen(); if (locked || free || inp.mode === 'pad') return; clearTimeout(relockT); const left = 1300 - (performance.now() - escT); if (left > 0) { relockT = setTimeout(() => { if (playing() && !paused && !voting()) lock(click); }, left); return; }
  const no = () => { if (click && !everLocked) free = true; }; try { const r = $('view').requestPointerLock?.(); if (r?.catch) r.catch(no); else if (!$('view').requestPointerLock) free = true; } catch { no(); } // in alcuni riquadri il blocco del mouse è vietato: lì si gioca a mouse libero
}
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === $('view'); if (locked) { everLocked = true; freeSoon(2500); } if (was && !locked) { if (!byMe) escT = performance.now(); byMe = false; if (playing() && !voting()) setPause(true); } });
let edge = 0, drag = 0, heroYaw = 0;
addEventListener('mousemove', (e) => { if (!playing() || paused || voting() || inp.mode !== 'mouse' || (!locked && !free)) return; const s = .0023 * opt.sens; me.yaw -= clamp(e.movementX, -90, 90) * s; me.pitch = clamp(me.pitch - e.movementY * s, -1.45, 1.45); const f = e.clientX / innerWidth; edge = free ? (f < .1 ? 1 : f > .9 ? -1 : 0) : 0; });
addEventListener('pointerdown', (e) => { if (!playing() && !e.target.closest('#panel,#top,#dock')) drag = 1; }); addEventListener('pointerup', () => { drag = 0; }); addEventListener('pointermove', (e) => { if (drag) heroYaw += e.movementX * .01; });
addEventListener('mouseleave', () => { edge = 0; });
addEventListener('mousedown', (e) => { if (!playing() || paused || voting() || inp.mode !== 'mouse' || e.target.closest('button')) return; if (!locked && !free) return lock(true); if (e.button === 1) { e.preventDefault(); return ping(); } if (!e.button) fire(); });
const fire = () => act({ t: mine()?.a ? 'throw' : 'boo' });
addEventListener('blur', () => { voice.hold(false); keys.clear(); inp.reset(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && inp.mode === 'touch' && playing() && !paused) setPause(true); }); addEventListener('contextmenu', (e) => { if (playing()) e.preventDefault(); });
const release = (c) => { keys.delete(c); if (c === 'Tab') bigMap = false; };
addEventListener('keyup', (e) => { if (e.code === 'KeyT') voice.hold(false); release(e.code); });
addEventListener('keydown', (e) => {
  const typing = /^(text|password)$/.test(e.target.type); if (e.code === 'KeyT' && voice.ptt && !typing) voice.hold(true);
  if (e.code === 'Escape' && !playing() && !e.repeat && !document.querySelector('dialog[open]')) { e.preventDefault(); return typing ? e.target.blur() : back(); } // senza preventDefault lo stesso ESC richiuderebbe la domanda appena aperta
  if (e.code === 'KeyM' && meta && !playing() && !framed && !e.repeat && !typing) return void mic();
  if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return;
  
  if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (e.repeat || performance.now() - pauseT < 250) return; if (e.code === 'KeyP' && paused) return resume(); if (voting()) return; return back(); }
  if (paused) return; if (/^Arrow|Space|Tab/.test(e.code)) e.preventDefault(); if (!e.repeat) press(e.code);
});
/** Un tasto premuto, da tastiera, schermo o controller. */
function press(c) {
  if (c === 'KeyP') return paused ? resume() : setPause(true);
  if (paused || !playing()) return; if (voting()) return vote.key(c); if (c === 'Map') { bigMap = !bigMap; return; } if (c === 'Fire') return fire(); keys.add(c); if (c === 'Tab') bigMap = true;
  const em = /^Digit([3-6])$/.exec(c), k = em ? { t: 'emote', id: EMOTES[em[1] - 3].id } : { KeyE: { t: 'grab' }, KeyQ: { t: 'drink' }, KeyR: { t: 'use' }, Digit1: { t: 'spell', id: 'luce' }, Digit2: { t: 'spell', id: 'spingi' }, KeyH: { t: 'horn' }, KeyG: role === 'traditore' ? { t: 'sabota' } : null }[c]; if (k) act(k);
  if (c === 'KeyF') sniff(); if (c === 'KeyV') ping(); if (c === 'KeyM' && !framed) mic();
}
function fullscreen() { const el = document.documentElement; if (SOLO || document.fullscreenElement || !el.requestFullscreen) return; el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* iPhone: si gioca nella pagina */ }); }
function ping() { if (target) return act({ t: 'ping', x: target.x, z: target.z, k: target.kind }); const [fx1, fz1] = fwd(me.yaw), far = me.pitch < -.06 ? Math.min(18, me.eye / Math.tan(-me.pitch)) : 18; let d = 1; while (d < far && seesMe(me.x + fx1 * (d + .5), me.z + fz1 * (d + .5))) d += .5; act({ t: 'ping', x: me.x + fx1 * d, z: me.z + fz1 * d }); }
// scia di profumo di birra fino al furgone
const trail = []; let sniffCd = 0; function sniff() { if (sniffCd > 0 || !mine()?.a) return; sniffCd = 9; snd.play('sniff'); if (meta.guide) act({ t: 'fiuta' }); const r = map.route(me, built); let acc2 = 0, n = 0; for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1], [bx, bz] = r[i], l = Math.hypot(bx - ax, bz - az); for (let d = 0; d < l; d += .55) { acc2 += .55; trail.push({ x: ax + (bx - ax) * d / l, z: az + (bz - az) * d / l, t: n++ * .035, n: 5 }); } } }

// --------------------------------------------------------------- ciclo
function control(dt) {
  const p = mine(); if (!p) return; const has = (...c) => c.some(k => keys.has(k)), dr = p.dr / 100;
  me.yaw += ((has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0) + edge) * 2.2 * dt; me.pitch = clamp(me.pitch + ((has('ArrowUp') ? 1 : 0) - (has('ArrowDown') ? 1 : 0)) * 1.6 * dt, -1.45, 1.45);
  let f = (has('KeyW') ? 1 : 0) - (has('KeyS') ? 1 : 0) + inp.move.f, s = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0) + inp.move.s; if (brewOf() === 'storta') { f = -f; s = -s; } if (p.down || paused || voting()) f = s = 0;
  const push = Math.hypot(f, s), l = push || 1, moving = f || s, sneak = has('KeyC') && p.a, it = items.get(p.held); if (moving) me.emote = 0;
  if (me.stam <= 0) me.winded = true; if (me.stam > .35) me.winded = false;
  const run = has('ShiftLeft', 'ShiftRight') && (brewOf() === 'storta' ? f < 0 : f > 0) && !sneak && !me.winded; me.stam = clamp(me.stam + (run && p.a ? -dt / (5 + meta.up.corsa * 1.5) : dt / 4), 0, 1);
  let v = !p.a ? 7 : sneak ? K.SNEAK : run ? K.RUN * (1 + meta.up.corsa * .06) : K.WALK; if (p.a && it) v *= it.cargo ? K.cartFactor(it.cargo.length + (snap.p.some(o => o.ri === it.id) ? 2 : 0), meta.up.forza) : K.loadFactor(ITEMS[it.kind].mass, brewOf() === 'gigante' ? 2 : it.by.length, meta.up.forza);
  if (moving) v *= Math.min(1, push);
  if (it?.kind === 'estintore' && it.ch && has('KeyR') && (me.spray = (me.spray || 0) - dt) <= 0) { me.spray = .45; act({ t: 'use' }); }
  // sbornia: la rotta serpeggia e l'orso scarroccia
  const wob = dr > .15 ? (Math.sin(t * 1.35) + Math.sin(t * 2.3 + 1) * .6) * dr : 0; if (moving) me.yaw += wob * dt * .9;
  const a = me.yaw + wob * .75, [fx1, fz1] = fwd(a), tx = (fx1 * f - fz1 * s) / l * v, tz = (fz1 * f + fx1 * s) / l * v;
  const g = 1 - Math.exp(-dt * (p.a ? 11 - dr * 7.5 : 5)); me.vx += (tx - me.vx) * g; me.vz += (tz - me.vz) * g; const dec = Math.exp(-dt * 4.5); me.ix *= dec; me.iz *= dec;
  if (held.move(me, p, dt)) { me.sneak = false; me.noise = Math.max(0, me.noise - dt * .8); pct($('noisebar'), me.noise); text('noiseword', ''); return; }
  const ox = me.x, oz = me.z, dx = (me.vx + me.ix) * dt, dz = (me.vz + me.iz) * dt;
  const cart = items.get(p.ri); if (cart) { me.x += (cart.x - me.x) * Math.min(1, dt * 14); me.z += (cart.z - me.z) * Math.min(1, dt * 14); me.vx = me.vz = me.ix = me.iz = 0; } else if (p.a) moveCircle(me, dx, dz, K.BEAR_R, lv.colliders); else { me.x = clamp(me.x + dx, -15, 60); me.z = clamp(me.z + dz, -3, D + 15); }
  me.speed = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, .001); me.sneak = sneak; me.step += cart ? 0 : me.speed * dt; if ((it?.cargo || cart) && me.speed > 1 && Math.random() < dt * me.speed * 1.4) snd.play('ruota', null, { vol: .4 }); if (p.a && me.step > (run ? 2.3 : 1.7)) { me.step = 0; if (!sneak) { snd.play('step', null, { vol: run ? .5 : .28 }); loudness(run ? .6 : .26); if (run) fx.puff(me.x, .1, me.z, 1, '#b7a58a', { alpha: .18 }); } if (it && ITEMS[it.kind].mass === 3 && it.by.length < 2 && brewOf() !== 'gigante') snd.play('scrape', null, { vol: .5 }); }
  loudness(voice.vol * .95); me.noise = Math.max(0, me.noise - dt * .8); pct($('noisebar'), me.noise); const heard = snap.m.some(m => m.k === 'mastro' && m.h), loud = me.noise > .5; $('noise').className = loud || heard ? 'meter loud' : 'meter'; text('noiseword', heard ? 'il Mastro ti cerca' : loud ? 'troppo forte' : me.sneak ? 'in silenzio' : ''); pct($('stam'), me.stam);
}
let shadeN = 0, sendT = 0, heartT = 0, creakT = 9, mapT = 0, exT = 0;
function view(dt, p) {
  const dr = p.dr / 100, dk = opt.calm ? .3 : 1, k = Math.min(1, me.speed / 3) * (p.a ? 1 : 0), ph = me.step * 3.4;
  me.eye += ((p.down ? .35 : p.a ? (p.ri ? 1.75 : me.sneak ? 1.12 : 1.5) + (p.br === 'gigante' ? .6 : 0) : 1.9) - me.eye) * Math.min(1, dt * 8); me.roll += ((p.down ? 1.1 : Math.sin(t * 1.1) * .2 * dr * dk) - me.roll) * Math.min(1, dt * 6);
  me.shake = Math.max(0, me.shake - dt * 1.6); me.hurt = Math.max(0, me.hurt - dt * 1.3); const sh = me.shake * .05 * dk, [fx1, fz1] = fwd(me.yaw), c = Math.cos(me.pitch);
  cam.position.set(me.x + (Math.random() - .5) * sh, me.eye + Math.sin(ph * 2) * .035 * k * dk + (Math.random() - .5) * sh, me.z);
  cam.rotation.set(me.pitch + Math.sin(t * .9) * .09 * dr * dk, me.yaw + Math.sin(t * .7) * .08 * dr * dk, me.roll, 'YXZ');
  me.emote = Math.max(0, me.emote - dt); third = clamp(third + (me.emote > .3 && p.a && !p.down ? dt : -dt) * 4, 0, 1);
  if (third > 0) { let d = 0; const e = third * 3.1; while (d < e && seesMe(me.x + fx1 * (d + .5), me.z + fz1 * (d + .5))) d += .1; cam.position.x += fx1 * d; cam.position.z += fz1 * d; cam.position.y = 1.5 + third * .25; cam.lookAt(me.x, 1.2, me.z); if (d < .3) cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); }
  if (third < .1) post.dark.value = held.view(cam, me, p, holder(p), dt, t, opt.calm);
  const fov = 74 + (p.gr?.[0] === 'volo' && !opt.calm ? 14 : 0) + Math.sin(t * .8) * 9 * dr * dk + (me.speed > 4.8 ? 4 : 0) - third * 12; if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 7); cam.updateProjectionMatrix(); }
  me.sipT = Math.max(0, (me.sipT || 0) - dt); const sp = me.sipT > 0 ? Math.sin(Math.min(1, (1.15 - me.sipT) * 2.6) * Math.PI / 2) * Math.min(1, me.sipT * 2.4) * .62 : 0; me.sip += (sp - me.sip) * Math.min(1, dt * 14);
  { const w = BREWS[brewOf()], fade = w ? Math.min(1, p.bt / 2) : 0; if (w) post.tint.value.set(w.color); post.tin.value += (fade * .85 - post.tin.value) * Math.min(1, dt * 5); }
  post.drunk.value = p.a ? dr * dk : 0; post.sip.value = me.sip; post.hurt.value = Math.max(me.hurt, p.a && p.hp < 35 ? .3 + Math.sin(t * 5) * .1 : 0); post.ghost.value += ((p.a ? 0 : 1) - post.ghost.value) * Math.min(1, dt * 3);
  me.lunge = Math.max(0, me.lunge - dt); const gk = p.gr?.[0], fp = p.a && third < .15 && !p.down; paws.visible = fp && gk !== 'morso'; belly.visible = fp && !gk; const it = items.get(p.held), hold = p.held ? 1 : 0, wide = it ? Math.min(.44, .17 + ITEMS[it.kind].r * .42) : .36, drink = me.sipT > .25 ? 1 : 0;
  [pawL, pawR].forEach((g, i) => { const q = i ? 1 : -1, K1 = Math.min(1, dt * 12), dk2 = drink && i && !hold; g.position.x += ((dk2 ? .27 : q * wide) - g.position.x) * K1; g.position.y += ((dk2 ? -.3 : -.47 + hold * .15) + Math.sin(ph + (i ? Math.PI : 0)) * .03 * k + Math.sin(t * 1.7) * .006 - g.position.y) * K1; g.position.z += ((dk2 ? -.42 : -.5 - hold * .12) - Math.sin(Math.min(1, me.lunge * 3) * Math.PI) * .28 - g.position.z) * K1; g.rotation.set(.18 + hold * .25 + (dk2 ? .35 : 0), q * (hold ? .3 : .12), q * -(hold ? .7 : .15)); if (gk) { const f = Math.sin(t * 15 + i * 2.4); g.position.y += ((gk === 'gola' ? -.2 : -.16) + f * .07 - g.position.y) * K1 * 1.6; g.position.x += (q * (gk === 'gola' ? .16 : .34) - g.position.x) * K1; g.rotation.x += .7 + f * .3; } });
  { const on = drink && !hold, K1 = Math.min(1, dt * 11); sipMug.position.y += ((on ? -.27 : -.85) - sipMug.position.y) * K1; sipMug.position.x += ((on ? .05 : .25) - sipMug.position.x) * K1; sipMug.rotation.x += ((on ? .75 : 0) - sipMug.rotation.x) * K1 * .7; sipMug.visible = sipMug.position.y > -.75; }
  belly.scale.addScalar(((brewOf() === 'gigante' ? 1.35 : 1) - belly.scale.x) * Math.min(1, dt * 6)); belly.position.set(me.x - fx1 * .2, (me.sneak ? -.34 : 0) + Math.sin(ph * 2) * .03 * k, me.z - fz1 * .2); belly.rotation.y = me.yaw;
  torch.position.set(me.x - fz1 * .25, me.eye + .12, me.z + fx1 * .25); torch.target.position.set(me.x + fx1 * c * 6, me.eye + Math.sin(me.pitch) * 6, me.z + fz1 * c * 6); { let d = 1; while (d < 7 && seesMe(me.x + fx1 * d, me.z + fz1 * d)) d += .7; const h = target ? 1.2 : d; me.glare = (me.glare ?? 1) + ((.34 + .66 * Math.min(1, h / 6)) - (me.glare ?? 1)) * Math.min(1, dt * 6); } torch.intensity = (p.a ? 11 : 4) * me.glare;  if (third > .1) { torch.position.set(me.x + fx1 * 4, 2.6, me.z + fz1 * 4); torch.target.position.set(me.x, 1, me.z); }
  Object.assign(snd.ear, { x: me.x, z: me.z, yaw: me.yaw });
  if ((mapT -= dt) <= 0) { mapT = .06; const r = built.room(me.x, me.z); map.visit(r); for (const o of snap.p) if (o.a) map.visit(built.room(o.x, o.z)); $('place').style.color = r?.tint || ''; text('place', r ? r.name : me.z > D ? 'Cortile' : ''); if (r && r !== view.r) { view.r = r; }
    const T = lv.truck, route = map.route(me, built), o = { boss: !!theBoss(), me: { x: me.x, z: me.z, yaw: me.yaw, c: '#ffffff' }, route, crew: snap.p.filter(q => q.id !== myId).map(q => ({ x: q.x, z: q.z, yaw: q.yaw, c: colorOf(q.id) })), marks: [...(snap.cl || []).filter(g => g.s).map(g => ({ x: g.x, z: g.z, c: g.s === 2 ? '#ff5a3c' : '#8fe8ff', p: t * .8 % 1 })), ...(snap.fx && snap.fx.k !== 'blackout' ? [...marks, { x: snap.fx.x, z: snap.fx.z, c: snap.fx.k === 'karaoke' ? '#ff4fa3' : '#ffb52e', p: t * 1.2 % 1 }] : snap.gu?.x != null ? [...marks, { x: snap.gu.x, z: snap.gu.z, c: '#ffd23e', p: t * 1.2 % 1 }] : marks)], items: [...items.values()].filter(i => !i.loaded && !i.cart && !i.by.length && map.seen.has(built.room(i.x, i.z))).map(i => [i.x, i.z, ITEMS[i.kind].tool ? '#7fd0ff' : i.kind === 'peluche' ? '#ff7ad0' : BREWS[i.kind] ? BREWS[i.kind].color : i.litres > 3 ? '#ffb52e' : i.value > 40 ? '#6ff0d0' : '#c9a77a']) };
    map.mini(o); $('bigmap').hidden = !bigMap; if (bigMap) map.big(o); let m = 0; for (let i = 1; i < route.length; i++) m += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); text('way', `Furgone a ${Math.round(r ? m : Math.hypot(T.x - me.x, T.z - me.z))} m`); }
  sniffCd = Math.max(0, sniffCd - dt); pct2('sk-fiuta', sniffCd / 9);
  lesson.lead(dt, me, snap.gu).forEach((q, i) => trail.push({ ...q, t: i * .04, n: 1, c: '#fff1c4' }));
  for (let i = trail.length - 1; i >= 0; i--) { const q = trail[i]; if ((q.t -= dt) <= 0) { if (Math.hypot(q.x - me.x, q.z - me.z) < 26) fx.puff(q.x, .3, q.z, 1, q.c || (q.n % 2 ? '#ffc24d' : '#7dffb0'), { size: .22, alpha: .85, up: .1, spread: .08, life: 1.3, grow: .3 }); q.t = 1; if (!--q.n) trail.splice(i, 1); } }
  if ((heartT -= dt) <= 0) { const m = Math.min(99, ...snap.m.filter(m => m.k !== 'procione' && !m.f && !m.d).map(m => Math.hypot(m.x - me.x, m.z - me.z))); heartT = m < 12 && p.a ? .45 + m * .06 : .4; if (m < 12 && p.a) snd.play('heart', null, { vol: .75 - m * .05 }); }
  if ((creakT -= dt) <= 0) { creakT = 7 + Math.random() * 14; snd.play(['creak', 'drip', 'lontano', 'lontano'][Math.random() * 4 | 0], { x: me.x + Math.random() * 20 - 10, z: me.z + Math.random() * 20 - 10 }, { vol: .5 }); }
}
function bearFor(p, m) {
  const key = Object.keys(BEAR).map(k => m.look[k]).join() + m.color + (mode() === 'duello' ? 't' + m.team : ''); let b = bears.get(p.id); if (b?.key === key) return b; b?.root.removeFromParent();
  const n = { key, root: new THREE.Group(), bear: makeBear(m.look), ghost: makeGhost(K.COLORS[m.color]), x: b?.x ?? p.x, z: b?.z ?? p.z, yaw: b?.yaw ?? p.yaw, st: 0, sp: 0 }; n.root.add(n.bear.root, n.ghost, groundShadow(1.7)); if (mode() === 'duello') { const r = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: tint(m), transparent: true, opacity: .85, depthWrite: false })); r.position.y = .05; n.root.add(r); } scene.add(n.root); bears.set(p.id, n); return n;
}
const RING = new THREE.RingGeometry(.62, .78, 40).rotateX(-Math.PI / 2);
let tagS = ''; function tags(list) { let h = ''; for (const [x, y, z, n, s, ok, c] of list) { const p = project(x, y, z); if (p) h += `<div class="tag ${ok ? 'ok' : ''}" style="left:${p[0].toFixed(1)}%;top:${p[1].toFixed(1)}%"><span style="border-bottom:3px solid ${c}">${esc(n)}</span>${s ? `<small>${esc(s)}</small>` : ''}</div>`; } if (h !== tagS) $('tags').innerHTML = tagS = h; }
const SPOT = [[0, -3.9, .12], [1.75, -3.55, -.22], [-1.65, -3.3, .3], [2.95, -2.7, -.42]];
function drawCrew(dt) {
  const k = 1 - Math.exp(-dt * 13), live = playing(), list = []; let oi = 0, gi = 0; for (const l of glows) l.intensity *= .9;
  (snap?.p || []).forEach((p) => {
    const m = meta?.players.find(q => q.id === p.id); if (!m) return; const b = bearFor(p, m), own = p.id === myId, i = meta.players.indexOf(m), y = b.ghost;
    if (!live) { // lobby: tutti in posa davanti al furgone
      const [sx, sz, ry] = SPOT[i], T = { x: lv.doorX, z: lv.truck.z }, wear = ui.view === 'guardaroba'; b.root.visible = !ui.garage && (!wear || own); b.root.position.set(T.x + (wear ? 0 : sx), 0, T.z + (wear ? SPOT[0][1] : sz)); b.x = b.root.position.x; b.z = b.root.position.z; b.bear.root.scale.setScalar(1); b.bear.root.rotation.set(0, ry + (own ? heroYaw : 0), 0); b.bear.root.visible = true; y.visible = false; b.bear.update(dt, { t, seed: i * 2.1, mug: m.ready, drunk: 0, talk: own ? voice.vol : chat.talk(p.id) });
      if (!wear && !solo()) list.push([b.x, 2.38, b.z, m.name, (own ? voice.vol : chat.talk(p.id)) > .06 ? 'parla' : m.id === meta.host ? 'capo' : m.ready ? 'pronto' : 'si prepara', m.ready || m.id === meta.host, tint(m)]); return;
    }
    if (p.g && glows[gi]) { const l = glows[gi++]; l.intensity = 40; l.color.set('#fff4c8'); l.position.set(own ? me.x : b.x, 2.4, own ? me.z : b.z); }
    const ox = b.x, oz = b.z; if (own) { b.x = me.x; b.z = me.z; b.yaw = me.yaw; } else { if (Math.hypot(p.x - b.x, p.z - b.z) > 5) { b.x = p.x; b.z = p.z; } b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; b.yaw = lerpA(b.yaw, p.yaw, k); }
    b.sp = b.sp * .8 + Math.hypot(b.x - ox, b.z - oz) / Math.max(dt, .001) * .2; b.root.visible = !own || third > .15; b.lift = (b.lift || 0) + ((p.gr?.[2] || 0) - (b.lift || 0)) * k; { const h = p.gr && holder(p); if (h) b.yaw = Math.atan2(-(h.x - b.x), -(h.z - b.z)) + (p.gr[0] === 'porta' ? Math.PI : 0); } b.root.position.set(b.x, p.ri ? .42 : b.lift, b.z); b.bear.root.rotation.y = y.rotation.y = b.yaw; b.bear.root.scale.addScalar(((p.a && p.br === 'gigante' ? 1.32 : 1) - b.bear.root.scale.x) * Math.min(1, dt * 6)); b.bear.root.visible = p.a; y.visible = !p.a; y.position.y = .15 + Math.sin(t * 2.2) * .12;
    if (own && !b.root.visible && !b.bear.acting) return; const h = items.get(p.held); b.bear.update(dt, { speed: b.sp, hold: !!h, heavy: h && ITEMS[h.kind].mass === 3, down: p.down, grip: p.gr?.[0], drunk: p.dr, pitch: p.pitch, talk: p.v, sneak: p.sn, t, seed: i }); if (own) return;
    b.st += b.sp * dt; if (p.a && b.st > 1.8) { b.st = 0; if (!p.sn) snd.play('step', b, { vol: .4, range: 14 }); } const d = Math.hypot(b.x - me.x, b.z - me.z); if (d < 24) list.push([b.x, p.br === 'gigante' ? 3 : 2.4, b.z, m.name, p.br ? BREWS[p.br].short : p.v > .1 ? 'parla' : '', 1, tint(m)]);
    const l = others[oi++]; if (l) { const [fx1, fz1] = fwd(b.yaw), c = Math.cos(p.pitch); l.intensity = p.a && !p.down ? 7 : 0; l.position.set(b.x + fx1 * .5, 1.85, b.z + fz1 * .5); l.target.position.set(b.x + fx1 * c * 6, 1.8 + Math.sin(p.pitch) * 6, b.z + fz1 * c * 6); }
  });
  for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; m.t -= dt; m.p = (t * 1.2) % 1; if (m.t <= 0) marks.splice(i, 1); else if (live) list.push([m.x, .9, m.z, m.what || 'Qui', `${m.who}, ${Math.round(Math.hypot(m.x - me.x, m.z - me.z))} m`, 0, m.c]); }
  { const g = live && snap?.gu && lesson.aim; if (g && g.m > 2.6) list.push([g.x, .5, g.z, 'Di qua', `${Math.round(g.m)} m`, 0, '#ffd23e']); }
  if (live) list.push(...patrons.tags(me, snap?.cl, items.get(mine()?.held), seesMe));
  tags(list); for (; oi < 3; oi++) others[oi].intensity = 0; for (const [id, b] of bears) if (!snap?.p.some(p => p.id === id)) { b.root.removeFromParent(); bears.delete(id); }
}
const solo = () => meta?.code === 'SOLO';
/** Dov'è chi ti tiene: un mostro o un cliente fantasma. */
const holder = (p) => { const i = p.gr?.[1] ?? -1; return i < 0 ? null : i >= 100 ? snap.cl?.[i - 100] : snap.m[i]; };
/** Che cosa sta facendo il mostro più vicino, in due parole. */
function menace() { const gr = mine()?.gr; if (gr && HELP[gr[0]]) return `${HELP[gr[0]]}. ${inp.mode === 'touch' ? 'Tocca Panciata a ripetizione!' : inp.mode === 'pad' ? 'Premi RT a ripetizione!' : 'Clicca a ripetizione!'}`; let best = null, bd = 17; for (const m of snap.m) { if (m.b || m.f) continue; const d = Math.hypot(m.x - me.x, m.z - me.z), v = m.w ? 'Sta per colpire' : m.st ? '' : m.h && m.k === 'gnomo' && m.seen ? 'Non smettere di guardarlo' : m.h ? 'Ti ha trovato' : m.c ? 'Ti sta derubando' : ''; if (v && d < bd) { bd = d; best = v; } } return best || ''; }
const xray = new XRay(), GLINT = Object.fromEntries(Object.entries(BREWS).map(([k, w]) => [k, new THREE.Color(w.color).toArray()]));
/** Prima di disegnare: via le stanze dietro i muri, e chi ci sta dentro. Con i Raggi X restano oggetti e mostri. */
const tiny = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
/** Prepara i programmi della scheda video mentre il menu resta vivo: senza, il primo disegno bloccherebbe lo schermo e ogni mostro nuovo darebbe uno scatto. */
let shown = false, settled = false, prepN = 0, box = null;
async function prep() {
  if (!settled) return; const n = ++prepN, wait = (ms) => new Promise(r => setTimeout(r, ms)), make = (root) => { gfx.lighten(root); renderer.setRenderTarget(tiny); try { return renderer.compileAsync(root, cam, scene); } catch (e) { console.warn('preparazione', e); } finally { renderer.setRenderTarget(null); } };
  shown = false; $('wait').hidden = false; await Promise.race([make(scene), wait(playing() ? 8000 : 40000)]); if (n !== prepN) return;
  shown = true; $('wait').hidden = true; perf.t = perf.n = 0; perf.skip = 1.5; if (box?.q === opt.q) return;
  // il resto si prepara di nascosto, un pezzo alla volta: mostri, clienti e oggetti che ancora non si vedono
  const q = opt.q, all = [...Object.keys(FOES).map(k => () => makeMonster(k).root), ...Object.keys(GUESTS).map(k => () => makeGuest(k).root), ...Object.keys(ITEMS).map(k => () => itemModel(k, '#ffffff'))]; box = { q };
  for (const f of all) { await wait(30); if (opt.q !== q) return; await Promise.race([make(f()), wait(6000)]); }
}
/** Una torcia per ogni compagno. Cambiare il numero di luci rifà i programmi: in partita possono solo aumentare. */
function crewLights() { const n = Math.min(3, (meta?.players.length || 1) - 1), now = others.filter(l => l.visible).length; if (n === now || n < now && playing()) return; others.forEach((l, i) => { l.visible = i < n; }); prep(); }
/** Prima di disegnare: via le stanze dietro i muri, e chi ci sta dentro. Con i Raggi X restano oggetti e mostri. */
function cull(live) {
  built.look(cam.position.x, cam.position.z, cam.position.z > D ? 40 : 31); if (!live || brewOf() === 'raggi') return;
  const v = cam.getWorldDirection(lookV), far = (o) => { const x = o.position.x, z = o.position.z, dx = x - cam.position.x, dz = z - cam.position.z; return !built.sees(x, z) || dx * dx + dz * dz > 25 && dx * v.x + dz * v.z < -3; };
  for (const it of items.values()) if (it.obj.visible && !it.by.includes(myId) && far(it.obj)) it.obj.visible = it.sh.visible = false;
  for (const m of mons) if (m && far(m.root)) m.root.visible = false; for (const g of patrons.map.values()) g.root.visible = !far(g.root); for (const [id, b] of bears) if (id !== myId && far(b.root)) b.root.visible = false;
}
const lookV = new THREE.Vector3();
function seeThrough() { // solo chi è vicino e coperto da un muro
  if (!playing() || brewOf() !== 'raggi') return xray.show([]); const near = (o, d) => Math.hypot(o.position.x - me.x, o.position.z - me.z) < d && !seesMe(o.position.x, o.position.z);
  xray.show([...mons.filter(m => m && near(m.root, 34)).map(m => [m.root, '#ff4a36']), ...[...patrons.map.values()].filter(g => near(g.root, 34)).map(g => [g.root, '#8fe8ff']), ...[...bears].filter(([id, b]) => id !== myId && b.bear.root.visible && near(b.root, 40)).map(([, b]) => [b.bear.root, '#4dffa6']), ...[...items.values()].filter(i => !i.loaded && !i.cart && !i.by.includes(myId) && near(i.obj, 22)).map(i => [i.obj, BREWS[i.kind]?.color || (i.litres ? '#ffb52e' : '#35e0ff')])]);
}
function drawWorld(dt) {
  const k = 1 - Math.exp(-dt * 13), k2 = 1 - Math.exp(-dt * 20); let n = 0;
  for (const it of items.values()) {
    if (it.kind === 'carrello' && it.cargo) { if (it.led?.box.parent !== it.obj) { it.led?.drop(); it.led = led(); it.obj.add(it.led.box); } let v = 0, l = 0; for (const id of it.cargo) { const c = items.get(id); v += c?.value || 0; l += c?.litres || 0; } if (it.led.show(v, l) && playing()) snd.play('coin', it.obj.position, { vol: .35 }); }
    const o = it.obj, q = it.by.includes(myId) ? k2 : k; o.position.x += (it.x - o.position.x) * q; o.position.y += (it.y - o.position.y) * q; o.position.z += (it.z - o.position.z) * q; o.rotation.y = lerpA(o.rotation.y, it.yaw, q); const d = Math.hypot(o.position.x - cam.position.x, o.position.z - cam.position.z); o.visible = d < 30; it.sh.visible = d < 20 && !it.loaded && !it.cart; if (it.fuse) { o.position.x += (Math.random() - .5) * .05; o.position.z += (Math.random() - .5) * .05; if (Math.random() < dt * 14) { fx.puff(o.position.x, o.position.y + ITEMS[it.kind].r + .2, o.position.z, 2, '#fff4da', { size: .2, alpha: .8, up: 1.2, spread: .12, life: .6 }); snd.play('frizza', o.position, { vol: .5 }); } } it.sh.position.set(o.position.x, .03, o.position.z); if (!it.sh.parent) scene.add(it.sh);
    if (n < GN && !it.loaded && !it.cart && !it.by.length && d > 1.2 && d < 8) { const tw = Math.max(0, Math.sin(t * 2.4 + it.id * 1.7)), c = ITEMS[it.kind].tool ? [.5, .8, 1] : it.kind === 'peluche' ? [1, .4, .8] : GLINT[it.kind] ? GLINT[it.kind] : it.litres ? [1, .68, .16] : [.35, 1, .8]; gp.set([o.position.x, o.position.y + ITEMS[it.kind].r + .35, o.position.z], n * 3); gc.set([...c, (.1 + tw * .28) * Math.min(1, (8 - d) / 3)], n * 4); n++; }
  }
  gg.setDrawRange(0, n); gg.attributes.position.needsUpdate = gg.attributes.aC.needsUpdate = true; if (target) { outline.position.copy(target.obj.position); outline.rotation.copy(target.obj.rotation); outline.visible = items.has(target.id); }
  for (const m of mons.splice(snap?.m.length || 0)) { m.root.removeFromParent(); } // chi non c'è più
  (snap?.m || []).forEach((s, i) => {
    let m = mons[i]; if (!m || m.kind !== s.k) { m?.root.removeFromParent(); m = mons[i] = makeMonster(s.k); m.root.position.set(s.x, 0, s.z); m.root.add(groundShadow(s.b ? 2.8 : s.k === 'mastro' ? 2 : 1.4)); scene.add(m.root); }
    const r = m.root; r.visible = playing(); if (Math.hypot(s.x - r.position.x, s.z - r.position.z) > 5) { fx.puff(r.position.x, .7, r.position.z, 10, '#cfd8e8', { alpha: .5 }); r.position.set(s.x, 0, s.z); } const ox = r.position.x, oz = r.position.z; r.position.x += (s.x - ox) * k; r.position.z += (s.z - oz) * k; r.rotation.y = lerpA(r.rotation.y, s.yaw, k);
    m.st = (m.st || 0) + Math.hypot(r.position.x - ox, r.position.z - oz); if (s.k === 'mastro' && m.st > 1.5) { m.st = 0; snd.play('thud', r.position, { vol: .55, range: 20 }); fx.puff(ox, .08, oz, 2, '#a8977c', { alpha: .25 }); } if (s.k === 'mastro' && Math.random() < dt * .12) snd.play('sniff', r.position, { vol: .9 }); if (s.k === 'gnomo' && s.mv && Math.random() < dt * .5) snd.play('giggle', r.position, { vol: .6, range: 18 });
    if (s.gb === 'faccia') { const v = snap.p.find(p => p.gr?.[1] === i); if (v?.id === myId) { const [a, b] = fwd(me.yaw), j = Math.sin(t * 17) * .03; r.position.set(cam.position.x + a * .5 + j, cam.position.y - 1.02 + Math.sin(t * 11) * .03, cam.position.z + b * .5); r.rotation.y = me.yaw + Math.PI; } else r.position.y = .75; } else if (r.position.y) r.position.y = Math.max(0, r.position.y - dt * 5);
    if (s.gb === 'porta' && (m.dr = (m.dr || 0) - dt) <= 0) { m.dr = .13; const v = snap.p.find(p => p.gr?.[1] === i); if (v) { fx.puff(v.x, .08, v.z, 2, '#8d8375', { alpha: .3, size: .45 }); snd.play('striscia', v, { vol: .55, range: 18 }); } }
    m.update(dt, s, t);
  });
  { const i = snap && playing() ? snap.m.findIndex(m => m.b) : -1; bossFx.update(dt, t, i < 0 ? null : snap.m[i], mons[i]?.root, lv.colliders, fx, snd); }
  patrons.update(dt, t, playing() ? snap?.cl : null, cam, fx);
  ringFx.update(dt, t, playing() ? snap?.ri : 0, lv.arena, fx); if (role && !snap?.vo) sabo = Math.max(0, sabo - dt);
  surprise.update(dt, t, playing() ? snap?.fx : null, snd, fx, glows[1].visible ? glows[1] : glows[0]); built.power(surprise.power); { const o = clamp((cam.position.z - D + 1) / 5, 0, 1); hemi.intensity = (1 + (QUALITY[opt.q].lite || 0) * .35) * (.34 + o * .36) * (.5 + .5 * surprise.power); scene.fog.near = 2 + o * 8; scene.fog.far = 27 + o * 55; }
  // sei luci vere, assegnate alle lampade più vicine
  crewLights(); const pool = lamps.filter(l => l.visible);
  const near = built.lamps.filter(l => built.lit(l.r)).map(l => [l, Math.hypot(l.x - cam.position.x, l.z - cam.position.z)]).filter(q => q[1] < 28).sort((a, b) => a[1] - b[1]).slice(0, pool.length).map(q => q[0]);
  for (const l of lamps) if (l.userData.r && !near.includes(l.userData.r)) { l.intensity *= Math.exp(-dt * 7); if (l.intensity < .4) l.userData.r = null; }
  for (const r of near) if (!pool.some(l => l.userData.r === r)) { const l = pool.find(l => !l.userData.r); if (l) { l.userData.r = r; l.position.set(r.x, 2.25, r.z); l.intensity = 0; } }
  for (const l of lamps) { const r = l.userData.r; if (r && near.includes(r)) { const fl = r.flicker && Math.sin(t * 13 + r.ph) + Math.sin(t * 7.3 + r.ph * 2) > 1.35 ? .25 : 1; l.intensity += ((r === near[0] && QUALITY[opt.q].lamp ? 2 : 4.6) * fl * surprise.power - l.intensity) * Math.min(1, dt * 9); } }
  shadeN++; { const r = QUALITY[opt.q].lamp ? near[0] : null; if (r) { over.position.set(r.x, 3.2, r.z); over.target.position.set(r.x, 0, r.z); over.intensity += (11 * (Math.sin(t * 17 + r.ph) + Math.sin(t * 6.1 + r.ph * 3) > 1.72 ? .15 : 1) * surprise.power - over.intensity) * Math.min(1, dt * 4); over.shadow.needsUpdate = shadeN % 2 === 0; } else over.intensity = 0; }
  { const out = clamp((cam.position.z - D + 3) / 4, 0, 1); moon.intensity = .85 * out; if (out > 0 && shadeN % 2) moon.shadow.needsUpdate = true; } // dentro il locale la luna non arriva
  if ((exT -= dt) <= 0) { exT = .14; const T = lv.truck; fx.puff(T.x + 1.75, .35, T.z + 5, 1, '#8f98a8', { size: .3, alpha: .3, up: .35, spread: .15, life: 1.8, grow: 2.4 }); if (snap?.ok && playing()) fx.puff(T.x + (Math.random() - .5) * 3, .2, T.z - 2.6, 1, '#7dffb0', { size: .25, alpha: .5, up: 1.2 }); }
  built.update(dt, t, !!mine()?.held);
}
// scena del menu
let heroB = null; function hero() { if (heroB) { heroB.root.removeFromParent(); } heroB = makeBear(acc.look); heroB.root.add(groundShadow(1.7)); scene.add(heroB.root); heroB.play('ciao'); }
const extras = () => [{ fur: 'cenere', suit: 'azzurro', hat: 'tirolese', face: 'baffi', belly: 'enorme' }, { fur: 'miele', suit: 'vinaccia', hat: 'lana', face: 'nessuno', belly: 'tonda' }].map(l => { const b = makeBear(l); b.root.add(groundShadow(1.7)); scene.add(b.root); return b; }), cast = [];
/** Mette in scena i corpi veri appena sono arrivati, al posto di quelli di riserva. */
function reborn() { for (const b of cast) b.root.removeFromParent(); cast.splice(0, 9, ...extras()); hero(); for (const b of bears.values()) b.key = ''; for (const m of mons.splice(0)) m?.root.removeFromParent(); for (const g of patrons.map.values()) g.root.removeFromParent(); patrons.map.clear(); }
let idleT = 5; function demo() { setLevel(20 + (Math.random() * 900 | 0) * 3, 1, 1); puds.set([]); }
/** Ogni furgone veste i gusti del suo capo; nella sfida a squadre il colore resta quello della squadra. */
function dressTrucks() {
  built.trucks.forEach((T, i) => { const duel = lv.trucks.length > 1, own = !meta || ui.garage && !playing(), l = own && !i ? acc.look : (duel ? meta?.players.find(p => p.team === i) : meta?.players.find(p => p.id === meta.host))?.look || acc.look, c = find('paint', l.paint); T.dress(duel ? ['#d23a22', '#2358b0'][i] : c.c, l.deco, l.roof, !duel && !!c.metal); });
}
let van = 0; function garage(dt) { // giro attorno al furgone, con il pannello a sinistra
  const T = lv.trucks[0], wide = innerWidth > innerHeight * 1.25, part = ui.part, a = (garage.a = (garage.a ?? 2.2) + (({ deco: 1.75, roof: 2.35 }[part] || 2.15) - (garage.a ?? 2.2)) * Math.min(1, dt * 4)) + heroYaw + Math.sin(t * .2) * .06, r = wide ? 11 : 14, up = part === 'roof' ? 4.4 : 2.9, fv = wide ? 46 : 62; heroB.root.visible = false; cast.forEach(b => { b.root.visible = false; }); for (const b of bears.values()) b.root.visible = false;
  const x = T.x + Math.sin(a) * r, z = T.z + 1 - Math.cos(a) * r, sx = Math.cos(a) * (wide ? 2.6 : 0), sz = Math.sin(a) * (wide ? 2.6 : 0); cam.position.set(x + sx, up, Math.max(D + .8, z + sz)); cam.lookAt(T.x + sx, (wide ? 1.3 : -.5) + (part === 'roof' ? .5 : 0), T.z + 1 + sz); if (Math.abs(cam.fov - fv) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); }
  torch.position.set(x, 6, z); torch.target.position.set(T.x, 1.4, T.z + 1); torch.intensity = 34; paws.visible = belly.visible = false; for (const k of ['drunk', 'hurt', 'ghost', 'sip', 'tin', 'dark']) post[k].value = 0;
}
function showroom(dt) {
  if (ui.garage !== !!van) { van = +ui.garage; heroYaw = 0; } if (van) return garage(dt);
  const T = { x: lv.doorX, z: lv.truck.z }, wide = innerWidth > innerHeight * 1.25, wear = ui.view === 'guardaroba', inn = !!meta; heroB.root.visible = !inn; cast.forEach((b, i) => { b.root.visible = !inn && !wear; b.root.position.set(T.x + [2.05, -1.75][i], 0, T.z - [3.1, 2.8][i]); b.root.rotation.y = [-.3, .35][i]; b.update(dt, { t: t + i * 2, seed: i, drunk: [55, 0][i], mug: !i }); });
  if (!inn) { heroB.root.position.set(T.x, 0, T.z - 3.9); heroB.root.rotation.y = .1 + heroYaw; heroB.update(dt, { t }); if ((idleT -= dt) < 0) { idleT = 7 + Math.random() * 6; const l = [heroB, ...cast]; l[Math.random() * (wear ? 1 : 3) | 0].play(EMOTES[Math.random() * 4 | 0].id); } } if (!drag && !wear) heroYaw *= Math.exp(-dt * 1.5);
  camp += ((wear ? 1 : 0) - camp) * Math.min(1, dt * 4); const n = inn ? meta.players.length : 3, r = (4.75 - camp * .9) * (wide ? 1 : 1.55 - camp * .25), a = Math.sin(t * .13) * .1 * (1 - camp), crowd = inn && n > 2 && !wear, sh = wide ? (inn && n > 1 && !wear ? 2.15 : 1.55) - camp * .45 : 0, cx = T.x + sh; // il pannello è a sinistra: la scena si sposta a destra
  cam.position.set(cx + Math.sin(a) * r, 1.6, T.z - 3.9 - Math.cos(a) * r); cam.lookAt(cx, wide ? 1.22 : -.75 + camp * .8, T.z - 3.4); const fv = crowd ? 58 : 52 - camp * (wide ? 6 : -22); if (Math.abs(cam.fov - fv) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); }
  torch.position.set(T.x + 3.4, 4.2, T.z - 9.5); torch.target.position.set(T.x, .9, T.z - 3.4); torch.intensity = 30; paws.visible = belly.visible = false; for (const k of ['drunk', 'hurt', 'ghost', 'sip', 'tin', 'dark']) post[k].value = 0;
}
/** Tiene il gioco fluido, anche nel menu: prima abbassa la risoluzione in un colpo solo, poi la qualità. Quando c'è margine, la rialza. */
const perf = { t: 0, n: 0, ok: 0, low: 0, up: 1, skip: 1.5, fps: 0 }, still = store.get('fix') === '1';
function watch(raw) {
  if (document.hidden || paused) return; if (perf.skip > 0) { perf.skip -= Math.min(raw, .5); return; } perf.t += Math.min(raw, 2); perf.n++; if (perf.t < 1.6) return;
  const fps = perf.fps = perf.n / perf.t, k = gfx.scale, i = STEPS.indexOf(opt.q), min = i ? .62 : .75; perf.t = perf.n = 0; if (still) return;
  if (fps < 47) {
    perf.ok = 0; if (i && (fps < 14 || k <= min + .01 && fps < 38 && ++perf.low > 1)) { perf.low = 0; quality(STEPS[i - 1]); toast('Ho scelto una grafica più leggera, per non andare a scatti. Si cambia nelle Opzioni.', 5); }
    else if (k > min + .01) { gfx.setScale(Math.max(min, Math.min(k - .08, k * Math.sqrt(fps / 58)))); perf.up = Math.min(8, perf.up * 2); perf.skip = .4; }
  } else { perf.low = 0; if (fps > 56 && k < 1 && ++perf.ok >= 5 * perf.up) { perf.ok = 0; gfx.setScale(Math.min(1, k + .1)); perf.skip = .4; } }
}
// se la scheda video cede, si riparte dalla grafica più leggera invece di restare al buio
$('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (sessionStorage.getItem('bb-perso') === '1') { $('wait').hidden = false; $('wait').textContent = 'La scheda video si è fermata. Chiudi le altre schede e ricarica la pagina.'; return; } sessionStorage.setItem('bb-perso', '1'); store.set('q', 'minima'); store.set('qm', ''); setTimeout(() => location.reload(), 600); });
$('tip').querySelector('button').addEventListener('click', () => { $('tip').hidden = true; store.set('tip', '1'); });

let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000, dt = Math.min(.05, raw); prev = now; if (!paused || !conn?.solo) t += dt; if (!lv) return;
  inp.poll(dt); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on'); voice.update(); pct2('mic', voice.vol); $('mic').classList.toggle('on', voice.on); panels.meters(raw); $('grab').hidden = !playing() || paused || voting() || inp.mode !== 'mouse' || locked || free;
  chat.update((id) => { const o = playing() && snap?.p.find(p => p.id === id); return o ? { x: o.x, z: o.z, wall: !seesMe(o.x, o.z), drunk: o.dr / 100, ghost: !o.a } : null; }); if (snd.amb) { snd.amb.gain.value += ((playing() ? .5 : .1) - snd.amb.gain.value) * .02; const r = playing() && built?.room(me.x, me.z); snd.where(!r, r ? 1.15 : .8, meta?.players.some(q => q.id !== myId && chat.talk(q.id) > .12)); } post.t.value = t; makeGhost.t.value = t;
  tune.update(raw, playing() && snap && !(paused && conn?.solo) ? mood(snap, { id: myId, x: me.x, z: me.z }, { mode: mode(), guide: meta.guide, jukebox: jukebox(), arena: inArena(), talk: Math.max(0, ...snap.p.filter(p => p.id !== myId).map(p => p.v)) * 2 }) : null);
  const p = mine(), live = playing() && p; if (live) { heroB.root.visible = false; cast.forEach(b => { b.root.visible = false; }); } else { setTarget(null); glint.visible = false; }
  if (live) { glint.visible = true; control(dt); if ((sendT -= dt) <= 0) { sendT = .045; act({ t: 'in', x: me.x, z: me.z, yaw: me.yaw, pitch: me.pitch, sneak: me.sneak, vol: voice.vol }); } view(dt, p); prompt(p); introduce(dt); } else showroom(dt);
  dressTrucks(); drawCrew(dt); drawWorld(dt); if (photo.due && !live) { try { built.look(lv.doorX, D + 4, 40); photo.shoot({ lv, low: !!QUALITY[opt.q].lite, hide: [heroB.root, ...cast.map(b => b.root), ...[...bears.values()].map(b => b.root), ...mons.filter(Boolean).map(m => m.root), paws, belly, glint] }); } catch (e) { console.warn(e); photo.clear(); ui.draw(); } }
  seeThrough(); cull(live); puds.update(dt); fx.update(dt, t, cam.position); if (!shown) return; if (QUALITY[opt.q].lite) gfx.lighten(); watch(raw); render();
}
async function boot() {
  try { await Promise.all([document.fonts.load('700 20px "Grenze Gotisch"'), document.fonts.load('600 20px "Barlow Condensed"')]); } catch { /* si usa il carattere di riserva */ }
  if (document.documentElement.dataset.build !== BUILD && sessionStorage.getItem('build') !== BUILD) { sessionStorage.setItem('build', BUILD); setTimeout(() => location.reload(), 2500); return; } // pagina e codice di due versioni diverse
  await acc.load(); dressMe(); let late = true; await Promise.race([bodies.then(() => { late = false; }), new Promise(r => setTimeout(r, 2500))]); reborn(); if (late) bodies.then(ok => ok && reborn()); demo(); ui.go('gioca'); social.reset(); requestAnimationFrame(frame); ui.img = FACES; if (gfx.card.soft && store.get('tip') !== '1') $('tip').hidden = false; await Promise.race([Promise.all([bodies, models]), new Promise(r => setTimeout(r, 9000))]); settled = true; prep(); models.then(() => prep());
}
boot();
window.__bb = { bears, get mons() { return mons; }, held, tune, photo, social, snd, me, renderer, scene, cam, ui, acc, get snap() { return snap; }, get meta() { return meta; }, get lv() { return lv; }, get conn() { return conn; }, items, event, opt, chat, voice, inp }; // per i test nel browser
