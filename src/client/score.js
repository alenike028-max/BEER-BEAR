/** Colonna sonora che segue la partita. Tutto generato: note scritte qui, nessun file audio. */
const clamp = (v) => Math.max(0, Math.min(1, v)), hz = (n) => 440 * 2 ** ((n - 69) / 12);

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
const PROG = [[0, 3, 7], [0, 3, 7], [5, 8, 12], [0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 11, 14], [0, 3, 7]];
// melodia pigra: otto battute di canto e otto di silenzio, così non stanca
const TUNE = [12, 0, 0, 15, 0, 14, 12, 0, 7, 0, 0, 0, 0, 0, 0, 0, 17, 0, 0, 20, 0, 19, 17, 0, 15, 0, 0, 0, 14, 0, 12, 0, 20, 0, 0, 19, 0, 15, 12, 0, 17, 0, 0, 0, 15, 0, 14, 0, 11, 0, 0, 14, 0, 17, 14, 0, 12, 0, 0, 0, 0, 0, 0, 0];
const HERO = [12, 0, 12, 15, 19, 0, 15, 0, 14, 0, 12, 0, 7, 0, 0, 0, 17, 0, 17, 20, 24, 0, 20, 0, 19, 0, 15, 0, 12, 0, 0, 0, 20, 0, 20, 24, 27, 0, 24, 0, 20, 0, 17, 0, 12, 0, 0, 0, 19, 0, 23, 0, 26, 0, 23, 19, 24, 0, 0, 0, 12, 0, 0, 0];
/** Ogni locale ha la sua tonalità e il suo strumento. */
export const VOICE = { bar: [50, 'triangle', 0], birreria: [48, 'triangle', 1], magazzino: [45, 'sine', 0], discoteca: [52, 'square', 0], castello: [50, 'sawtooth', 1], nave: [47, 'sine', 1] };

