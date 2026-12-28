import * as Secret from './secret.js';
import * as K from './constants.js';
import { moveCircle, segBlocked, mulberry } from './physics.js';
import { cleanLook, EMOTES } from './looks.js';
import { reach, facing } from './reach.js';
import * as Chaos from './chaos.js';
import * as Boss from './boss.js';
import * as Modes from './modes.js';
import * as Guide from './guide.js';
import * as Brews from './brews.js';
import * as Guests from './guests.js';
import * as Grip from './grip.js';
import { generateLevel } from './level.js';
import { Nav } from './nav.js';
import { score } from './daily.js';

const { ITEMS, fwd, W, D } = K;
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null;
const r2 = (v) => Math.round(v * 100) / 100;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inHouse = (p) => p.z < D - 0.2 && p.x > 0 && p.x < W;

/**
 * Tutta la simulazione di una stanza. Nessun I/O: `send(id, msg)` consegna un messaggio a un giocatore.
 * Fasi: lobby -> playing -> shop -> playing ... oppure over -> lobby.
 */
export class Room {
  constructor(code, send, seed = Date.now(), day = null, guide = false) {
    this.code = code; this.send = send; this.rnd = mulberry(seed);
    this.players = new Map(); this.phase = 'lobby'; this.now = 0; this.host = null; this.events = [];
    this.day = day; this.lesson = guide; this.mode = 'notte'; this.from = day?.night || 1; this.resetRun(); this.newLevel();
  }
  resetRun() { this.night = this.from; this.coins = 0; this.up = Object.fromEntries(Object.keys(K.UPGRADES).map(k => [k, Math.floor(this.from / 5)])); }
  all(msg) { for (const id of this.players.keys()) this.send(id, msg); }
  ev(e, o = {}) { this.events.push({ e, ...o }); }
  maxHp() { return 100 + this.up.pancia * 25; }

  crewNow() { return Math.max(1, this.players.size - (this.mode === 'traditore' ? 1 : 0)); } // il traditore non aiuta
  newLevel() {
    if (this.day) this.rnd = mulberry(this.day.seed); // ogni tentativo riparte uguale
    this.seed = this.lesson ? Guide.SEED : this.day ? this.day.seed : this.rnd() * 1e9 | 0;
    this.crew = this.crewNow();
    this.level = generateLevel(this.seed, this.night, this.crew, this.mode);
    this.cols = this.level.colliders; this.nav = new Nav(this.cols, { x: this.level.doorX, z: D - 1 });
    this.nextItem = 1; this.items = new Map(); this.puddles = []; this.loaded = 0;
    this.mod = this.level.mod; if (this.mod === 'bagnato') for (const r of this.level.rooms) if (this.rnd() < 0.8) this.puddles.push({ x: r2(r.cx + (this.rnd() - .5) * 6), z: r2(r.cz + (this.rnd() - .5) * 6), r: 1, t: 1e6 });
    this.time = K.MODES[this.mode].time; this.t = 0; this.money = 0; this.litres = 0; this.spare = this.crew === 1 ? 1 : 0;
    for (const it of this.level.items) this.addItem(it.kind, it.x, it.z);
    const far = [...this.level.rooms].sort((a, b) => Math.hypot(b.cx - this.level.doorX, b.cz - D) - Math.hypot(a.cx - this.level.doorX, a.cz - D));
    const at = (i) => this.nav.pos(this.nav.cell({ x: far[i].cx + 2.6, z: far[i].cz + 2.6 }));
    this.den = at(3);
    const base = { yaw: 0, stun: 0, path: null, repath: 0, mode: 'wander', cd: 0, wind: 0 };
    this.monsters = [
      { ...base, type: 'mastro', ...at(0), heard: 0, wait: 0 },
      { ...base, type: 'gnomo', ...at(5), seen: false },
      { ...base, type: 'procione', ...this.den, carry: 0 }];
    if (this.night >= 5) this.monsters.push({ ...base, type: 'gnomo', ...at(8), seen: false });
    if (this.night >= 8) this.monsters.push({ ...base, type: 'mastro', ...at(9), heard: 0, wait: 0 });
    if (this.mode === 'notte') Chaos.setup(this); else Modes.setup(this); Boss.setup(this); if (this.lesson) Guide.setup(this);
    this.guests = []; if (this.mode === 'notte' && !this.lesson) Guests.setup(this);
    let i = 0; for (const p of this.players.values()) this.spawn(p, i++);
  }
  addItem(kind, x, z, extra = {}) {
    const d = ITEMS[kind], it = { id: this.nextItem++, kind, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: this.rnd() * 6.28, value: d.value, litres: d.litres, hp: 1, by: [], loaded: false, hitCd: 0, dirty: true, ...extra };
    this.items.set(it.id, it); return it;
  }
  spawn(p, i = 0) {
    const s = this.lesson ? { x: this.level.doorX, z: D + 5 } : (this.mode !== 'notte' && Modes.spot(this, p, i)) || this.level.spawn[i % 4];
    Object.assign(p, { x: s.x, z: s.z, yaw: 0, pitch: 0, hp: this.maxHp(), alive: true, held: 0, drunk: 0, down: 0, sneak: false, vol: 0,
      cds: { luce: 0, spingi: 0, bump: 0, boo: 0, drink: 0, use: 0 }, ride: 0, grip: null, dance: 0, glow: 0, brew: '', brewT: 0, budget: 2, stepN: 0, hic: 5, fall: 8, moved: 0, ready: false, hurtCd: 0 });
    this.send(p.id, { t: 'tp', x: p.x, z: p.z, yaw: s.yaw || 0 });
  }

