/** Colonna sonora che segue la partita. Tutto generato: note scritte qui, nessun file audio. */
import { Kit, room } from './instruments.js';
const clamp = (v) => Math.max(0, Math.min(1, v));

/**
 * Che aria tira: numeri da 0 a 1 ricavati da ciò che il giocatore può già vedere o sentire.
 * Un Mimo travestito non si tradisce, un mostro che cerca un amico lontano conta poco.
 */
export function mood(snap, me, o = {}) {
  const p = snap.p.find(q => q.id === me.id), d = (m) => Math.hypot(m.x - me.x, m.z - me.z); let danger = 0, boss = 0, low = 0;
  for (const m of snap.m) {
    if (m.f) continue; const r = d(m);
    if (m.b) { if (!m.b.z && (r < 30 || o.arena)) { boss = 1; low = m.b.h < 35 ? 1 : 0; } continue; }
    if (m.st || m.d) continue;
    if (m.h || m.w) danger = Math.max(danger, r > 34 ? 0 : clamp(1.15 - r / 30)); else if (m.k !== 'procione') danger = Math.max(danger, clamp((14 - r) / 14) * .45);
  }
  for (const g of snap.cl || []) if (g.s === 2 && !g.st) danger = Math.max(danger, clamp(1 - d(g) / 24) * .85);
  const party = o.mode === 'rissa' ? 1 : 0, gone = !p || !p.a;
  return { danger: gone ? danger * .4 : danger, boss, low, party, vote: snap.vo ? 1 : 0, hurry: !o.guide && snap.time <= 60 ? 1 : 0, drunk: gone ? 0 : clamp((p.dr - 20) / 80), muffled: gone || p.down ? 1 : 0, hush: snap.fx?.k === 'blackout' ? 1 : 0, off: o.jukebox ? 1 : 0, talk: clamp(o.talk || 0) };
}
/** Sale in fretta, scende con calma: il pericolo appena passato si sente ancora un po'. */
export function follow(now, to, dt) { for (const k in to) { const v = now[k] ?? 0, s = to[k] > v ? 2.6 : k === 'danger' ? .22 : k === 'boss' ? .5 : 1.6; now[k] = v + (to[k] - v) * (1 - Math.exp(-dt * s)); if (Math.abs(now[k] - to[k]) < .002) now[k] = to[k]; } return now; }
/** Quanto suona ogni strato, dato l'umore. */
export function layers(m) {
  const q = 1 - m.boss, open = 1 - m.off, x = clamp((m.danger - .45) / .3), t = clamp((m.danger - .08) / .3);
  return { calm: open * q * (1 - t * .85) * (1 - m.party) * (1 - m.vote) * (1 - m.hush * .7), tense: open * q * Math.max(t * (1 - x * .5), m.vote * .9, m.hurry * .55, m.hush * .5) * (1 - m.party * .8), chase: open * q * x * (1 - m.vote), boss: open * m.boss, polka: open * q * m.party };
}
export const tempo = (m) => Math.min(172, 84 + 44 * clamp((m.danger - .3) / .5) * (1 - m.boss) + 66 * m.boss + 14 * m.low + 58 * m.party * (1 - m.boss) + 14 * m.hurry);

// giro armonico di otto battute in minore: semitoni dalla tonica
// (alla sesta battuta un accordo mezzo tono sopra: è quello che fa sorridere e inquieta insieme)
const PROG = [[0, 3, 7], [0, 3, 7], [5, 8, 12], [0, 3, 7], [8, 12, 15], [1, 5, 8], [7, 11, 14], [0, 3, 7]];
// due melodie pigre, con pause in mezzo per non stancare
const TUNE = [12, 0, 0, 11, 12, 0, 15, 0, 7, 0, 0, 6, 7, 0, 0, 0, 17, 0, 0, 16, 17, 0, 20, 0, 15, 0, 14, 0, 12, 0, 0, 0, 20, 0, 0, 19, 20, 0, 15, 0, 17, 0, 0, 13, 17, 0, 20, 0, 19, 0, 0, 18, 19, 0, 14, 0, 12, 0, 0, 0, 0, 0, 0, 0];
const MOTIF = [0, 0, 24, 0, 23, 0, 24, 0, 19, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 0, 19, 0, 20, 0, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 0, 24, 0, 27, 0, 25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 23, 0, 26, 0, 23, 0, 24, 0, 0, 0, 0, 0, 0, 0];
const HERO = [12, 0, 12, 15, 19, 0, 15, 0, 14, 0, 12, 0, 7, 0, 0, 0, 17, 0, 17, 20, 24, 0, 20, 0, 19, 0, 15, 0, 12, 0, 0, 0, 20, 0, 20, 24, 27, 0, 24, 0, 20, 0, 17, 0, 12, 0, 0, 0, 19, 0, 23, 0, 26, 0, 23, 19, 24, 0, 0, 0, 12, 0, 0, 0];
// polca del menu, in maggiore
const MENU = [[0, 4, 7], [7, 11, 14], [7, 11, 17], [0, 4, 7]], MTUNE = [16, 0, 19, 16, 14, 0, 11, 0, 14, 0, 17, 14, 11, 9, 12, 0, 16, 0, 19, 24, 23, 0, 19, 0, 17, 0, 14, 11, 12, 0, 0, 0];
/** Ogni locale ha la sua tonalità, il suo solista e la sua eco (secondi e quantità). */
export const VOICE = { bar: [50, 'clarino', .9, .22], birreria: [48, 'fisa', 1.1, .24], magazzino: [45, 'carillon', 2.6, .4], discoteca: [52, 'fisa', 1.4, .28], castello: [50, 'clarino', 2.9, .42], nave: [47, 'carillon', 1.9, .34], menu: [48, 'fisa', .8, .18] };

