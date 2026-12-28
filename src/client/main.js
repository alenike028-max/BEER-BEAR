import './style.css';
import * as THREE from 'three';
import * as K from '../shared/constants.js';
import { generateLevel } from '../shared/level.js';
import { moveCircle } from '../shared/physics.js';
import { reach } from '../shared/reach.js';
import { buildLevel, Fx } from './scene.js';
import { itemModel, makeBear, makeGhost, makeMonster } from './models.js';
import { Parts } from './parts.js';
import { Sound } from './audio.js';
import { Voice } from './voice.js';
import { connectLocal, connectRemote } from './net.js';

const $ = (id) => document.getElementById(id), D = K.D, { ITEMS, fwd } = K;
const store = { get: (k) => { try { return localStorage.getItem('bb-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('bb-' + k, v); } catch { /* navigazione privata */ } } };
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// --------------------------------------------------------------- scena
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#111b30'); scene.fog = new THREE.Fog('#111b30', 12, 62);
const cam = new THREE.PerspectiveCamera(74, 1, .05, 140); scene.add(cam);
scene.add(new THREE.HemisphereLight('#8fa6d8', '#4a3322', .75));
const spot = (int, shadow) => { const l = new THREE.SpotLight('#ffe9c4', int, 34, .6, .6, 1.05); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.camera.near = .3; } scene.add(l, l.target); return l; };
const torch = spot(34, true), others = [spot(0), spot(0), spot(0)];
const lamps = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#fff', 0, 13, 1.4); scene.add(l); return l; });
const yardL = [-1, 1].map(() => { const l = new THREE.PointLight('#ffd08a', 45, 20, 1.5); scene.add(l); return l; });
const glows = [0, 1].map(() => { const l = new THREE.PointLight('#fff4c8', 0, 20, 1); scene.add(l); return l; });
const fx = new Fx(scene), snd = new Sound();
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// zampe e pancia viste in prima persona
const paws = new THREE.Group(); cam.add(paws); paws.scale.setScalar(.8);
const paw = (s) => { const p = new Parts(); p.sph(.11, 0, 0, 0, '#8a5530', { sz: 1.9 }); p.sph(.105, 0, 0, -.17, '#8a5530'); for (let i = -1; i <= 1; i++) p.sph(.035, i * .055, .02, -.26, '#6b4023', {}, 8); const g = p.group(false); g.position.set(s * .36, -.36, -.52); paws.add(g); return g; };
const pawL = paw(-1), pawR = paw(1); const bellyP = new Parts(); const myBelly = new THREE.Group(); scene.add(myBelly);
bellyP.sph(.5, 0, .82, -.06, '#e0812b', { sy: .85 }, 24); bellyP.sph(.44, 0, .98, -.06, '#e6c594', { sy: .7 }, 24); myBelly.add(bellyP.group(false));

// --------------------------------------------------------------- stato
let conn = null, myId = null, meta = null, lv = null, built = null, snap = null, t = 0, lastSnap = 0;
const items = new Map(), bears = new Map(), puddles = new THREE.Group(); let mons = []; scene.add(puddles);
const me = { x: 0, z: 0, vx: 0, vz: 0, ix: 0, iz: 0, yaw: 0, pitch: 0, stam: 1, winded: false, step: 0, roll: 0, eye: 1.5, shake: 0, hurt: 0 };
const keys = new Set(); let locked = false, free = false, paused = false, calm = store.get('calm') ? store.get('calm') === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches;
const mine = () => snap?.p.find(p => p.id === myId), playing = () => meta?.phase === 'playing', act = (m) => conn?.send(m);
const voice = new Voice((w) => { if (playing()) act({ t: 'spell', id: w }); });

function setLevel(seed, night, crew) {
  built?.dispose(); lv = generateLevel(seed, night, crew); built = buildLevel(lv); scene.add(built.root);
  yardL.forEach((l, i) => l.position.set(lv.doorX + (i ? 6.6 : -6.6), 4.3, D + 4)); lamps.forEach(l => { l.color.copy(built.color); l.intensity = 0; l.userData.r = null; });
  for (const it of items.values()) it.obj.removeFromParent(); items.clear(); for (const m of mons) m.root.removeFromParent(); mons = [];
}
function setItem(a) {
  const [id, kind, x, y, z, yaw, value, litres, loaded, by, hp] = a; let it = items.get(id);
  if (!it) { const o = snap?.p.find(p => !p.a && Math.hypot(p.x - x, p.z - z) < 3), who = meta?.players.find(p => p.id === o?.id); it = { id, kind, obj: itemModel(kind, kind === 'peluche' ? K.COLORS[who?.color ?? 0] : '#ffffff') }; it.obj.position.set(x, y, z); it.obj.rotation.y = yaw; scene.add(it.obj); items.set(id, it); }
  Object.assign(it, { x, y, z, yaw, value, litres, loaded: !!loaded, by, hp });
}
const puddleMat = new THREE.MeshStandardMaterial({ color: '#e8a02a', transparent: true, opacity: .62, roughness: .08, depthWrite: false }), foamMat = new THREE.MeshStandardMaterial({ color: '#fff3d6', transparent: true, opacity: .5, depthWrite: false }), disc = new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2);
function setPuddles(l) { puddles.clear(); for (const q of l) { const a = new THREE.Mesh(disc, puddleMat), b = new THREE.Mesh(disc, foamMat); a.scale.setScalar(q.r); a.position.set(q.x, .02, q.z); b.scale.setScalar(q.r * .45); b.position.set(q.x + q.r * .2, .026, q.z); puddles.add(a, b); } }

function onMsg(m) {
  if (m.t === 'you') myId = m.id;
  else if (m.t === 'err') { $('err').textContent = m.msg; conn?.close(); conn = null; }
  else if (m.t === 'tp') { me.x = m.x; me.z = m.z; me.ix = me.iz = me.vx = me.vz = 0; if ('yaw' in m) { me.yaw = m.yaw; me.pitch = 0; } }
  else if (m.t === 'imp') { me.ix += m.vx; me.iz += m.vz; me.shake = .5; }
  else if (m.t === 'level') { setLevel(m.seed, m.night, m.crew); m.items.forEach(setItem); setPuddles(m.puddles); }
  else if (m.t === 'meta') { const was = meta?.phase; meta = m; if (was !== m.phase) phase(m.phase, was); panel(); }
  else if (m.t === 's') {
    snap = m; lastSnap = t; m.i.forEach(setItem); m.gone?.forEach(id => { items.get(id)?.obj.removeFromParent(); items.delete(id); }); if (m.pd) setPuddles(m.pd);
    for (const e of m.ev) event(e); hud();
  }
}
function phase(p, was) {
  $('menu').hidden = true; $('hud').hidden = p !== 'playing'; snd.music(p !== 'playing');
  if (p === 'playing') { me.stam = 1; me.pitch = 0; toast(`${lv.name}. Servono ${lv.quota.litres} litri e ${lv.quota.money} €.`, 6); lock(); }
  else { document.exitPointerLock?.(); setPause(false); keys.clear(); if (was === 'playing') snd.play(p === 'shop' ? 'win' : 'lose'); }
}

// --------------------------------------------------------------- eventi
const nameOf = (id) => meta?.players.find(p => p.id === id)?.name || 'Un orso', FOAM = ['#fff3d6', '#f2a51f', '#ffd98a'];
let toastT = 0; const toast = (s, sec = 3) => { $('toast').textContent = s; $('toast').classList.add('on'); toastT = sec; };
function float(x, y, z, text, color) { const v = new THREE.Vector3(x, y, z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return; const b = document.createElement('b'); b.textContent = text; b.style.cssText = `left:${(v.x + 1) * 50}%;top:${(1 - v.y) * 50}%;color:${color}`; $('floats').append(b); setTimeout(() => b.remove(), 1400); }
function event(e) {
  const own = e.id === myId, at = own ? null : e, d = ITEMS[e.k];
  switch (e.e) {
    case 'crash': case 'break': { snd.play(e.e, e, { vol: .9 }); const beer = d.litres > 0; fx.burst(e.x, .5, e.z, e.e === 'break' ? 40 : 14, beer ? FOAM : ['#e8d9b0', '#8a5a30', '#c9d6d2'], 3.5); if (e.v > 0) float(e.x, 1.1, e.z, `-${e.v} €`, '#ff9d87'); if (e.e === 'break') toast(`${d.name}: distrutto.`, 2); break; }
    case 'load': snd.play('load', e, { vol: .7, range: 60 }); fx.burst(e.x, 1, e.z, 22, FOAM, 3); toast(d.litres ? `Caricato: ${d.name}, ${e.l} litri` : `Caricato: ${d.name}, ${e.v} €`, 2.2); break;
    case 'bump': snd.play('bump', at); if (own) me.lunge = .3; break;
    case 'spell': snd.play(e.s, at, { vol: .7 }); if (e.s === 'spingi') { fx.burst(e.x, .7, e.z, 46, ['#9fe8ff', '#fff'], 9, .08); me.shake = Math.max(me.shake, own ? .4 : .1); } else fx.burst(e.x, 1.5, e.z, 26, ['#fff4c8', '#ffd98a'], 4); break;
    case 'drink': snd.play('drink', at); fx.burst(e.x, 1.3, e.z, 8, FOAM, 1.5, .04); if (own) me.lunge = .5; break;
    case 'hic': snd.play('hic', at, { vol: .8 }); if (own) { me.pitch += .12; me.shake = .25; } break;
    case 'fall': snd.play('thud', at, { vol: .9 }); if (own) { me.shake = .7; toast(e.s > 4 ? 'Hai bevuto troppo: collasso.' : 'Ti sei ribaltato.', 2); } break;
    case 'hurt': snd.play('hurt', at, { vol: .9 }); if (own) { me.hurt = 1; me.shake = 1; } break;
    case 'death': snd.play('death', at, { vol: .7, range: 50 }); toast(own ? 'Sei un fantasma. Clicca per fare BOO: distrae il Mastro.' : `${nameOf(e.id)} è morto. Porta il suo peluche al furgone.`, 5); break;
    case 'spare': toast('Vita di scorta usata. La prossima è l\'ultima.', 4); break;
    case 'revive': snd.play('revive', e, { range: 80 }); toast(`${nameOf(e.id)} è tornato!`, 3); break;
    case 'growl': snd.play('growl', e, { vol: 1, range: 34 }); break; case 'steal': snd.play('steal', e, { vol: .7, range: 26 }); break; case 'mhit': snd.play('thud', e); fx.burst(e.x, 1.2, e.z, 10, ['#ffe27a'], 3); break;
    case 'horn': snd.play('horn', e, { range: 90 }); if (!snap.ok) toast('Quota non raggiunta: non si parte.', 2); break;
    case 'grab': snd.play('grab', e); break; case 'throw': snd.play('bump', e, { vol: .3 }); break; case 'boo': snd.play('boo', e, { vol: .8 }); fx.burst(e.x, 1.2, e.z, 20, ['#dff4ff'], 3); break;
  }
}

// --------------------------------------------------------------- interfaccia
const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; }, width = (el, k) => { el.style.width = Math.max(0, Math.min(1, k)) * 100 + '%'; };
const WORDS = [[99, 'collassato'], [75, 'ti ribalti'], [55, 'ubriaco'], [30, 'alticcio'], [8, 'allegro'], [0, '']];
let lastTime = 0;
function hud() {
  const p = mine(); if (!p || !playing()) return; const q = lv.quota;
  set('litres', `${snap.litres} / ${q.litres} l`); set('money', `${snap.money} / ${q.money} €`); $('litres').className = snap.litres >= q.litres ? 'ok' : ''; $('money').className = snap.money >= q.money ? 'ok' : '';
  $('beer').style.height = Math.min(1, snap.litres / q.litres) * 88 + '%'; $('beer').style.opacity = snap.litres ? 1 : 0; width($('moneybar'), snap.money / q.money);
  set('time', `${snap.time / 60 | 0}:${String(snap.time % 60).padStart(2, '0')}`); $('time').className = snap.time <= 60 ? 'low' : ''; if (snap.time !== lastTime) { lastTime = snap.time; if (snap.time <= 10) snd.play('tick'); if (snap.time === 60) toast('Un minuto.', 3); }
  width($('hp'), p.hp / (100 + meta.up.pancia * 25)); width($('drunk'), p.dr / 100); set('drunkword', p.a ? WORDS.find(w => p.dr >= w[0])[1] : 'fantasma');
  width($('sk-luce').lastElementChild, p.cd[0] / K.SPELLS.luce.cd); width($('sk-spingi').lastElementChild, p.cd[1] / K.SPELLS.spingi.cd);
  const crew = meta.players.length > 1 ? meta.players.map(m => { const s = snap.p.find(x => x.id === m.id); return `<li class="${s?.a ? '' : 'dead'}"><i class="dot" style="background:${K.COLORS[m.color]}"></i>${m.name}</li>`; }).join('') : ''; if ($('crew').innerHTML !== crew) $('crew').innerHTML = crew;
}
function prompt(p) {
  let s = ''; const T = lv.truck, self = { x: me.x, z: me.z, yaw: me.yaw }, k = (a, b) => `<kbd>${a}</kbd> ${b}`;
  if (p?.a && !p.down) {
    const h = items.get(p.held), near = Math.hypot(me.x - T.x, me.z - T.z) < 7;
    if (h) { const inZone = h.x > lv.zone.x0 && h.x < lv.zone.x1 && h.z > lv.zone.z0 && h.z < lv.zone.z1; const alone = ITEMS[h.kind].mass === 3 && h.by.length < 2; s = [k('E', inZone ? 'carica qui' : 'posa'), k('Clic', 'lancia'), K.drinkable(h.kind) ? k('Q', 'bevi') : ''].filter(Boolean).join('  ') + (alone && meta.players.length > 1 ? '\nPesante: fatti aiutare' : ''); }
    else { const it = reach(self, items.values(), lv.colliders, i => i.by.length < (ITEMS[i.kind].mass === 3 ? 2 : 1)); if (it) { const d = ITEMS[it.kind], v = [it.litres >= .5 ? `${Math.round(it.litres)} l` : '', it.value ? `${it.value} €` : ''].filter(Boolean).join(', '); s = k('E', `${d.name}${v ? ` (${v})` : ''}`) + (K.drinkable(it.kind) ? '  ' + k('Q', 'bevi') : ''); } else if (near && snap.ok) s = k('H', 'suona il clacson e parti'); }
  }
  if ($('prompt').innerHTML !== s) $('prompt').innerHTML = s;
}
const KEYS = [['W A S D', 'muoviti'], ['Mouse', 'guarda (oppure frecce)'], ['Shift', 'corri, facendo rumore'], ['C', 'punta di zampe, in silenzio'], ['E', 'prendi o posa'], ['Clic', 'lancia, o panciata'], ['Q', 'bevi: cura, ma ubriaca'], ['1 / LUCE', 'abbaglia i mostri che vedono'], ['2 / SPINGI', 'butta via tutto'], ['H', 'parti, a quota raggiunta']];
$('keys').innerHTML = KEYS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
function panel() {
  const el = $('panel'), p = meta.phase; el.hidden = p === 'playing' || !conn; if (el.hidden) return;
  const host = meta.host === myId, r = meta.result, solo = meta.code === 'SOLO';
  const crew = solo ? '' : `<ul class="list">${meta.players.map(m => `<li><i class="dot" style="background:${K.COLORS[m.color]}"></i>${m.name}${m.id === meta.host ? ' (capo)' : ''}</li>`).join('')}</ul>`;
  const go = (s) => host ? `<button class="main" id="go">${s}</button>` : '<p>Aspettate che il capo dia il via.</p>';
  const q = lv.quota, job = `<p>Notte ${meta.night}: <b>${lv.name}</b>. Portate al furgone <b>${q.litres} litri</b> di birra e <b>${q.money} €</b> di roba in ${K.NIGHT_TIME / 60} minuti.</p>`;
  if (p === 'lobby') el.innerHTML = `<div class="card">${solo ? '<h2>Prima notte</h2>' : `<p>Codice squadra</p><div class="codebox">${meta.code}</div>`}${crew}${job}
    <ul class="list"><li><b>Mastro Birraio:</b> è cieco, ma sente passi, botte e voci.</li><li><b>Gnomo della Spina:</b> si muove solo se non lo guardi.</li><li><b>Procione Sbronzo:</b> ruba. Una panciata e molla tutto.</li></ul>${go('Andiamo')}<dl>${$('keys').innerHTML}</dl></div>`;
  else if (p === 'shop') el.innerHTML = `<div class="card"><h2>Notte ${r.night} superata</h2><p>${r.litres} litri e ${r.money} € da ${r.venue}. Mancia: ${r.gain} monete.</p><p class="big">${meta.coins} monete</p>
    <div class="shop">${Object.entries(K.UPGRADES).map(([id, u]) => { const l = meta.up[id], c = K.upgradeCost(id, l); return `<div><b>${u.name} ${'I'.repeat(l)}</b><span>${u.desc}</span><button data-buy="${id}" ${l >= K.UP_MAX || c > meta.coins ? 'disabled' : ''}>${l >= K.UP_MAX ? 'Al massimo' : c + ' monete'}</button></div>`; }).join('')}</div>${crew}${go('Prossimo locale')}</div>`;
  else el.innerHTML = `<div class="card"><h2>${r?.why === 'morti' ? 'Tutti stesi' : 'Tempo scaduto'}</h2><p>Siete arrivati alla notte ${r?.night} con ${r?.litres} litri su ${r?.quota.litres} e ${r?.money} € su ${r?.quota.money}.</p>${crew}${go('Ricomincia dalla prima notte')}</div>`;
}
$('panel').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'go') { snd.start(); lock(); act({ t: 'start' }); } else if (b.dataset.buy) { act({ t: 'buy', id: b.dataset.buy }); snd.play('coin'); } };