  // ---------------------------------------------------------------- entrate e uscite
  join(id, name, look) {
    if (this.players.size >= K.MAX_PLAYERS) return false;
    const used = [...this.players.values()].map(p => p.color);
    const p = { id, name: String(name || '').replace(/[<>&"'\p{C}]/gu, '').trim().slice(0, 14) || 'Orso', color: [0, 1, 2, 3].find(c => !used.includes(c)) };
    p.look = cleanLook(look, 99, p.color); p.st = this.stats(); Modes.join(this, p);
    this.players.set(id, p); if (!this.host) this.host = id;
    if (this.phase !== 'playing') this.newLevel(); else { this.spawn(p, p.color); if (this.mode === 'rissa') p.alive = false; if (this.mode === 'traditore') this.send(id, { t: 'ruolo', r: 'onesto' }); }
    if (this.phase === 'playing') this.send(id, this.levelMsg()); else this.all(this.levelMsg());
    this.meta(); return true;
  }
  leave(id) {
    const p = this.players.get(id); if (!p) return;
    this.drop(p); for (const it of [...this.items.values()]) if (it.owner === id) this.remove(it);
    this.players.delete(id);
    if (this.host === id) this.host = this.players.keys().next().value ?? null;
    this.meta();
  }
  stats() { return { carichi: 0, sorsi: 0, rotti: 0, cadute: 0, botte: 0, panciate: 0, fuori: 0, ko: 0, furti: 0, sabotaggi: 0, brillo: 0, serviti: 0 }; }
  levelMsg() { return { t: 'level', seed: this.seed, night: this.night, crew: this.crew, mode: this.mode, quota: this.lesson ? this.level.quota : undefined, items: [...this.items.values()].map(i => this.packItem(i)), puddles: this.puddles }; }
  meta() {
    this.all({ t: 'meta', code: this.code, phase: this.phase, host: this.host, night: this.night, from: this.from, day: this.day?.day || null, guide: this.lesson || undefined, mode: this.mode, coins: this.coins, up: this.up, result: this.result || null,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, color: p.color, look: p.look, ready: p.ready, team: p.team, wins: p.wins })) });
  }