export class Score {
  constructor(snd, vol = .6) { this.snd = snd; this.vol = vol; this.now = {}; this.i = 0; this.next = 0; this.on = false; this.venue = 'menu'; this.kit = new Kit(); this.rooms = {}; }
  open() { // un canale solo per la musica: volume, filtro ed eco stanno qui
    const c = this.snd.ctx; if (!c || this.bus) return !!this.bus; this.bus = c.createGain(); this.bus.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.bus.connect(this.lp).connect(this.snd.out);
    this.echo = c.createConvolver(); this.echo.normalize = false; this.wet = c.createGain(); this.bus.connect(this.echo).connect(this.wet).connect(this.lp); this.place(); this.kit.build(c); return true;
  }
  place() { if (!this.echo) return; const v = VOICE[this.venue]; this.echo.buffer = this.rooms[this.venue] ||= room(this.snd.ctx, v[2]); this.wet.gain.value = v[3]; }
  setVol(v) { this.vol = v; }
  start(venue) { this.venue = VOICE[venue] ? venue : 'bar'; this.now = {}; this.i = 0; this.next = 0; this.on = true; this.place(); }
  /** Fine partita: si torna alla polca del menu. */
  menu() { if (this.venue !== 'menu' || !this.on) this.start('menu'); }
  /** Da chiamare a ogni fotogramma. `m` è l'umore, null se la partita è ferma. */
  update(dt, m) {
    if (!this.open()) return; const c = this.snd.ctx, t = c.currentTime, home = this.venue === 'menu', live = this.on && (home || m) && !this.snd.muted && this.vol > 0;
    // sta sotto agli effetti: passi e ringhi devono restare in primo piano
    if (m && !home) follow(this.now, m, dt); const n = this.now; this.bus.gain.setTargetAtTime(live ? this.vol * LEVEL * (1 - (n.talk || 0) * .45) * (1 - (n.muffled || 0) * .35) : 0, t, .25); this.lp.frequency.setTargetAtTime(n.muffled > .5 ? 420 : 9000, t, .3);
    if (!live || c.state !== 'running') { this.next = 0; return; } if (!home && !('danger' in n)) return;
    if (this.next < t) this.next = t + .06; // dopo una pausa si riprende, senza recuperare le note perse
    while (this.next < t + .2) { const T = home ? .215 : 30 / tempo(n); if (home) this.polka(this.i++, this.next); else this.step(this.i++, this.next, n); this.next += T; }
  }
  /** Mani umane: nessuna nota è identica alla precedente, né cade sullo stesso istante. */
  hand(at, T, cents = 0) { const c = this.snd.ctx; return (k, n, len, v, d = 0) => { this.kit.hit(c, this.bus, k, n, len, v * (.86 + Math.random() * .22), Math.max(c.currentTime, at + d * T + Math.random() * .012), cents + (n ? (Math.random() - .5) * 9 : 0)); }; }
  polka(i, at) {
    const p = this.hand(at, .215), beat = i % 8, c = MENU[(i >> 3) % 4], r = VOICE.menu[0], k = MTUNE[i % 32], solo = i % 256 > 127 ? 'clarino' : 'fisa';
    if (beat % 4 === 0) p('tuba', r - 12 + c[0], .34, .5); else if (beat % 4 === 2) p('tuba', r - 12 + (c[2] > 12 ? 2 : c[2] - (c[2] > 7 ? 12 : 0)), .3, .42); else { for (const n of c) p('fisa', r + 12 + n % 12, .11, .1); p('spazzola', 0, .3, .1); }
    if (k) p(solo, r + 12 + k, i % 32 > 27 ? .7 : .24, .24);
  }
  /** Un ottavo di musica, all'istante `at`. */
  step(i, at, m) {
    const L = layers(m), beat = i % 8, bar = i >> 3, ch = PROG[bar % 8], [root, solo] = VOICE[this.venue], T = 30 / tempo(m), low = root - 12, on = (v) => v > .03, p = this.hand(at, T, Math.sin(i * .55) * 75 * (m.drunk || 0)); // da ubriachi si stona
    const lead = (n) => { while (n > 86) n -= 12; return n; };
    if (on(L.calm)) { // passo sbilenco: contrabbasso, tuba che sbuffa, fisarmonica in levare
      const v = L.calm, part = (bar >> 3) % 4, sw = beat % 2 ? .22 : 0; // 0 solo ritmo, 1 melodia, 2 carillon lontano, 3 melodia
      if (beat === 0 || beat === 4) p('basso', low + (beat ? ch[2] - 12 : ch[0]), T * 3.4, .62 * v); if (beat === 3 && bar % 2) p('basso', low + ch[1], T * 1.2, .34 * v, .2); if (beat === 7 && bar % 4 === 3) p('basso', low + PROG[(bar + 1) % 8][0] - 1, T * .9, .4 * v, .2);
      if (beat === 0 && bar % 2 === 0 && part !== 2) p('tuba', low + ch[0], T * 1.3, .26 * v); if ((beat === 2 || beat === 6) && part !== 2) { for (const n of ch) p('fisa', root + 12 + n % 12, .13, .07 * v); }
      if (beat % 4 === 2) p('spazzola', 0, .3, .13 * v); if (beat === 7) p('spazzola', 0, .2, .07 * v, .22); if (part === 2 && beat === 4 && bar % 4 === 2) p('cigolio', 0, 1.3, .1 * v);
      const k = part % 2 ? TUNE[i % 64] : 0, q = part === 2 ? MOTIF[i % 64] : 0; if (k) p(solo, lead(root + 12 + k), T * (TUNE[(i + 1) % 64] ? 1 : 2.4), (solo === 'carillon' ? .28 : .24) * v, sw); if (q) p('carillon', lead(root + 12 + q), 1.8, .2 * v);
    }
    if (on(L.tense)) { // archi che tremano, un cuore di grancassa, lancette di legno
      const v = L.tense; if (beat === 0 || beat === 1) p('grancassa', 0, .5, (beat ? .42 : .62) * v); if (beat % 4 === 0) for (const n of [0, 1, 7]) p('archi', root + n + (bar % 4 === 3 ? 1 : 0), T * 4.6, .16 * v);
      if (beat % 2 === 0) p('legnetto', 0, .1, (beat ? .07 : .11) * v); if (beat === 4 && bar % 2) p('tuba', low + 1, T * 2.6, .24 * v); if (beat === 6 && bar % 4 === 1) p('carillon', root + 25, 1.6, .16 * v);
    }
    if (on(L.chase)) { // fuga goffa: tuba e contrabbasso di corsa, rullante, squilli di fisarmonica
      const v = L.chase, n = low + ch[0] % 12 + [0, 0, 7, 0, 3, 0, 6, 7][beat]; p('basso', n, T * 1.1, .5 * v); if (beat % 2 === 0) p('tuba', n, T * 1.1, .4 * v); if (beat % 4 === 0) p('grancassa', 0, .4, .62 * v); if (beat % 4 === 2) p('rullante', 0, .3, .32 * v); p('piatto', 0, .1, .07 * v);
      if (beat === 3 || beat === 6) for (const q of ch) p('fisa', root + 12 + q % 12, .15, .13 * v); if (beat === 0) p('archi', root + 12 + ch[1], T * 7.6, .14 * v); if (bar % 2) p('clarino', lead(root + 24 + ch[beat % 3] - (beat > 4 ? 0 : 12)), T * .9, .17 * v);
    }
    const P = Math.max(L.boss, L.polka); if (on(P)) { // polca: cupa col boss, allegra nelle risse
      const up = L.polka > L.boss, major = up && bar % 8 !== 6 && bar % 8 !== 4 && bar % 8 !== 5, c = major ? [ch[0], ch[1] + 1, ch[2]] : ch, k = HERO[i % 64];
      if (beat % 2 === 0) { const n = low + (beat % 4 ? c[2] - 12 : c[0]); p('tuba', n < 31 ? n + 12 : n, T * 1.5, .52 * P); p('basso', n < 31 ? n + 12 : n, T * 1.4, .3 * P); p('grancassa', 0, .4, .55 * P); } else { for (const n of c) p('fisa', root + 12 + n % 12, .12, .14 * P); p('rullante', 0, .16, .2 * P); }
      if (k) { const n = lead(root + 12 + k + (up && (k % 12 === 3 || k % 12 === 8) ? 1 : 0)); p(up ? 'fisa' : 'clarino', n, T * 1.6, .3 * P); if (!up) p('fisa', n - 12, T * 1.5, .2 * P); } if (!up && beat === 0) p('archi', root + c[0] % 12, T * 7.6, .16 * P);
      if (m.low > .5) p('piatto', 0, .1, .16 * P);
    }
    if (m.hurry > .5 && beat % 4 === 0) p('legnetto', 0, .1, .3);
  }
}
const LEVEL = .38;