export class Score {
  constructor(snd, vol = .6) { this.snd = snd; this.vol = vol; this.now = {}; this.i = 0; this.next = 0; this.on = false; this.venue = 'bar'; }
  open() { // un canale solo per la musica: volume e filtro stanno qui
    const c = this.snd.ctx; if (!c || this.bus) return !!this.bus; this.bus = c.createGain(); this.bus.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.bus.connect(this.lp).connect(this.snd.out); return true;
  }
  setVol(v) { this.vol = v; }
  start(venue) { this.venue = VOICE[venue] ? venue : 'bar'; this.now = {}; this.i = 0; this.next = 0; this.on = true; }
  stop() { this.on = false; }
  /** Da chiamare a ogni fotogramma. `m` è l'umore, null se la partita è ferma. */
  update(dt, m) {
    if (!this.open()) return; const c = this.snd.ctx, t = c.currentTime, live = this.on && m && !this.snd.muted && this.vol > 0;
    // sta sotto agli effetti: passi e ringhi devono restare in primo piano
    if (m) follow(this.now, m, dt); const n = this.now; this.bus.gain.setTargetAtTime(live ? this.vol * .55 * (1 - (n.talk || 0) * .45) * (1 - (n.muffled || 0) * .35) : 0, t, .25); this.lp.frequency.setTargetAtTime(n.muffled > .5 ? 420 : 9000, t, .3);
    if (!live || c.state !== 'running') { this.next = 0; return; }
    if (this.next < t) this.next = t + .06; // dopo una pausa si riprende, senza recuperare le note perse
    while (this.next < t + .2) { this.step(this.i++, this.next - t, n); this.next += 30 / tempo(n); }
  }
  /** Un ottavo di musica, fra `at` secondi. */
  step(i, at, m) {
    const s = this.snd, b = this.bus, L = layers(m), beat = i % 8, bar = i >> 3, ch = PROG[bar % 8], [root, wave, turn] = VOICE[this.venue], T = 30 / tempo(m), on = (v) => v > .03, low = root - 12;
    const play = (type, n, len, v, d = 0) => { if (v < .004) return; const o = s.tone(b, type, hz(n), hz(n), len, v, at + d); if (m.drunk > .02) o.detune.setValueAtTime(Math.sin(i * .55) * 75 * m.drunk, s.ctx.currentTime + at + d); }; // da ubriachi stona
    if (on(L.calm)) { // contrabbasso, spazzole e una melodia ogni tanto
      if (beat % 2 === 0) play('triangle', low + [ch[0], ch[1], ch[2], ch[1]][(beat / 2 + turn) % 4], T * 1.8, .34 * L.calm);
      if (beat % 4 === 2) s.hiss(b, 5200, .09, .07 * L.calm, at, .8); if (beat === 5) s.hiss(b, 4200, .05, .04 * L.calm, at, .8);
      if (beat === 0 && bar % 2 === 0) for (const n of ch) play('sine', root + 12 + n, T * 9, .055 * L.calm);
      const k = TUNE[i % 64]; if (k && bar % 16 > 7) { play(wave, root + 12 + k, T * 3, (wave === 'sine' ? .2 : wave === 'triangle' ? .16 : .05) * L.calm); play('sine', root + 24 + k, T * 2, .03 * L.calm); }
    }
    if (on(L.tense)) { // archi che tremano e un tamburo che sembra un cuore
      if (beat === 0 || beat === 1) play('sine', 31 + (beat ? 0 : 2), .24, .75 * L.tense);
      for (const n of [0, 1, 7]) for (const d of [0, .5]) play('sawtooth', root + n + (bar % 4 === 3 ? 1 : 0), T * .5, (n === 1 ? .026 : .034) * L.tense, d * T);
      if (beat % 2 === 0) s.tone(b, 'square', 1900, 1700, .025, .03 * L.tense, at); if (bar % 4 === 3 && beat === 4) play('sine', root + 25, T * 5, .07 * L.tense);
    }
    if (on(L.chase)) { // corsa: basso ostinato, rullante, squilli in levare
      play('sawtooth', low + ch[0] + [0, 0, 12, 0, 7, 0, 10, 7][beat], T * .85, .17 * L.chase); if (beat % 4 === 0) s.tone(b, 'sine', 130, 42, .16, .7 * L.chase, at); if (beat % 4 === 2) s.hiss(b, 1900, .13, .32 * L.chase, at, .6); s.hiss(b, 7000, .035, .08 * L.chase, at, 1);
      if (beat === 3 || beat === 6) for (const n of ch) play('square', root + 12 + n, .1, .045 * L.chase); if (bar % 2) play('triangle', root + 12 + ch[beat % 3] + (beat > 4 ? 12 : 0), T * .8, .11 * L.chase);
    }
    const P = Math.max(L.boss, L.polka); if (on(P)) { // polca: cupa col boss, allegra nelle risse
      const up = L.polka > L.boss, c = up ? ch.map((n, j) => j === 1 && bar % 8 !== 6 && bar % 8 !== 4 ? n + 1 : n) : ch, k = HERO[i % 64];
      if (beat % 2 === 0) { play('sawtooth', low + (beat % 4 ? c[2] - 12 : c[0]), T * 1.1, .2 * P); play('sine', low + (beat % 4 ? c[2] - 12 : c[0]), T * 1.2, .34 * P); s.tone(b, 'sine', 150, 44, .15, .62 * P, at); } else { for (const n of c) play('square', root + n, .08, .045 * P); s.hiss(b, 2300, .08, .2 * P, at, .7); }
      if (k) { const n = root + 12 + k + (up && (k % 12 === 3 || k % 12 === 8) ? 1 : 0); play(up ? 'triangle' : 'sawtooth', n, T * 1.5, (up ? .24 : .1) * P); if (!up) play('sawtooth', n - 12, T * 1.5, .07 * P); }
      if (m.low > .5) s.hiss(b, 6500, .04, .13 * P, at, 1);
    }
    if (m.hurry > .5 && beat % 4 === 0) s.tone(b, 'square', 1320, 1320, .03, .09, at);
  }
}