  // ---------------------------------------------------------------- messaggi
  msg(id, m) {
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object') return;
    const playing = this.phase === 'playing', act = playing && p.alive && p.down <= 0 && !this.vote && !Grip.stuck(p);
    switch (m.t) {
      case 'in': return this.input(p, m);
      case 'rtc': { // contatti per la voce: si inoltrano a un compagno, con un tetto alla raffica
        const T = Date.now(), n = Math.min(120, (p.rtcN ?? 120) + (T - (p.rtcT || T)) * .02); p.rtcT = T; p.rtcN = Math.max(0, n - 1);
        if (n >= 1 && m.to !== id && this.players.has(m.to) && m.d && typeof m.d === 'object' && JSON.stringify(m.d).length < 12000) this.send(m.to, { t: 'rtc', from: id, d: m.d }); return;
      }
      case 'start':
        if (id !== this.host || playing || (this.mode !== 'notte' && !Modes.canStart(this))) return;
        if (this.phase === 'over') this.resetRun();
        this.result = null; if (this.phase !== 'lobby' || this.crew !== this.crewNow() || this.mode === 'duello') this.newLevel(); this.phase = 'playing'; for (const o of this.players.values()) { o.st = this.stats(); o.ready = false; } this.all(this.levelMsg()); if (this.mode !== 'notte') Modes.begin(this); this.meta(); return;
      case 'fiuta': if (playing && this.lesson) this.guide.sniff = true; return;
      case 'salta': if (playing && this.lesson) Guide.skip(this); return;
      case 'mode':
        if (id !== this.host || playing || this.day || this.lesson || this.phase === 'shop' || !Object.hasOwn(K.MODES, m.v) || m.v === this.mode) return;
        this.mode = m.v; this.from = 1; this.phase = 'lobby'; this.result = null; this.resetRun(); this.newLevel(); this.all(this.levelMsg()); return this.meta();
      case 'lobby': // il capo riporta tutti alla lobby senza sciogliere la squadra
        if (id !== this.host || !playing || this.day || this.lesson) return;
        this.phase = 'lobby'; this.result = null; this.resetRun(); this.newLevel(); this.all(this.levelMsg()); return this.meta();
      case 'team': if (playing || this.mode !== 'duello' || [...this.players.values()].filter(o => o.team !== p.team).length > 2) return; p.team = 1 - p.team; return this.meta();
      case 'vota': return playing && Modes.ballot(this, p, m.id ?? null);
      case 'sabota': return playing && Modes.sabotage(this, p);
      case 'from': // notte di partenza, la sceglie il capo
        if (id !== this.host || playing || this.day || this.lesson || this.mode !== 'notte' || this.phase === 'shop' || !K.STARTS.includes(m.n)) return;
        this.from = m.n; if (this.phase === 'lobby') { this.resetRun(); this.newLevel(); this.all(this.levelMsg()); } return this.meta();
      case 'ready': if (playing) return; p.ready = !p.ready; return this.meta();
      case 'look': if (playing) return; p.look = cleanLook(m.look, 99, p.color); return this.meta();
      case 'emote':
        if (!EMOTES.some(e => e.id === m.id) || this.now < (p.emT || 0) || (playing && !act)) return;
        p.emT = this.now + 1.5; this.ev('emote', { x: p.x, z: p.z, id: p.id, n: m.id }); p.dance = m.id === 'balla' ? this.now + 4.4 : 0; if (playing) this.noise(p.x, p.z, 0.4); return;
      case 'ping': {
        const x = num(m.x, -15, W + 15), z = num(m.z, -5, D + 20); if (!playing || x === null || z === null || this.now < (p.piT || 0)) return;
        p.piT = this.now + 0.6; this.ev('ping', { x: r2(x), z: r2(z), id: p.id, k: Object.hasOwn(ITEMS, m.k) ? m.k : undefined }); return;
      }
      case 'buy': {
        if (this.phase !== 'shop' || !Object.hasOwn(this.up, m.id) || this.up[m.id] >= K.UP_MAX) return;
        const c = K.upgradeCost(m.id, this.up[m.id]); if (c > this.coins) return;
        this.coins -= c; this.up[m.id]++; this.meta(); return;
      }
      case 'grab': return act && this.grab(p);
      case 'throw': if (playing && p.grip && !this.vote) return Grip.struggle(this, p); return act && (p.held ? this.throwItem(p) : this.bump(p));
      case 'use': return act && Chaos.use(this, p);
      case 'drink': return act && this.drink(p);
      case 'spell': return act && this.spell(p, m.id);
      case 'boo': return playing && !p.alive && this.boo(p);
      case 'horn': return act && this.horn(p);
    }
  }
  input(p, m) {
    const x = num(m.x, -20, W + 20), z = num(m.z, -5, D + 20), yaw = num(m.yaw, -1e6, 1e6), pitch = num(m.pitch, -1.6, 1.6);
    if (x === null || z === null || yaw === null || pitch === null) return;
    p.yaw = yaw; p.pitch = pitch; p.sneak = !!m.sneak; p.vol = num(m.vol, 0, 1) ?? 0;
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < 1e-4 || p.ride || this.vote || Grip.stuck(p)) return;
    const k = Math.min(1, p.budget / d), q = { x: p.x, z: p.z };
    if (p.alive) moveCircle(q, dx * k, dz * k, K.BEAR_R, this.cols); else { q.x += dx * k; q.z += dz * k; }
    const went = Math.hypot(q.x - p.x, q.z - p.z);
    p.budget = Math.max(0, p.budget - went); p.moved += went; p.x = q.x; p.z = q.z;
    if (Math.hypot(x - q.x, z - q.z) > 0.9) this.send(p.id, { t: 'tp', x: q.x, z: q.z });
  }

  // ---------------------------------------------------------------- azioni
  reach(p, filter) { return reach(p, this.items.values(), this.cols, filter, this.mode === 'duello' ? p.team : -1); }
  grab(p) {
    if (p.held) { if (Guests.serve(this, p) || Chaos.stow(this, p)) return; const o = this.drop(p); if (o) { o.soft = true; o.vx *= .3; o.vz *= .3; } return; } // posato con cura
    const it = this.reach(p, i => i.by.length < (ITEMS[i.kind].mass === 3 ? 2 : 1));
    const fake = facing(p, this.monsters.filter(m => m.type === 'mimo' && m.mode === 'finto' && m.stun <= 0), 2.4, this.cols); if (fake && (!it || dist(fake, p) < dist(it, p))) return Chaos.bite(this, fake, p);
    if (!it) return; if (it.loaded) Modes.steal(this, it, p);
    for (const m of this.monsters) if (m.carry === it.id) { m.carry = 0; m.mode = 'flee'; m.path = null; }
    it.soft = false; it.last = p.id; it.by.push(p.id); p.held = it.id; it.dirty = true; this.ev('grab', { x: it.x, z: it.z, k: it.kind });
  }
  drop(p) {
    const it = this.items.get(p.held); p.held = 0; if (!it) return null;
    it.by = it.by.filter(i => i !== p.id); it.dirty = true; return it;
  }
  throwItem(p) {
    const it = this.drop(p); if (!it || it.by.length) return;
    const v = [0, 9, 6.5, Brews.is(p, 'gigante') ? 7 : 2.5][ITEMS[it.kind].mass], [fx, fz] = fwd(p.yaw);
    if (it.kind === 'carrello') { it.vx = fx * 9; it.vz = fz * 9; this.ev('throw', { x: p.x, z: p.z, id: p.id }); return; }
    it.vx = fx * v; it.vz = fz * v; it.vy = ITEMS[it.kind].mass === 3 ? 0 : 1.5 + Math.max(-1, p.pitch) * 4;
    this.ev('throw', { x: p.x, z: p.z, id: p.id });
  }
  bump(p) {
    if (p.cds.bump > 0) return; p.cds.bump = 0.9; p.st.panciate++;
    this.ev('bump', { x: p.x, z: p.z, id: p.id }); const big = Brews.is(p, 'gigante'); this.noise(p.x, p.z, big ? 0.6 : 0.3);
    this.push(p, big ? 3.3 : 2.1, (big ? 11 : 6) + p.drunk * 0.04, big ? 0 : 0.35, big ? 3 : 1.2, 'panciata'); if (this.evt?.k === 'karaoke' && dist(this.evt, p) < 2.6) Chaos.stop(this);
  }
  /** Spinge tutto attorno a p (cone = coseno minimo rispetto allo sguardo). */
  /** Dietro la bottigliera finta: il bottino compare solo adesso, così nessun mostro o raggio lo tradisce prima. */
  reveal(p) {
    const s = this.level.secret; Secret.unlock(this.level); this.cols = this.level.colliders; this.nav = new Nav(this.cols, { x: this.level.doorX, z: D - 1 });
    Secret.LOOT.forEach((k, i) => { const a = i * 1.2566 + .4; this.addItem(k, r2(s.cx + (i ? Math.sin(a) * 1.5 : 0)), r2(s.cz + (i ? Math.cos(a) * 1.5 : 0))); });
    this.ev('segreta', { x: r2(s.x), z: r2(s.z), id: p.id }); this.noise(p.x, p.z, .9);
  }
  push(p, range, power, cone, stun, how = '') {
    if (how && this.level.secret && !this.level.secret.open && Secret.hits(p, this.level.secret, range, cone)) this.reveal(p);
    const [fx, fz] = fwd(p.yaw);
    const hit = (o) => {
      const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
      if (d > range || d < 1e-3 || (dx * fx + dz * fz) / d < cone || segBlocked(p.x, p.z, o.x, o.z, this.cols)) return null;
      const f = power * (1 - d / range * 0.5); return [dx / d * f, dz / d * f];
    };
    for (const o of this.players.values()) { if (o === p || !o.alive || o.ride || Grip.stuck(o)) continue; const v = hit(o); if (!v) continue; this.shove(o, v[0], v[1]); if (how && this.mode !== 'notte') Modes.hit(this, p, o, how); }
    for (const it of this.items.values()) {
      if (it.loaded || it.cart || it.by.length) continue; const v = hit(it); if (!v) continue;
      const m = ITEMS[it.kind].mass; it.vx += v[0] / m; it.vz += v[1] / m; it.vy = 1.5 / m;
    }
    for (const g of this.guests) if (stun && g.s === 2 && hit(g)) Guests.shove(this, g, stun);
    for (const m of [...this.monsters]) {
      const v = hit(m); if (!v) continue;
      if (m.boss) { if (stun) Boss.hit(this, m, (range > 5 ? 14 : m.daze > 0 ? 9 : 4) * (how && Brews.is(p, 'gigante') ? 2 : 1), p); continue; }
      m.stun = Math.max(m.stun, stun); moveCircle(m, v[0] * .25, v[1] * .25, .45, this.cols); m.path = null;
      if (m.carry) { this.releaseCarry(m); m.mode = 'flee'; } if (m.type === 'mimo') Chaos.cough(this, m); if (m.type === 'buttafuori') m.wind = 0;
      this.ev('mhit', { x: m.x, z: m.z, k: m.type });
    }
  }
  shove(o, vx, vz) { o.budget += 4; this.send(o.id, { t: 'imp', vx, vz }); }
  spell(p, id) {
    if (!Object.hasOwn(K.SPELLS, id) || p.cds[id] > 0) return;
    p.cds[id] = K.SPELLS[id].cd; this.ev('spell', { x: p.x, z: p.z, s: id, id: p.id }); this.noise(p.x, p.z, 0.7);
    if (id === 'spingi') return this.push(p, 6, 13, -1, 2.2, 'spingi');
    p.glow = 9; Guests.light(this, p);
    for (const m of this.monsters) if (m.type !== 'mastro' && !m.boss && dist(m, p) < 9 && !segBlocked(p.x, p.z, m.x, m.z, this.cols)) { m.stun = Math.max(m.stun, 4); this.releaseCarry(m); }
  }
  drink(p) {
    if (p.cds.drink > 0) return;
    const ok = (i) => K.drinkable(i.kind) && i.hp > 0 && i.by.every(b => b === p.id);
    const held = this.items.get(p.held), it = held ? (ok(held) ? held : null) : this.reach(p, ok);
    if (!it) return;
    p.cds.drink = 1.1; p.st.sorsi++;
    const strong = ITEMS[it.kind].strong;
    p.drunk = Math.min(100, p.drunk + (strong ? 40 : 17) * (1 - this.up.fegato * 0.13));
    p.hp = Math.min(this.maxHp(), p.hp + (strong ? 40 : 15));
    this.ev('drink', { x: p.x, z: p.z, id: p.id, n: Math.round(p.drunk) });
    if (ITEMS[it.kind].brew) { this.remove(it); return Brews.apply(this, p, it.kind); }
    if (strong) { this.remove(it); return; }
    const old = it.litres; it.litres = Math.max(0, it.litres - 1); it.value *= it.litres / old; it.hp = Math.min(it.hp, it.litres / ITEMS[it.kind].litres + .01); it.dirty = true;
    if (it.litres < 0.05) this.remove(it);
  }
  boo(p) { if (p.cds.boo > 0) return; p.cds.boo = 5; this.ev('boo', { x: p.x, z: p.z }); this.noise(p.x, p.z, 0.95); this.push(p, 3, 3, -1, 0); }
  horn(p) {
    const t = this.level.trucks[this.mode === 'duello' ? p.team : 0]; if (Math.hypot(p.x - t.x, p.z - t.z) > 7) return;
    this.ev('horn', { x: t.x, z: t.z, id: p.id, tk: this.mode === 'duello' ? p.team : 0 }); if (this.quotaMet()) this.finish(true);
  }
  quotaMet() { return this.mode !== 'duello' && this.mode !== 'rissa' && !Boss.alive(this) && this.money >= this.level.quota.money && this.litres >= this.level.quota.litres; }

  remove(it) {
    if (it.cart) Chaos.unload(this, it); for (const p of this.players.values()) if (p.ride === it.id) p.ride = 0;
    for (const id of it.by) { const p = this.players.get(id); if (p) p.held = 0; }
    for (const m of this.monsters) if (m.carry === it.id) m.carry = 0;
    this.items.delete(it.id); (this.gone ||= []).push(it.id);
  }
  damage(it, speed) {
    const d = ITEMS[it.kind]; if (!d.frag || speed < 2.6 || it.hitCd > 0) return;
    it.hitCd = 0.5;
    const loss = Math.min(1, (speed - 2.2) * d.frag * (1 - this.up.imbottitura * 0.15));
    it.hp -= loss; it.dirty = true; this.noise(it.x, it.z, Math.min(1, 0.3 + speed / 12));
    const broke = it.hp <= 0.08; if (broke) { const w = this.players.get(it.last); if (w) w.st.rotti++; }
    this.ev(broke ? 'break' : 'crash', { x: r2(it.x), z: r2(it.z), k: it.kind, v: Math.round(d.value * loss) });
    if (d.litres) {
      this.puddles.push({ x: r2(it.x), z: r2(it.z), r: r2(0.5 + Math.min(1, d.litres / 30)), t: 25 });
      if (this.puddles.length > 40) this.puddles.shift(); this.pd = true;
    }
    if (broke) { if (d.brew) Brews.burst(this, it); return this.remove(it); }
    it.value = Math.min(it.value, d.value * it.hp); it.litres = Math.min(it.litres, d.litres * it.hp);
  }
  noise(x, z, loud) {
    if (!inHouse({ x, z })) return;
    for (const m of this.monsters) {
      if (m.type !== 'mastro' || m.stun > 0) continue;
      const d = Math.hypot(m.x - x, m.z - z), s = loud * 20 - d;
      if (s <= 0 || (m.mode === 'hunt' && s < m.heard - 3)) continue;
      if (m.mode !== 'hunt') this.ev('growl', { x: m.x, z: m.z });
      m.mode = 'hunt'; m.heard = s; m.goal = { x, z }; m.repath = 0; m.wait = 0;
    }
  }
  fall(p, secs) {
    p.st.cadute++; p.down = secs; p.ride = 0; p.dance = 0; this.ev('fall', { x: p.x, z: p.z, id: p.id, s: secs }); this.noise(p.x, p.z, 0.6);
    const it = this.drop(p); if (!it) return;
    const [fx, fz] = fwd(p.yaw), m = ITEMS[it.kind].mass;
    it.vx = fx * 5 / m; it.vz = fz * 5 / m; it.vy = 2 / m;
    this.damage(it, m === 3 ? 3.5 : 4.5);
  }
  hurt(p, dmg, by) {
    if (p.hurtCd > 0 || !p.alive) return false;
    p.hurtCd = 1.2; if (Brews.is(p, 'gigante')) dmg /= 2; p.hp = this.lesson ? Math.max(Guide.HP_MIN, p.hp - dmg) : p.hp - dmg; p.ride = 0; p.st.botte++; this.ev('hurt', { x: p.x, z: p.z, id: p.id, k: by }); this.drop(p);
    if (p.hp <= 0) this.kill(p); return true;
  }
  kill(p) {
    this.drop(p); p.ride = 0; this.ev('death', { x: p.x, z: p.z, id: p.id }); p.hp = 0; p.down = 0; p.drunk = 0; p.brew = ''; p.brewT = 0;
    if (this.spare > 0 && this.players.size === 1) { this.spare--; this.spawn(p, 1); this.ev('spare', { id: p.id }); return; }
    if (this.mode === 'duello' || this.mode === 'rissa') return Modes.kill(this, p);
    p.alive = false; this.addItem('peluche', p.x, p.z, { owner: p.id });
  }

  // ---------------------------------------------------------------- simulazione
  tick(dt = K.TICK) {
    this.now += dt;
    if (this.phase === 'playing') this.step(dt);
    else for (const p of this.players.values()) { p.budget = Math.min(3, p.budget + 8 * dt); p.moved = 0; }
    this.all(this.snapshot()); this.events = []; this.gone = null; this.pd = false;
    for (const it of this.items.values()) it.dirty = false;
  }
  step(dt) {
    if (this.vote && Modes.frozen(this, dt)) return;
    this.t += dt; if (!this.lesson) this.time = Math.max(0, this.time - dt);
    for (const p of this.players.values()) this.stepPlayer(p, dt);
    for (const it of [...this.items.values()]) if (!it.loaded && this.items.has(it.id)) this.stepItem(it, dt);
    for (const m of [...this.monsters]) this.stepMonster(m, dt);
    Grip.step(this, dt);
    Brews.step(this, dt); Guests.step(this, dt); Chaos.stepEvents(this, dt); Boss.stepShots(this, dt);
    const n = this.puddles.length; for (const q of this.puddles) q.t -= dt;
    this.puddles = this.puddles.filter(q => q.t > 0); if (n !== this.puddles.length) this.pd = true;
    if (this.lesson) return Guide.step(this, dt);
    if (this.mode !== 'notte') return Modes.step(this, dt);
    if (this.players.size && [...this.players.values()].every(p => !p.alive)) return this.finish(false, 'morti');
    if (this.time <= 0) this.finish(this.quotaMet(), 'tempo');
  }
  finish(win, why = '') {
    if (this.mode !== 'notte') return Modes.finish(this, [...this.players.values()].filter(p => win === (p.id !== this.traitor)), why || 'quota');
    const q = this.level.quota;
    const gain = win ? 40 + Math.round((this.money - q.money) * 0.25 + (this.litres - q.litres) * 1.5 + q.money * 0.15) + (this.bossDown ? 120 : 0) : 0;
    this.result = { win, why, night: this.night, prova: this.from > 1 && !this.day, boss: this.level.boss, bossDown: this.bossDown, money: Math.round(this.money), litres: Math.round(this.litres), quota: q, gain, venue: this.level.name, awards: this.awards(), stats: this.tally() };
    if (this.day) { this.result.day = this.day.day; this.result.secs = Math.floor(this.time); this.result.score = score(this.result); this.phase = 'over'; return this.meta(); }
    if (this.lesson) { this.result.guide = true; this.phase = 'over'; return this.meta(); }
    this.coins += gain; this.phase = win ? 'shop' : 'over'; if (win) this.night++;
    this.meta();
  }
  tally() { return Object.fromEntries([...this.players.values()].map(p => [p.id, p.st])); }
  awards() {
    const l = [...this.players.values()], out = [];
    for (const [k, t, u, one] of [['ko', 'Terrore del bancone', 'orsi stesi', 'orso steso'], ['furti', 'Zampa lesta', 'furti', 'furto'], ['carichi', 'Facchino della notte', 'carichi', 'carico'], ['sorsi', 'Spugna ufficiale', 'sorsi', 'sorso'], ['serviti', 'Oste dell\'aldilà', 'clienti serviti', 'cliente servito'], ['rotti', 'Mani di burro', 'pezzi distrutti', 'pezzo distrutto'], ['cadute', 'Re del ribaltone', 'cadute', 'caduta'], ['botte', this.mode === 'rissa' ? 'Sacco da boxe' : 'Preferito dai mostri', 'botte prese', 'botta presa'], ['fuori', 'Cliente indesiderato', 'volte cacciato', 'volta cacciato'], ['panciate', 'Panza d\'acciaio', 'panciate', 'panciata']]) {
      const b = l.reduce((a, p) => p.st[k] > a.st[k] ? p : a, l[0]); if (b?.st[k] > 0) out.push({ k, id: b.id, name: b.name, title: t, n: b.st[k], unit: b.st[k] === 1 ? one : u });
    }
    return out.slice(0, 4);
  }
  stepPlayer(p, dt) {
    for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
    p.glow = Math.max(0, p.glow - dt); p.hurtCd = Math.max(0, p.hurtCd - dt);
    const speed = p.moved / dt; p.moved = 0;
    p.speed = (p.speed || 0) * 0.6 + speed * 0.4;
    p.budget = Math.min(2.5, p.budget + (p.alive ? 9 : 11) * dt);
    if (!p.alive) return;
    if (p.vol > 0.12) this.noise(p.x, p.z, Math.min(0.95, 0.15 + p.vol * 0.9));
    p.stepN += p.speed * dt;
    if (p.stepN > 1.9) { p.stepN = 0; const big = Brews.is(p, 'gigante'); if (big || !p.sneak && !Brews.is(p, 'storta')) this.noise(p.x, p.z, (p.speed > 4.6 ? 0.42 : 0.16) * (big ? 1.8 : 1)); }
    if (p.speed > 1.5 || p.down > 0) p.dance = 0; const cart = p.ride && this.items.get(p.ride); if (cart) { p.x = cart.x; p.z = cart.z; } else p.ride = 0;
    // sbornia
    p.drunk = Math.max(0, p.drunk - dt * 0.9);
    if (p.down > 0) { p.down -= dt; return; }
    if (p.grip) return;
    if (p.drunk >= 99) { p.drunk = 70; return this.fall(p, 4.5); }
    if (p.drunk > 55 && (p.hic -= dt) <= 0) { p.hic = 4 + this.rnd() * 5; this.ev('hic', { x: p.x, z: p.z, id: p.id }); this.noise(p.x, p.z, 0.5); }
    if (p.drunk > 75 && (p.fall -= dt * (p.speed > 4.6 ? 2 : p.speed > 1 ? 1 : 0.2)) <= 0) { p.fall = 6 + this.rnd() * 8; return this.fall(p, 1.8); }
    if (p.speed > 4.6 && this.puddles.some(q => (q.t < 24 || q.t > 100) && Math.hypot(q.x - p.x, q.z - p.z) < q.r)) this.fall(p, 1.3);
  }
  stepItem(it, dt) {
    const d = ITEMS[it.kind]; it.hitCd = Math.max(0, it.hitCd - dt); let bang = 0;
    if (it.fuse > 0 && (it.fuse -= dt) <= 0) return Chaos.boom(this, it);
    if (it.cart && Chaos.aboard(this, it)) return;
    const holders = it.by.map(i => this.players.get(i)).filter(Boolean);
    const carrier = holders.length ? null : this.monsters.find(m => m.carry === it.id);
    const ox = it.x, oz = it.z, oy = it.y;
    if (holders.length) {
      let tx = 0, tz = 0, ty = 0;
      for (const p of holders) {
        const [fx, fz] = fwd(p.yaw), h = 0.7 + d.r;
        tx += p.x + fx * h; tz += p.z + fz * h; ty += Math.max(0.35, 0.8 + p.pitch * 0.9);
      }
      const n = holders.length, lift = n > 1 || Brews.is(holders[0], 'gigante'); tx /= n; tz /= n; ty = it.cargo ? 0 : d.mass === 3 ? (lift ? 0.55 : 0.05) : ty / n;
      let vx = (tx - it.x) * 9, vz = (tz - it.z) * 9; const v = Math.hypot(vx, vz), mx = 8.5;
      if (v > mx) { vx *= mx / v; vz *= mx / v; }
      it.vx += (vx - it.vx) * 0.55; it.vz += (vz - it.vz) * 0.55; it.vy = 0; it.y += (ty - it.y) * 0.3;
      let da = holders[0].yaw - it.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); it.yaw += da * 0.3;
      for (const p of holders) if (dist(p, it) > 2.7 + d.r) this.drop(p);
    } else if (carrier) { it.x = carrier.x; it.z = carrier.z; it.y = 1.15; it.vx = it.vz = it.vy = 0; it.dirty = true; return; }
    else {
      if (it.y > 0 || it.vy > 0) { it.vy -= 14 * dt; it.y += it.vy * dt; }
      if (it.y <= 0) {
        if (it.vy < -2.4 && !it.soft) { this.damage(it, -it.vy * 0.8); if (!this.items.has(it.id)) return; it.vy *= -0.25; if (it.vy < 0.8) it.vy = 0; } else it.vy = 0;
        it.soft = false; it.y = Math.max(0, it.vy > 0 ? 0.001 : 0);
        const f = Math.pow(it.kind === 'fusto' ? 0.3 : it.cargo ? 0.4 : 0.02, dt); it.vx *= f; it.vz *= f;
        if (Math.hypot(it.vx, it.vz) < 0.15) it.vx = it.vz = 0;
      }
    }
    if (it.vx || it.vz) {
      const real = it.real ?? 0, hit = moveCircle(it, it.vx * dt, it.vz * dt, d.r, this.cols);
      if (hit) {
        const vn = -(it.vx * hit.nx + it.vz * hit.nz);
        if (vn > 0) {
          // In mano conta solo il movimento reale: premere contro un muro non rompe niente.
          const impact = holders.length ? Math.min(vn, real) : vn, b = holders.length ? 1 : 1.35;
          it.vx += hit.nx * vn * b; it.vz += hit.nz * vn * b;
          bang = impact; this.damage(it, impact); if (!this.items.has(it.id)) return;
        }
      }
    }
    it.real = Math.hypot(it.x - ox, it.z - oz) / dt;
    if (Math.abs(it.x - ox) + Math.abs(it.z - oz) + Math.abs(it.y - oy) > 0.002) it.dirty = true;
    if (it.cargo) return Chaos.stepCart(this, it, dt, bang);
    if (!d.tool && !(it.fuse > 0) && !it.by.length && it.y <= 0.01 && it.real < 1 && this.mode !== 'rissa' && this.inTruck(it) >= 0) this.load(it);
  }
  inTruck(it) { return this.level.trucks.findIndex(({ zone: z }) => it.x > z.x0 && it.x < z.x1 && it.z > z.z0 && it.z < z.z1); }
  load(it) {
    if (it.owner) {
      const p = this.players.get(it.owner); this.remove(it);
      if (p) { this.spawn(p, p.color); p.hp = 60; this.ev('revive', { x: p.x, z: p.z, id: p.id }); } return;
    }
    const tk = Math.max(0, this.inTruck(it)), z = this.level.trucks[tk].zone, used = new Set([...this.items.values()].filter(o => o.loaded && o.tk === tk).map(o => o.slot)); let i = 0; while (used.has(i)) i++;
    it.tk = tk; it.slot = i; this.loaded++;
    it.loaded = true; it.dirty = true; it.yaw = 0; it.vx = it.vz = 0;
    it.x = z.x0 + 0.5 + (i % 4) * 0.72; it.z = z.z1 - 0.4 - (Math.floor(i / 4) % 4) * 0.85; it.y = Math.floor(i / 16) * 0.75;
    const lt = it.litres * (this.mod === 'felice' ? 1.5 : 1); this.money += it.value; this.litres += lt; it.lt = lt; if (this.mode === 'duello') Modes.load(this, it, lt); const w = this.players.get(it.last); if (w) w.st.carichi++;
    this.ev('load', { x: it.x, z: it.z, k: it.kind, v: Math.round(it.value), l: Math.round(lt), tk: this.mode === 'duello' ? tk : undefined });
  }

  // ---------------------------------------------------------------- mostri
  releaseCarry(m) { const it = this.items.get(m.carry); m.carry = 0; if (it) { it.dirty = true; it.y = 1; } }
  go(m, goal, speed, dt) {
    if ((m.repath -= dt) <= 0 || !m.path) { m.repath = 0.5; m.path = this.nav.path(m, goal); }
    if (!m.path?.length) return true;
    let q = m.path[0];
    while (m.path.length > 1 && dist(m, q) < 0.35) { m.path.shift(); q = m.path[0]; }
    const dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz);
    if (d < 0.2) { m.path.shift(); return !m.path.length; }
    const s = Math.min(d, speed * dt); moveCircle(m, dx / d * s, dz / d * s, 0.4, this.cols);
    let da = Math.atan2(-dx, -dz) - m.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); m.yaw += da * 0.35;
    m.mv = 1; return false;
  }
  wander(m, speed, dt) {
    if (!m.goal || m.mode !== 'wander') { m.mode = 'wander'; const r = this.level.rooms[this.rnd() * this.level.rooms.length | 0]; m.goal = { x: r.cx + (this.rnd() - .5) * 6, z: r.cz + (this.rnd() - .5) * 6 }; m.path = null; m.repath = 0; }
    if (this.go(m, m.goal, speed, dt)) m.goal = null;
  }
  prey(m, range) {
    let best = null, bd = range;
    for (const p of this.players.values()) { if (!p.alive || p.grip || !inHouse(p) || Brews.is(p, 'storta') || (this.level.boss && !this.bossDown && Boss.inArena(this, p))) continue; const d = dist(p, m); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  stepMonster(m, dt) {
    if (m.boss) return Boss.step(this, m, dt);
    m.mv = 0; m.cd = Math.max(0, m.cd - dt);
    if (m.stun > 0) { if (!m.grab) m.stun -= dt; return; }
    if (m.grab) return;
    if (this.t < 15 && m.mode !== 'finto') return;
    const hard = Math.min(1.25, 0.86 + this.night * 0.04 + (this.crew - 1) * 0.04);
    if (m.type === 'mastro') {
      const p = this.prey(m, 1.7);
      if (m.wind > 0) { // martello alzato: c'è il tempo di scansarsi
        if ((m.wind -= dt) > 0) return;
        const [fx, fz] = fwd(m.yaw); m.cd = 1.6; m.stun = 0.8; this.ev('slam', { x: r2(m.x + fx), z: r2(m.z + fz) });
        m.hits = (m.hits || 0); let held = false;
        for (const o of [...this.players.values()].sort((a, b) => dist(a, m) - dist(b, m))) {
          const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz) || 1; if (!o.alive || o.grip || d > 2.3 || (d > 0.8 && (dx * fx + dz * fz) / d < 0.2) || !this.hurt(o, Math.min(45, 27 + this.night * 3), 'mastro') || !o.alive || dist(o, m) > 4) continue;
          if (!held && m.hits++ % 2 && (m.stun = 0, Grip.grab(this, o, 'gola', m))) held = true; else Grip.fly(this, o, dx, dz, 4.6, { h: 1.2 }); // una martellata ti fa volare, quella dopo ti prende per il collo
        }
        return;
      }
      if (p && m.cd <= 0 && (!p.sneak || dist(p, m) < 1) && !segBlocked(m.x, m.z, p.x, p.z, this.cols)) {
        m.wind = 0.65; m.yaw = Math.atan2(-(p.x - m.x), -(p.z - m.z)); this.ev('wind', { x: m.x, z: m.z }); return;
      }
      if (m.mode === 'hunt') {
        m.heard -= dt * 2;
        if (m.wait > 0) { if ((m.wait -= dt) <= 0) { m.mode = 'done'; m.goal = null; } return; }
        if (this.go(m, m.goal, 4.9 * hard, dt)) m.wait = 2.5;
      } else if (!m.still) this.wander(m, 1.5 * hard, dt);
    } else if (m.type === 'mimo') Chaos.stepMimo(this, m, dt, hard);
    else if (m.type === 'buttafuori') Chaos.stepButtafuori(this, m, dt, hard);
    else if (m.type === 'gnomo') {
      m.seen = [...this.players.values()].some(p => {
        if (!p.alive || p.down > 0) return false;
        const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz), [fx, fz] = fwd(p.yaw);
        return d < 22 && (d < 0.6 || (dx * fx + dz * fz) / d > 0.58) && !segBlocked(p.x, p.z, m.x, m.z, this.cols);
      });
      if (m.seen) return;
      const p = this.prey(m, 17);
      if (!p) return this.wander(m, 2 * hard, dt);
      m.mode = 'hunt'; m.goal = { x: p.x, z: p.z };
      if (dist(p, m) < 1.15 && m.cd <= 0) {
        if (this.hurt(p, Math.min(50, 29 + this.night * 3), 'gnomo')) { if (!Grip.grab(this, p, 'faccia', m)) Grip.vanish(this, m, p); } // ti salta in faccia, poi sparisce lontano
        return;
      }
      this.go(m, m.goal, 4.6 * hard, dt);
    } else {
      if (m.mode === 'flee') { if (!m.path) m.fl = 5; if ((m.fl -= dt) <= 0 || this.go(m, this.den, 5, dt)) { m.mode = 'wander'; m.goal = null; m.cd = 8; } return; }
      if (m.still) return;
      if (m.carry) {
        const it = this.items.get(m.carry); if (!it) { m.carry = 0; return; }
        if (this.go(m, this.den, 3.6 * hard, dt)) { this.releaseCarry(m); m.cd = 12; m.mode = 'wander'; m.goal = null; } return;
      }
      if (m.cd > 0) return this.wander(m, 2.2, dt);
      if (!m.want || !this.stealable(this.items.get(m.want))) {
        let b = null, bs = 1e9; // preferisce ciò che è vicino ai giocatori: è lì che dà fastidio
        const p = this.prey(m, 99) || m;
        for (const it of this.items.values()) if (this.stealable(it)) { const s = dist(it, p) + dist(it, m) * .3; if (s < bs) { bs = s; b = it; } }
        m.want = b?.id || 0; if (!b) return this.wander(m, 2.2, dt);
      }
      const it = this.items.get(m.want); m.mode = 'steal';
      if (dist(it, m) < 1.1) { m.carry = it.id; m.want = 0; m.path = null; this.ev('steal', { x: m.x, z: m.z, k: it.kind }); return; }
      if (this.go(m, { x: it.x, z: it.z }, 3.4 * hard, dt)) { m.want = 0; m.cd = 4; }
    }
  }
  stealable(it) { return !!it && !it.loaded && !it.cart && !ITEMS[it.kind].tool && !it.by.length && !it.owner && ITEMS[it.kind].mass < 3 && inHouse(it) && !(this.level.boss && Boss.inArena(this, it)) && dist(it, this.den) > 4; }

  // ---------------------------------------------------------------- stato per i client
  packItem(i) { return [i.id, i.kind, r2(i.x), r2(i.y), r2(i.z), r2(i.yaw), Math.round(i.value), r2(i.litres), i.loaded ? 1 + i.tk : 0, i.by, r2(i.hp), i.cart || 0, i.fuse > 0 ? 1 : 0, i.ch ?? 0]; }
  snapshot() {
    return { t: 's', so: this.level.secret?.open ? 1 : undefined, time: Math.ceil(this.time), money: Math.round(this.money), litres: Math.round(this.litres), ok: this.quotaMet(), spare: this.spare, ...(this.mode === 'notte' ? {} : Modes.pack(this)), gu: this.lesson ? Guide.pack(this.guide) : undefined, cl: this.guests.length ? Guests.pack(this) : undefined,
      p: [...this.players.values()].map(p => ({ id: p.id, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), pitch: r2(p.pitch), hp: Math.round(p.hp), a: p.alive, held: p.held, dr: Math.round(p.drunk), down: p.down > 0, sn: p.sneak, v: r2(p.vol), g: p.glow > 0, br: p.brew || undefined, bt: p.brew ? Math.ceil(p.brewT * 10) / 10 : undefined, ri: p.ride, gr: Grip.pack(this, p), cd: [r2(p.cds.luce), r2(p.cds.spingi)] })),
      m: this.monsters.map(m => ({ k: m.type, x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), mv: m.mv ? 1 : 0, h: m.mode === 'hunt' || m.mode === 'caccia' ? 1 : 0, f: m.mode === 'finto' ? 1 : 0, d: m.d ? 1 : 0, st: m.stun > 0 || m.daze > 0 ? 1 : 0, b: m.boss ? { h: Math.max(1, Math.ceil(m.hp / m.max * 100)), a: m.act, z: m.mode === 'dorme' ? 1 : 0 } : undefined, w: m.wind > 0 ? 1 : 0, c: m.carry ? 1 : 0, gb: m.grab || undefined, seen: m.seen ? 1 : 0 })),
      i: [...this.items.values()].filter(i => i.dirty).map(i => this.packItem(i)), gone: this.gone || undefined, fx: this.evt ? { k: this.evt.k, x: r2(this.evt.x), z: r2(this.evt.z), t: Math.ceil(this.evt.t) } : undefined, pd: this.pd ? this.puddles : undefined, ev: this.events };
  }
}
