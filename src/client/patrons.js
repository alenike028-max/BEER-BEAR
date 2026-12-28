/** Clienti fantasma nella scena: corpo, fumetto con la birra chiesta e lista degli ordini. */
import * as THREE from 'three';
import { GUESTS, PATIENCE, FURY, facingGuest } from '../shared/guests.js';
import { ITEMS } from '../shared/constants.js';
import { Parts, MATC } from './parts.js';
import { itemModel, mug } from './props.js';
import { ghostMat } from './characters.js';
import { bodyOf } from './bodies.js';
import { rig } from './brutes.js';
const HX = Math.PI / 2, gl = { m: 'gloss' }, sh = { m: 'shiny' }, RED = new THREE.Color('#a3352a'), HOT = new THREE.Color('#8f1d10'), low = (s) => s[0].toLowerCase() + s.slice(1);
const DRESS = {
  ragioniere(p) { // bombetta, occhiali, baffi e cravatta
    p.lat([[.46, 1.79], [.47, 1.81], [.3, 1.83], [.29, 1.98], [.2, 2.09], [0, 2.12]], 0, 0, 0, '#20242c', gl, 32); p.lat([[.305, 1.84], [.3, 1.89]], 0, 0, 0, '#8a6a2c', sh, 32);
    for (const s of [-1, 1]) { p.tor(.085, .014, s * .12, 1.62, -.33, '#d8a03a', sh); p.cap(.04, .13, s * .09, 1.46, -.34, '#3a2416', { rz: s * 1.2 }); } p.box(.05, .012, .012, 0, 1.63, -.36, '#d8a03a', sh);
    p.rbox(.1, .08, .06, .02, 0, 1.22, -.37, '#6e1c1c', gl); p.rbox(.13, .4, .04, .02, 0, .98, -.47, '#6e1c1c', { ...gl, rx: .22 });
  },
  nonna(p) { // crocchia, scialle e occhiali a mezzaluna
    p.sph(.31, 0, 1.76, .06, '#a9a5a8', { sy: .72 }, 28); p.sph(.17, 0, 2.02, .1, '#a9a5a8', {}, 22); p.cap(.012, .5, 0, 2.02, .1, '#d8a03a', { ...sh, rz: 1.1 }); for (const s of [-1, 1]) { p.tor(.07, .012, s * .12, 1.58, -.34, '#d8a03a', sh); p.sph(.035, s * .32, 1.5, -.08, '#a88b45', sh, 14); }
    p.lat([[.31, 1.38], [.5, 1.2], [.62, .84], [.59, .84], [.47, 1.18], [.29, 1.36]], 0, 0, 0, '#4a3352', { paint: (x, y, z) => Math.sin(Math.atan2(z, x) * 14) * Math.sin(y * 34) > .2 ? '#75607c' : '#4a3352' }, 40); p.sph(.055, 0, 1.24, -.42, '#a88b45', sh, 14);
  },
  facchino(p) { // coppola, fazzoletto e cinghie da trasporto
    p.lat([[.34, 1.76], [.38, 1.84], [.3, 1.95], [0, 1.98]], 0, 0, .02, '#5d4630', { paint: (x, y, z) => (Math.floor(x * 14) + Math.floor(z * 14)) % 2 ? '#5d4630' : '#735638' }, 32); p.rbox(.42, .035, .24, .016, 0, 1.79, -.36, '#6d4526', { rx: -.12 });
    p.lat([[.33, 1.24], [.39, 1.3], [.33, 1.38]], 0, 0, 0, '#7a2420', {}, 30); p.cyl(.02, .13, .2, 0, 1.18, -.38, '#7a2420', { rx: .3 }, 4); for (const s of [-1, 1]) { p.rbox(.09, .62, .03, .012, s * .22, .92, -.43, '#6d4526', { rx: .12, ry: s * -.45 }); p.cap(.045, .1, s * .07, 1.45, -.35, '#6b3d1c', { rz: s * 1.35 }); }
  },
};
const lathe = new THREE.LatheGeometry(new THREE.SplineCurve([[.46, .02], [.42, .3], [.4, .7], [.41, 1.02], [.34, 1.24], [.23, 1.37], [.29, 1.56], [.28, 1.74], [.16, 1.87], [0, 1.9]].map(a => new THREE.Vector2(...a))).getPoints(40).map(v => (v.x = Math.max(0, v.x), v)), 72), arm = new THREE.CapsuleGeometry(.09, .34, 6, 14).translate(0, -.2, 0);
const HEAD = { // solo quello che sta in testa: il resto è il corpo
  ragioniere(p) { p.lat([[.46, 1.86], [.47, 1.88], [.34, 1.9], [.33, 2.05], [.24, 2.16], [0, 2.19]], 0, 0, 0, '#15181d', gl, 32); p.lat([[.345, 1.91], [.34, 1.96]], 0, 0, 0, '#5a4520', sh, 32); for (const s of [-1, 1]) p.tor(.082, .009, s * .11, 1.62, -.35, '#8a6d34', sh); p.box(.05, .01, .01, 0, 1.63, -.36, '#8a6d34', sh); },
  nonna(p) { for (const s of [-1, 1]) p.tor(.075, .008, s * .11, 1.6, -.35, '#8a6d34', sh); p.box(.05, .01, .01, 0, 1.61, -.36, '#8a6d34', sh); },
  facchino(p) { p.lat([[.35, 1.82], [.42, 1.9], [.33, 2.01], [0, 2.04]], 0, 0, .02, '#33291d', { paint: (x, y, z) => (Math.floor(x * 14) + Math.floor(z * 14)) % 2 ? '#33291d' : '#40331f' }, 32); p.rbox(.42, .035, .24, .016, 0, 1.85, -.38, '#2e2117', { rx: -.12 }); },
};
function realGuest(k) {
  const root = new THREE.Group(), body = new THREE.Group(), tone = GUESTS[k].color, skin = ghostMat('#b9c6c4', tone), rag = ghostMat(tone, tone), orb = new THREE.MeshBasicMaterial({ color: '#dff0ee' }); root.add(body);
  for (const m of [skin, rag]) { m.vertexColors = true; m.depthWrite = true; m.opacity = .72; m.emissiveIntensity = .16; } const J = rig(body, k, { mat: { ghost: skin, shroud: rag, orb } }), b = J.b, e = b.prims.filter(p => p.m === 'orb').map(p => p.lo.map((v, i) => v + p.s[i] / 2)), ey = e[0][1], ez = e[0][2], q = .345; body.traverse(o => { o.castShadow = false; });
  const p = new Parts(MATC); HEAD[k](p); const hat = p.group(false), h = b.at.head; hat.scale.set(q, q, q); hat.position.set(-h[0], ey - h[1] - 1.62 * q, ez - h[2] - .028 + .35 * q); J.head.add(hat);
  if (k === 'nonna') { const hair = new Parts(MATC); hair.sph(.098, 0, ey - h[1] + .055, ez - h[2] + .105, '#8f8d8c', { sy: .82, sz: 1.08 }, 26); hair.sph(.05, 0, ey - h[1] + .12, ez - h[2] + .19, '#8f8d8c', {}, 18); J.head.add(hair.group(false)); }
  const calm = orb.color.clone(), hot = new THREE.Color('#ff4a22'), skinC = skin.color.clone(), ragC = rag.color.clone(), em = rag.emissive.clone(); let fury = 0;
  return { root, body, kind: k, update(dt, s, t) {
    fury += ((s.s === 2 ? 1 : 0) - fury) * Math.min(1, dt * 4); const f = fury, w = s.s === 1 ? 1 - f : 0; skin.color.copy(skinC).lerp(RED, f * .6); rag.color.copy(ragC).lerp(RED, f); for (const m of [skin, rag]) m.emissive.copy(em).lerp(HOT, f); orb.color.copy(calm).lerp(hot, f);
    body.position.set(f * Math.sin(t * 41) * .015, .12 + Math.sin(t * 1.9) * .06, 0); body.rotation.set(f * -.12, 0, Math.sin(t * 1.3) * .035 + (s.st ? Math.sin(t * 9) * .2 : 0)); body.scale.setScalar(1.06 + f * .12);
    J.torso.rotation.set(-.06 - f * .3 + Math.sin(t * 1.1) * .03, Math.sin(t * .7) * .1, 0); J.head.rotation.set(-.05 + f * .3 + Math.sin(t * 1.5) * .05, Math.sin(t * .6) * .3 * (1 - f), Math.sin(t * .9) * .1 + f * Math.sin(t * 33) * .07); J.jaw.rotation.x = f * (.75 + Math.sin(t * 27) * .12) + w * up0(Math.sin(t * 7)) * .12;
    J.aL.rotation.set(.12 + f * 1.55 + Math.sin(t * 1.7) * .06, 0, -.12 - f * .1); J.fL.rotation.x = .35 + f * .3; J.aR.rotation.set(.12 + f * 1.7 + w * (1.1 + Math.sin(t * 5) * .12), 0, .12); J.fR.rotation.x = .35 + f * .3 + w * (.7 + Math.sin(t * 5) * .25); J.lL.rotation.x = .12 + Math.sin(t * 1.2) * .08; J.kL.rotation.x = -.35; J.lR.rotation.x = Math.sin(t * 1.2 + 2) * .08; J.kR.rotation.x = -.5;
  } };
}
const up0 = (x) => Math.max(0, x);
export function makeGuest(k) {
  if (bodyOf(k)) return realGuest(k);
  const root = new THREE.Group(), body = new THREE.Group(), mat = ghostMat(GUESTS[k].color, GUESTS[k].color); mat.opacity = .62; mat.emissiveIntensity = .3; root.add(body); body.add(new THREE.Mesh(lathe, mat));
  const arms = [-1, 1].map(s => { const a = new THREE.Mesh(arm, mat); a.position.set(s * .43, 1.16, -.05); body.add(a); return a; }), p = new Parts(MATC), calm = new Parts(MATC), wild = new Parts(MATC);
  DRESS[k](p); for (const s of [-1, 1]) { calm.sph(.066, s * .12, 1.62, -.27, '#050607', { sy: 1.2 }, 16); calm.sph(.011, s * .12, 1.615, -.334, '#dfeef0', { m: 'glow' }, 8); wild.sph(.088, s * .125, 1.63, -.265, '#040202', { sy: 1.35 }, 16); wild.sph(.017, s * .12, 1.62, -.352, '#ff5a30', { m: 'glow' }, 8); } calm.sph(.05, 0, 1.44, -.28, '#0a0c0d', { sy: .5 }, 14); wild.sph(.125, 0, 1.3, -.27, '#040202', { sy: 2.1, sx: .85 }, 20); for (let i = -2; i <= 2; i++) { wild.cyl(.002, .013, .09, i * .038, 1.5 - Math.abs(i) * .02, -.375, '#a89c78', { ...gl, rx: Math.PI }, 6); wild.cyl(.002, .012, .07, i * .036, 1.11 + Math.abs(i) * .02, -.36, '#a89c78', gl, 6); }
  const A = calm.group(false), B = wild.group(false); body.add(p.group(false), A, B); const base = mat.color.clone(), glow = mat.emissive.clone(); let fury = 0;
  return { root, body, kind: k, update(dt, s, t) {
    fury += ((s.s === 2 ? 1 : 0) - fury) * Math.min(1, dt * 4); mat.color.copy(base).lerp(RED, fury); mat.emissive.copy(glow).lerp(HOT, fury); A.visible = s.s !== 2; B.visible = s.s === 2;
    body.position.set(fury * Math.sin(t * 41) * .02, .1 + Math.sin(t * 1.9) * .07, 0); body.rotation.z = Math.sin(t * 1.3) * .04 + (s.st ? Math.sin(t * 9) * .2 : 0); body.rotation.x = fury * -.14; body.scale.setScalar(1 + fury * .12);
    arms.forEach((a, i) => { const q = i ? 1 : -1; a.rotation.set(fury * 2.3 + (s.s === 1 && i ? 1.9 + Math.sin(t * 5) * .22 : .25 + Math.sin(t * 1.7 + i) * .12) * (1 - fury), 0, q * (.35 - fury * .2)); });
  } };
}
// fumetto: disco color schiuma con la pazienza che si consuma attorno
const VS = 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', FS = 'varying vec2 u;uniform float k;uniform vec3 c;void main(){float r=length(u),w=fwidth(r)*1.5;float a=1.-smoothstep(.98-w,.98,r);float g=atan(u.x,u.y)/6.28318+.5;vec3 q=mix(vec3(.04,.037,.033),vec3(.86,.8,.67),1.-smoothstep(.76-w,.76,r));if(r>.8&&r<.94)q=g<k?c:vec3(.2,.18,.15);if(a<.02)discard;gl_FragColor=vec4(q,a*.96);}';
function bubble(kind) {
  const g = new THREE.Group(), m = new THREE.ShaderMaterial({ transparent: true, uniforms: { k: { value: 1 }, c: { value: new THREE.Color('#d99a3c') } }, vertexShader: VS, fragmentShader: FS }), o = itemModel(kind), box = new THREE.Box3().setFromObject(o), sz = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), k = .52 / Math.max(sz.x, sz.y, sz.z), pic = new THREE.Group();
  o.position.sub(mid); pic.add(o); pic.scale.setScalar(k); pic.position.z = .26; g.add(new THREE.Mesh(new THREE.PlaneGeometry(.92, .92), m), pic); return { g, u: m.uniforms, pic, kind };
}
const side = new THREE.Vector3(), inv = new THREE.Quaternion();
export class Patrons {
  constructor(scene) { this.scene = scene; this.map = new Map(); this.html = ''; this.seen = new Set(); }
  update(dt, t, list, cam, fx) {
    const on = new Set((list || []).map(s => s.k)); for (const [k, g] of this.map) if (!on.has(k)) { g.root.removeFromParent(); this.map.delete(k); }
    for (const s of list || []) {
      let g = this.map.get(s.k); if (!g) { g = makeGuest(s.k); g.root.position.set(s.x, 0, s.z); g.root.rotation.y = s.yaw; this.scene.add(g.root); this.map.set(s.k, g); this.seen.add('+' + s.k); }
      const r = g.root, q = 1 - Math.exp(-dt * 10); if (Math.hypot(s.x - r.position.x, s.z - r.position.z) > 5) r.position.set(s.x, 0, s.z); r.position.x += (s.x - r.position.x) * q; r.position.z += (s.z - r.position.z) * q; const a = s.yaw - r.rotation.y; r.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * q;
      r.visible = Math.hypot(r.position.x - cam.position.x, r.position.z - cam.position.z) < 32; g.update(dt, s, t);
      if (g.bub?.kind !== s.o) { g.bub?.g.removeFromParent(); g.bub = s.o ? bubble(s.o) : null; if (g.bub) { g.pop = 0; r.add(g.bub.g); } }
      if (g.bub) { g.pop = Math.min(1, g.pop + dt * 3); const B = g.bub, e = 1 + Math.sin(g.pop * Math.PI) * .25; side.set(1, 0, 0).applyQuaternion(cam.quaternion); inv.copy(r.quaternion).invert(); B.g.position.copy(side).multiplyScalar(.92).applyQuaternion(inv); B.g.position.y = 1.86 + Math.sin(t * 2) * .03; B.g.quaternion.copy(inv).multiply(cam.quaternion); B.g.scale.setScalar(g.pop * e); B.pic.rotation.y = Math.sin(t * 1.1) * .5; B.u.k.value = s.t / (s.s === 2 ? FURY : PATIENCE); B.u.c.value.set(s.s === 2 || s.t < 30 ? '#c8402a' : '#d99a3c'); }
      if (s.s === 2 && Math.random() < dt * 9) fx.puff(r.position.x, .4, r.position.z, 1, '#3a2a28', { size: .5, alpha: .5, up: .8, spread: .3, life: .8 });
    }
  }
  /** Ordini aperti, il più urgente in cima. */
  board(el, list, roomOf) {
    const h = (list || []).filter(s => s.s).sort((a, b) => b.s - a.s || a.t - b.t).map(s => `<li class="${s.s === 2 ? 'mad' : s.t < 30 ? 'late' : ''}"><b>${ITEMS[s.o].name}</b><time>${s.s === 2 ? 'arrabbiato' : `${s.t / 60 | 0}:${String(s.t % 60).padStart(2, '0')}`}</time><small>${GUESTS[s.k].name}${roomOf(s) ? `, ${roomOf(s)}` : ''}</small></li>`).join('');
    if (h !== this.html) el.innerHTML = this.html = h; el.hidden = !h;
  }
  /** Riga d'aiuto davanti a un cliente: se hai la cosa giusta si serve con E. */
  hint(self, list, cols, held, key) {
    const g = list && facingGuest(self, list, cols); if (!g) return ''; const G = GUESTS[g.k];
    if (held?.kind === g.o) return `${key('E', `servi ${G.name}`)}${g.s === 1 ? `\n${G.help[0].toUpperCase() + G.help.slice(1)}` : '\nCosì si calma'}`;
    return held || g.s === 2 ? '' : `${G.name} vuole: ${low(ITEMS[g.o].name)}\nSe ${g.k === 'nonna' ? 'la' : 'lo'} servi, ${G.help}`;
  }
  /** Nomi sospesi: da vicino sempre, da lontano solo se hai in mano ciò che ha chiesto. */
  tags(me, list, held, sees) {
    return (list || []).filter(s => s.s).map(s => { const g = this.map.get(s.k), p = g?.root.position || s, d = Math.hypot(p.x - me.x, p.z - me.z), mine = held?.kind === s.o; return (mine || d < 13 && sees(p.x, p.z)) && [p.x, 2.5, p.z, GUESTS[s.k].name, mine ? `la vuole lui, ${Math.round(d)} m`.replace('lui', s.k === 'nonna' ? 'lei' : 'lui') : '', 0, s.s === 2 ? '#ff5a3c' : GUESTS[s.k].color]; }).filter(Boolean);
  }
}
/** Che cosa dire quando succede qualcosa. */
export const say = {
  ordine: (e) => e.again ? `${GUESTS[e.k].name} ha cambiato idea: ora vuole ${low(ITEMS[e.o].name)}.` : `${GUESTS[e.k].name} vuole: ${low(ITEMS[e.o].name)}. In cambio ${GUESTS[e.k].help}.`,
  servito: (e) => { const n = GUESTS[e.k].name; return e.pace ? `${n} si calma e se ne va.` : e.k === 'ragioniere' ? `${n} ringrazia: ${e.v} € di mancia.` : e.k === 'nonna' ? `${n} canta la ninna nanna: mostri a dormire per 15 secondi.` : e.what ? `${n} ha caricato: ${low(ITEMS[e.what].name)}.` : `${n} ringrazia.`; },
  furia: (e) => `${GUESTS[e.k].name} ha perso la pazienza! LUCE (1) lo scaccia, oppure portagli: ${low(ITEMS[e.o].name)}.`.replace(...(e.k === 'nonna' ? ['lo scaccia, oppure portagli', 'la scaccia, oppure portale'] : ['', ''])),
  addio: (e) => `${GUESTS[e.k].name} ${{ luce: 'è svanit' + (e.k === 'nonna' ? 'a' : 'o') + ' nella luce', niente: 'se ne va: non c\'è più niente da ordinare', stanco: 'si è stancat' + (e.k === 'nonna' ? 'a' : 'o') + ' e se ne va' }[e.why]}.`,
};