function setPause(v) { paused = v && playing(); $('pause').hidden = !paused; if (conn && 'paused' in conn) conn.paused = paused; if (paused) { keys.clear(); labels(); } }
function labels() { $('p-mic').textContent = `Microfono: ${voice.on ? 'acceso' : 'spento'}`; $('p-words').textContent = `Magie a voce: ${voice.words ? 'attive' : 'spente'}`; $('p-snd').textContent = `Suoni: ${snd.muted ? 'spenti' : 'accesi'}`; $('p-calm').textContent = `Sbandate: ${calm ? 'ridotte' : 'intere'}`; }
$('resume').onclick = () => { setPause(false); lock(); }; $('quit').onclick = quit;
$('p-mic').onclick = async () => { const e = await voice.toggleMic(); if (e) $('p-note').textContent = e; labels(); }; $('p-words').onclick = () => { const e = voice.toggleWords(); if (e) $('p-note').textContent = e; labels(); };
$('p-snd').onclick = () => { snd.toggle(); labels(); }; $('p-calm').onclick = () => { calm = !calm; store.set('calm', calm ? 1 : 0); labels(); };

function quit(msg = '') { conn?.close(); conn = null; meta = snap = null; setPause(false); $('pause').hidden = $('panel').hidden = $('hud').hidden = true; $('menu').hidden = false; $('err').textContent = typeof msg === 'string' ? msg : ''; document.exitPointerLock?.(); demo(); }
function enter(kind) { if (conn) return; const name = $('name').value.trim() || 'Orso'; store.set('name', name); $('err').textContent = ''; snd.start();
  if (kind === 'solo') { conn = { send() {}, close() {} }; conn = connectLocal(name, onMsg); panel(); }
  else { const c = $('code').value.trim(); if (kind === 'join' && c.length !== 4) { $('err').textContent = 'Il codice ha 4 lettere.'; return; } conn = connectRemote(name, kind === 'join' ? c : '', onMsg, () => quit('Connessione persa. Riprova.')); } }
$('solo').onclick = () => enter('solo'); $('create').onclick = () => enter('create'); $('join').onsubmit = (e) => { e.preventDefault(); if (SOLO) enter('solo'); else enter('join'); };
$('name').value = store.get('name') || ''; if (SOLO) $('online').hidden = true;
const framed = SOLO && window.self !== window.top; // nei riquadri incorporati il microfono è vietato
if (framed) for (const e of [$('mic'), $('p-mic').parentElement, $('p-note')]) e.hidden = true;

// --------------------------------------------------------------- comandi
function lock() { if (locked || free) return; try { const r = $('view').requestPointerLock?.(); if (r?.catch) r.catch(() => { free = true; }); else if (!$('view').requestPointerLock) free = true; } catch { free = true; } }
document.addEventListener('pointerlockerror', () => { free = true; }); // in alcuni riquadri il blocco del mouse è vietato
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === $('view'); if (was && !locked && playing()) setPause(true); });
let edge = 0;
addEventListener('mousemove', (e) => { if (!playing() || paused || (!locked && !free)) return; me.yaw -= Math.max(-90, Math.min(90, e.movementX)) * .0023; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - e.movementY * .0023)); const f = e.clientX / innerWidth; edge = free ? (f < .1 ? 1 : f > .9 ? -1 : 0) : 0; });
addEventListener('mouseleave', () => { edge = 0; });
addEventListener('mousedown', (e) => { if (!playing() || paused || e.button || e.target.closest('button')) return; if (!locked && !free) return lock(); act({ t: mine()?.a ? 'throw' : 'boo' }); });
addEventListener('blur', () => keys.clear()); addEventListener('contextmenu', (e) => { if (playing()) e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('keydown', (e) => {
  if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!locked || e.code === 'KeyP') { setPause(!paused); if (paused) document.exitPointerLock?.(); } return; }
  if (paused) return; if (/^Arrow|Space|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  const k = { KeyE: { t: 'grab' }, KeyQ: { t: 'drink' }, Digit1: { t: 'spell', id: 'luce' }, Digit2: { t: 'spell', id: 'spingi' }, KeyH: { t: 'horn' } }[e.code]; if (k) act(k);
  if (e.code === 'KeyM' && !framed) voice.toggleMic().then(m => { if (m) toast(m, 4); });
});

// --------------------------------------------------------------- ciclo
function control(dt) {
  const p = mine(); if (!p) return; const has = (...c) => c.some(k => keys.has(k)), dr = p.dr / 100;
  me.yaw += ((has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0) + edge) * 2.2 * dt; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch + ((has('ArrowUp') ? 1 : 0) - (has('ArrowDown') ? 1 : 0)) * 1.6 * dt));
  let f = (has('KeyW') ? 1 : 0) - (has('KeyS') ? 1 : 0), s = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0); if (p.down || paused) f = s = 0;
  const l = Math.hypot(f, s) || 1, moving = f || s, sneak = has('KeyC') && p.a, it = items.get(p.held);
  if (me.stam <= 0) me.winded = true; if (me.stam > .35) me.winded = false;
  const run = has('ShiftLeft', 'ShiftRight') && f > 0 && !sneak && !me.winded; me.stam = Math.max(0, Math.min(1, me.stam + (run && p.a ? -dt / (5 + meta.up.corsa * 1.5) : dt / 4)));
  let v = !p.a ? 7 : sneak ? K.SNEAK : run ? K.RUN * (1 + meta.up.corsa * .06) : K.WALK; if (p.a && it) v *= K.loadFactor(ITEMS[it.kind].mass, it.by.length, meta.up.forza);
  // sbornia: la rotta serpeggia e l'orso scarroccia
  const wob = dr > .15 ? (Math.sin(t * 1.35) + Math.sin(t * 2.3 + 1) * .6) * dr : 0; if (moving) me.yaw += wob * dt * .9;
  const a = me.yaw + wob * .75, [fx, fz] = fwd(a), tx = (fx * f - fz * s) / l * v, tz = (fz * f + fx * s) / l * v;
  const g = 1 - Math.exp(-dt * (p.a ? 11 - dr * 7.5 : 5)); me.vx += (tx - me.vx) * g; me.vz += (tz - me.vz) * g; const dec = Math.exp(-dt * 4.5); me.ix *= dec; me.iz *= dec;
  const ox = me.x, oz = me.z, dx = (me.vx + me.ix) * dt, dz = (me.vz + me.iz) * dt;
  if (p.a) moveCircle(me, dx, dz, K.BEAR_R, lv.colliders); else { me.x = Math.max(-15, Math.min(60, me.x + dx)); me.z = Math.max(-3, Math.min(D + 15, me.z + dz)); }
  me.speed = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, .001); me.sneak = sneak; me.step += me.speed * dt; if (p.a && me.step > (run ? 2.3 : 1.7)) { me.step = 0; if (!sneak) snd.play('step', null, { vol: run ? .5 : .28 }); if (it && ITEMS[it.kind].mass === 3 && it.by.length < 2) snd.play('scrape', null, { vol: .5 }); }
}
let sendT = 0, heartT = 0, creakT = 9;
function view(dt, p) {
  const dr = p.dr / 100, dk = calm ? .3 : 1, k = Math.min(1, me.speed / 3) * (p.a ? 1 : 0), ph = me.step * 3.4;
  me.eye += ((p.down ? .35 : p.a ? (me.sneak ? 1.12 : 1.5) : 1.9) - me.eye) * Math.min(1, dt * 8); me.roll += ((p.down ? 1.1 : Math.sin(t * 1.1) * .2 * dr * dk) - me.roll) * Math.min(1, dt * 6);
  me.shake = Math.max(0, me.shake - dt * 1.6); me.hurt = Math.max(0, me.hurt - dt * 1.3); const sh = me.shake * .05 * dk;
  cam.position.set(me.x + (Math.random() - .5) * sh, me.eye + Math.sin(ph * 2) * .035 * k * dk + (Math.random() - .5) * sh, me.z);
  cam.rotation.set(me.pitch + Math.sin(t * .9) * .09 * dr * dk, me.yaw + Math.sin(t * .7) * .08 * dr * dk, me.roll, 'YXZ');
  const fov = 74 + Math.sin(t * .8) * 9 * dr * dk + (me.speed > 4.8 ? 4 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * .1; cam.updateProjectionMatrix(); }
  const bl = dr > .45 ? ((dr - .4) * 4.5 * (.55 + .45 * Math.sin(t * 1.6)) * dk).toFixed(1) : 0, fil = !p.a ? 'saturate(.35) brightness(1.15)' : dr > .25 ? `blur(${bl}px) saturate(${(1 + dr * .7).toFixed(2)})` : ''; if ($('view').style.filter !== fil) $('view').style.filter = fil;
  $('vig').style.setProperty('--hurt', Math.max(me.hurt, p.a && p.hp < 35 ? .35 + Math.sin(t * 5) * .12 : 0).toFixed(2));
  me.lunge = Math.max(0, (me.lunge || 0) - dt); paws.visible = p.a; const hold = p.held ? 1 : 0; [pawL, pawR].forEach((g, i) => { const q = i ? 1 : -1; g.position.x += (q * (hold ? .3 : .38) - g.position.x) * .2; g.position.y = -.4 + hold * .06 + Math.sin(ph + (i ? Math.PI : 0)) * .025 * k + Math.sin(me.lunge * 9) * .06; g.position.z = -.5 - hold * .08 - Math.sin(Math.min(1, me.lunge * 3) * Math.PI) * .2; });
  myBelly.visible = p.a && !p.down; myBelly.position.set(me.x, me.sneak ? -.3 : Math.sin(ph * 2) * .03 * k, me.z); myBelly.rotation.y = me.yaw; const [fx, fz] = fwd(me.yaw); myBelly.position.x -= fx * .12; myBelly.position.z -= fz * .12;
  const c = Math.cos(me.pitch); torch.position.set(me.x - fz * .25, me.eye + .12, me.z + fx * .25); torch.target.position.set(me.x + fx * c * 6, me.eye + Math.sin(me.pitch) * 6, me.z + fz * c * 6); torch.intensity = p.a ? 34 : 8;
  Object.assign(snd.ear, { x: me.x, z: me.z, yaw: me.yaw });
  const T = lv.truck, dx = T.x - me.x, dz = T.z - 1 - me.z; $('arrow').style.transform = `rotate(${(me.yaw - Math.atan2(-dx, -dz)).toFixed(3)}rad)`; set('dist', `Furgone ${Math.round(Math.hypot(dx, dz))} m`);
  if ((heartT -= dt) <= 0) { const m = Math.min(99, ...snap.m.filter(m => m.k !== 'procione').map(m => Math.hypot(m.x - me.x, m.z - me.z))); heartT = m < 12 && p.a ? .45 + m * .06 : .4; if (m < 12 && p.a) snd.play('heart', null, { vol: .75 - m * .05 }); }
  if ((creakT -= dt) <= 0) { creakT = 7 + Math.random() * 14; snd.play('creak', { x: me.x + Math.random() * 20 - 10, z: me.z + Math.random() * 20 - 10 }, { vol: .5 }); }
}
function nameTag(text, color) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = '600 44px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#17120f'; g.strokeText(text, 128, 46); g.fillStyle = color; g.fillText(text, 128, 46); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); s.scale.set(1.5, .375, 1); s.position.y = 2.4; return s; }
function drawCrew(dt) {
  const k = 1 - Math.exp(-dt * 13); let oi = 0, gi = 0; for (const l of glows) l.intensity *= .9;
  for (const p of snap?.p || []) {
    const m = meta?.players.find(q => q.id === p.id); if (!m) continue; let b = bears.get(p.id);
    if (!b || b.color !== m.color) { b?.root.removeFromParent(); b = { color: m.color, root: new THREE.Group(), bear: makeBear(m.color), ghost: makeGhost(m.color), x: p.x, z: p.z, yaw: p.yaw }; b.root.add(b.bear.root, b.ghost, nameTag(m.name, K.COLORS[m.color])); scene.add(b.root); bears.set(p.id, b); }
    const own = p.id === myId; if (p.g && glows[gi]) { const l = glows[gi++]; l.intensity = 40; l.position.set(own ? me.x : b.x, 2.4, own ? me.z : b.z); }
    b.root.visible = !own && playing(); if (own || !playing()) continue;
    const ox = b.x, oz = b.z; if (Math.hypot(p.x - b.x, p.z - b.z) > 5) { b.x = p.x; b.z = p.z; } b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; b.yaw = lerpA(b.yaw, p.yaw, k); const sp = Math.hypot(b.x - ox, b.z - oz) / Math.max(dt, .001); b.sp = (b.sp || 0) * .8 + sp * .2;
    b.root.position.set(b.x, 0, b.z); b.bear.root.rotation.y = b.ghost.rotation.y = b.yaw; b.bear.root.visible = p.a; b.ghost.visible = !p.a; b.ghost.position.y = .15 + Math.sin(t * 2.2) * .12;
    b.bear.update(dt, { speed: b.sp, hold: !!p.held, down: p.down, drunk: p.dr, pitch: p.pitch, talk: p.v, sneak: p.sn, t }); b.st = (b.st || 0) + b.sp * dt; if (p.a && b.st > 1.8) { b.st = 0; if (!p.sn) snd.play('step', b, { vol: .4, range: 14 }); }
    const l = others[oi++]; if (l) { const [fx, fz] = fwd(b.yaw), c = Math.cos(p.pitch); l.intensity = p.a && !p.down ? 20 : 0; l.position.set(b.x + fx * .5, 1.85, b.z + fz * .5); l.target.position.set(b.x + fx * c * 6, 1.8 + Math.sin(p.pitch) * 6, b.z + fz * c * 6); }
  }
  for (; oi < 3; oi++) others[oi].intensity = 0; for (const [id, b] of bears) if (!snap?.p.some(p => p.id === id)) { b.root.removeFromParent(); bears.delete(id); }
}
function drawWorld(dt) {
  const k = 1 - Math.exp(-dt * 13), k2 = 1 - Math.exp(-dt * 20);
  for (const it of items.values()) { const o = it.obj, q = it.by.includes(myId) ? k2 : k; o.position.x += (it.x - o.position.x) * q; o.position.y += (it.y - o.position.y) * q; o.position.z += (it.z - o.position.z) * q; o.rotation.y = lerpA(o.rotation.y, it.yaw, q); o.visible = Math.hypot(o.position.x - cam.position.x, o.position.z - cam.position.z) < 34; }
  (snap?.m || []).forEach((s, i) => {
    let m = mons[i]; if (!m || m.kind !== s.k) { m?.root.removeFromParent(); m = mons[i] = makeMonster(s.k); m.root.position.set(s.x, 0, s.z); scene.add(m.root); }
    const r = m.root; if (Math.hypot(s.x - r.position.x, s.z - r.position.z) > 5) r.position.set(s.x, 0, s.z); const ox = r.position.x, oz = r.position.z; r.position.x += (s.x - ox) * k; r.position.z += (s.z - oz) * k; r.rotation.y = lerpA(r.rotation.y, s.yaw, k);
    m.st = (m.st || 0) + Math.hypot(r.position.x - ox, r.position.z - oz); if (s.k === 'mastro' && m.st > 1.5) { m.st = 0; snd.play('thud', r.position, { vol: .55, range: 20 }); } if (s.k === 'mastro' && Math.random() < dt * .12) snd.play('sniff', r.position, { vol: .9 });
    m.update(dt, { ...s, c: items.size && [...items.values()].some(q => !q.by.length && Math.abs(q.y - 1.15) < .02 && Math.hypot(q.x - s.x, q.z - s.z) < .3) }, t);
  });
  // cinque luci vere, assegnate alle lampade più vicine
  const near = built.lamps.map(l => [l, Math.hypot(l.x - cam.position.x, l.z - cam.position.z)]).filter(q => q[1] < 26).sort((a, b) => a[1] - b[1]).slice(0, 5).map(q => q[0]);
  for (const l of lamps) if (l.userData.r && !near.includes(l.userData.r)) { l.intensity *= Math.exp(-dt * 7); if (l.intensity < .4) l.userData.r = null; }
  for (const r of near) if (!lamps.some(l => l.userData.r === r)) { const l = lamps.find(l => !l.userData.r); if (l) { l.userData.r = r; l.position.set(r.x, 2.3, r.z); l.intensity = 0; } }
  for (const l of lamps) { const r = l.userData.r; if (r && near.includes(r)) { const fl = r.flicker && Math.sin(t * 13 + r.ph) + Math.sin(t * 7.3 + r.ph * 2) > 1.35 ? .25 : 1; l.intensity += (24 * fl - l.intensity) * Math.min(1, dt * 9); } }
}
// scena del menu: la squadra davanti al furgone
const cast = [0, 1, 2, 3].map(i => { const b = makeBear(i); scene.add(b.root); return b; });
function demo() { setLevel(20 + (Math.random() * 900 | 0) * 3, 1, 1); setPuddles([]); }
function showroom(dt) {
  const T = lv.truck, n = conn && meta && meta.code !== 'SOLO' ? meta.players.length : 4;
  cast.forEach((b, i) => { b.root.visible = i < n; b.root.position.set(T.x + [-1.6, 1.5, -.3, 2.9][i], 0, T.z - [3.9, 3.7, 3.0, 2.9][i]); b.root.rotation.y = [.25, -.2, .05, -.35][i]; b.update(dt, { t: t + i * 2, drunk: [20, 60, 35, 80][i], talk: 0, hold: i === 1 }); });
  const a = Math.sin(t * .12) * .16, r = 5.6, cx = T.x + (innerWidth > 800 ? 1.9 : 0); cam.position.set(cx + Math.sin(a) * r, 1.75, T.z - 3 - Math.cos(a) * r); cam.lookAt(cx, 1.3, T.z - 2.5); if (cam.fov !== 52) { cam.fov = 52; cam.updateProjectionMatrix(); }
  torch.position.set(T.x - 3, 3.6, T.z - 8.6); torch.target.position.set(T.x, .9, T.z - 3); torch.intensity = 42; paws.visible = myBelly.visible = false; $('view').style.filter = ''; $('vig').style.setProperty('--hurt', 0);
}
const mug = itemModel('boccale'); mug.position.set(0, .78, -.62); mug.scale.setScalar(1.3); cast[1].root.add(mug);

let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!paused || !conn || !('paused' in conn)) t += dt; if (!lv) return;
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on'); voice.update(); width($('mic').lastElementChild, voice.vol); if (snd.amb) snd.amb.gain.value += ((playing() ? .5 : .1) - snd.amb.gain.value) * .02;
  const p = mine(), live = playing() && p; cast.forEach(b => { if (live) b.root.visible = false; });
  if (live) { control(dt); if ((sendT -= dt) <= 0) { sendT = .045; act({ t: 'in', x: me.x, z: me.z, yaw: me.yaw, pitch: me.pitch, sneak: me.sneak, vol: voice.vol }); } view(dt, p); prompt(p); } else showroom(dt);
  drawCrew(dt); drawWorld(dt); fx.update(dt); renderer.render(scene, cam);
}
demo(); document.fonts?.load('20px "Bowlby One"').then(() => { if (!conn) demo(); }).catch(() => {}); requestAnimationFrame(frame);
window.__bb = { me, renderer, scene, cam, get snap() { return snap; }, get lv() { return lv; }, get conn() { return conn; }, items }; // per i test nel browser
