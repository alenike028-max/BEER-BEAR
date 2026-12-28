/** Tutti i suoni sono sintetizzati: nessun file audio. */
/** Clacson del furgone: ogni voce è un piccolo motivo originale. */
const HORN = {
  classico: (s, b) => { for (const f of [233, 294, 349]) s.tone(b, 'sawtooth', f, f, .7, .22); },
  trombetta: (s, b) => { for (const d of [0, .24]) { s.tone(b, 'square', 420, 610, .07, .3, d); s.tone(b, 'square', 610, 380, .13, .3, d + .07); } },
  nave: (s, b) => { for (const f of [73, 98, 147]) s.tone(b, 'sawtooth', f * 1.02, f, 1.7, .35); s.hiss(b, 260, 1.6, .5, 0, .7, 'lowpass'); },
  mucca: (s, b) => { s.tone(b, 'sawtooth', 130, 185, .35, .5); s.tone(b, 'sawtooth', 185, 118, .95, .5, .33); s.tone(b, 'triangle', 262, 236, .9, .3, .33); },
  polca: (s, b) => [[262, 0], [392, .14], [330, .28], [392, .42], [523, .56], [494, .7], [523, .84]].forEach(([f, d], i) => { s.tone(b, 'square', f, f, .12, .2, d); if (i % 2 === 0) s.tone(b, 'triangle', f / 4, f / 4, .13, .8, d); }),
  rutto: (s, b) => { s.burp(b, 0); s.burp(b, .5); s.burp(b, .85); },
  yodel: (s, b) => [[330, 0, .2], [523, .2, .16], [392, .36, .2], [659, .56, .16], [523, .72, .5]].forEach(([f, d, l]) => { s.tone(b, 'triangle', f * .97, f, l, .6, d); s.tone(b, 'sawtooth', f * .97, f, l, .12, d); }),
};
export class Sound {
  constructor() { this.ctx = null; this.ear = { x: 0, z: 0, yaw: 0 }; this.muted = false; this.mus = .6; }
  start() {
    if (this.ctx) return void this.ctx.resume();
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); this.out = c.createGain(); this.out.gain.value = .7; const k = c.createDynamicsCompressor(); this.out.connect(k).connect(c.destination);
    this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = this.buf; n.loop = true; f.type = 'lowpass'; f.frequency.value = 130; this.amb = c.createGain(); this.amb.gain.value = 0; n.connect(f).connect(this.amb).connect(this.out); n.start();
  }
  toggle() { this.muted = !this.muted; if (this.out) this.out.gain.value = this.muted ? 0 : .7; return this.muted; }
  /** Volume e posizione stereo di un punto del mondo. */
  bus(vol, at, range = 22) {
    const g = this.ctx.createGain(); let v = vol, pan = 0;
    if (at) { const dx = at.x - this.ear.x, dz = at.z - this.ear.z, d = Math.hypot(dx, dz); v *= Math.max(0, 1 - d / range) ** 1.6; pan = d > .3 ? (dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / d * .8 : 0; }
    if (v < .004) return null; g.gain.value = v; const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(this.out); return g;
  }
  env(dst, t, a, peak, dur) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(dst); return g; }
  tone(b, type, f0, f1, dur, vol = 1, delay = 0) { const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(this.env(b, t, .008, vol, dur)); o.start(t); o.stop(t + dur + .02); return o; }
  hiss(b, freq, dur, vol = 1, delay = 0, q = 1, type = 'bandpass') { const t = this.ctx.currentTime + delay, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(); s.buffer = this.buf; f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f).connect(this.env(b, t, .004, vol, dur)); s.start(t, Math.random()); s.stop(t + dur + .02); }
  play(name, at, o = {}) {
    if (!this.ctx || this.muted) return; const b = this.bus(o.vol ?? .6, at, o.range); if (!b) return; const r = Math.random;
    ({
      step: () => { this.hiss(b, 140 + r() * 60, .12, .9, 0, 1, 'lowpass'); this.tone(b, 'sine', 90, 50, .1, .5); },
      grab: () => this.tone(b, 'triangle', 240, 380, .09, .4), drop: () => this.tone(b, 'sine', 140, 60, .15, .7),
      crash: () => { this.hiss(b, 2600, .22, .8); this.tone(b, 'square', 420, 120, .1, .2); for (let i = 0; i < 3; i++) this.tone(b, 'sine', 1800 + r() * 2200, 1500, .16, .18, .03 + i * .05); },
      break: () => { this.hiss(b, 3600, .5, 1, 0, .6); this.hiss(b, 900, .3, .7); for (let i = 0; i < 8; i++) this.tone(b, 'sine', 1500 + r() * 3500, 1200, .2, .2, r() * .35); },
      thud: () => { this.tone(b, 'sine', 120, 38, .3, 1); this.hiss(b, 200, .2, .8, 0, 1, 'lowpass'); }, bump: () => { this.tone(b, 'sine', 180, 55, .22, 1); this.tone(b, 'triangle', 90, 260, .18, .35, .05); },
      load: () => [523, 659, 784].forEach((f, i) => this.tone(b, 'triangle', f, f, .22, .4, i * .08)), coin: () => [988, 1319].forEach((f, i) => this.tone(b, 'square', f, f, .14, .12, i * .07)),
      drink: () => { for (let i = 0; i < 3; i++) this.tone(b, 'sine', 210, 420, .11, .6, i * .17); if (r() < .5) this.burp(b, .7); }, hic: () => { this.tone(b, 'sawtooth', 300, 720, .08, .35); if (r() < .4) this.burp(b, .15); },
      growl: () => { this.tone(b, 'sawtooth', 75, 48, 1.1, .7); this.tone(b, 'square', 58, 40, 1.1, .3); this.hiss(b, 320, 1, .4); }, sniff: () => { for (let i = 0; i < 2; i++) this.hiss(b, 1400, .2, .35, i * .28); },
      hurt: () => { this.tone(b, 'sawtooth', 320, 110, .35, .5); this.hiss(b, 500, .2, .7); }, death: () => { this.tone(b, 'sawtooth', 260, 50, 1.1, .5); [392, 370, 349, 311].forEach((f, i) => this.tone(b, 'triangle', f, f * .97, .34, .35, .3 + i * .3)); },
      luce: () => [660, 990, 1320].forEach((f, i) => this.tone(b, 'sine', f, f * 1.5, .5, .25, i * .06)), spingi: () => { this.hiss(b, 420, .6, 1, 0, .5); this.tone(b, 'sine', 260, 40, .5, .9); },
      boo: () => { this.tone(b, 'sine', 300, 180, .8, .5); this.tone(b, 'sine', 304, 176, .8, .5); }, steal: () => { for (let i = 0; i < 4; i++) this.tone(b, 'square', 700 + (i % 2) * 260, 640, .07, .15, i * .08); },
      horn: () => (HORN[o.k] || HORN.classico)(this, b), revive: () => [392, 523, 659, 784].forEach((f, i) => this.tone(b, 'triangle', f, f, .3, .4, i * .1)),
      scrape: () => this.hiss(b, 700 + r() * 300, .16, .35, 0, 4), heart: () => { this.tone(b, 'sine', 62, 40, .14, 1); this.tone(b, 'sine', 55, 36, .16, .8, .2); }, creak: () => this.tone(b, 'sawtooth', 160 + r() * 90, 110, .7, .12), tick: () => this.tone(b, 'square', 900, 900, .04, .2),
      nota: () => { this.tone(b, 'square', o.f, o.f, .2, .22); this.tone(b, 'triangle', o.f * 1.5, o.f * 1.5, .18, .2); }, basso: () => this.tone(b, 'triangle', o.f, o.f * .98, .3, .9), scroscio: () => this.hiss(b, 900 + r() * 500, .22, .5, 0, .6),
      boom: () => { this.hiss(b, 700, .9, 1, 0, .4); this.tone(b, 'sine', 170, 30, .7, 1); this.hiss(b, 5200, 1.3, .35, .1, .7); for (let i = 0; i < 6; i++) this.tone(b, 'sine', 1700 + r() * 2600, 1300, .2, .15, .05 + r() * .3); },
      agita: () => { for (let i = 0; i < 5; i++) this.hiss(b, 1800 + (i % 2) * 900, .09, .6, i * .09, 2); }, frizza: () => this.hiss(b, 4800, .16, .35, 0, 2), schiuma: () => { this.hiss(b, 2400, .5, 1, 0, .5); this.hiss(b, 900, .4, .5); }, vuoto: () => { this.hiss(b, 3000, .12, .3); this.tone(b, 'square', 240, 180, .08, .15); },
      clang: () => { for (const f of [410, 633, 987]) this.tone(b, 'square', f, f * .97, .35, .16); this.hiss(b, 1900, .2, .6); }, ruota: () => this.tone(b, 'sine', 1250 + r() * 300, 1500, .07, .12),
      morso: () => { this.hiss(b, 260, .15, 1, 0, 1, 'lowpass'); this.tone(b, 'square', 170, 60, .16, .8); this.tone(b, 'sawtooth', 340, 90, .4, .4, .08); }, sputa: () => { this.burp(b, 0); this.tone(b, 'sine', 180, 620, .22, .6, .3); },
      ehi: () => { this.tone(b, 'sawtooth', 150, 105, .24, .8); this.tone(b, 'sawtooth', 128, 80, .38, .8, .28); }, calcio: () => { this.tone(b, 'sine', 210, 40, .3, 1); this.hiss(b, 400, .2, .9); this.tone(b, 'triangle', 300, 1100, .7, .35, .1); }, buio: () => { this.tone(b, 'sawtooth', 220, 28, 1.3, .5); this.hiss(b, 2600, .15, .6); this.tone(b, 'square', 70, 60, .1, .8, .25); }, allarme: () => { for (let i = 0; i < 3; i++) this.tone(b, 'square', 740, 560, .18, .2, i * .24); },
      ruggito: () => { this.tone(b, 'sawtooth', 130, 52, 1.7, .8); this.tone(b, 'square', 88, 40, 1.7, .4); this.hiss(b, 380, 1.5, .7, 0, .6); [147, 156, 208].forEach(f => this.tone(b, 'sawtooth', f, f, 1.3, .16, .35)); }, fischio: () => this.tone(b, 'sine', 1250, 420, .9, .3), onda: () => { this.tone(b, 'sine', 260, 34, 1.1, 1); this.tone(b, 'sawtooth', 130, 40, .9, .4); this.hiss(b, 600, .8, .6, 0, .5); }, colpo: () => { this.tone(b, 'triangle', 240, 80, .16, .9); this.hiss(b, 1300, .12, .5); }, fanfara: () => { [[392, 0], [523, .14], [659, .28], [784, .42], [659, .62], [784, .76], [1047, .9]].forEach(([f, d]) => { this.tone(b, 'triangle', f, f, .34, .5, d); this.tone(b, 'square', f / 2, f / 2, .3, .14, d); }); },
      tap: () => this.tone(b, 'triangle', 520, 700, .05, .25), clink: () => { this.tone(b, 'sine', 2300, 2250, .5, .3); this.tone(b, 'sine', 3150, 3100, .4, .2, .02); }, drum: () => { for (let i = 0; i < 8; i++) this.tone(b, 'sine', i % 2 ? 120 : 95, 55, .16, .9, i * .21); },
      giggle: () => { for (let i = 0; i < 5; i++) this.tone(b, 'square', 900 - i * 60, 700 - i * 50, .06, .12, i * .09); }, drip: () => this.tone(b, 'sine', 900, 1500, .06, .3), sting: () => [220, 233, 311].forEach((f) => this.tone(b, 'sawtooth', f, f * .98, .9, .16)),
      spettro: () => { this.tone(b, 'sine', 392, 523, .5, .5); this.tone(b, 'sine', 396, 528, .5, .35); this.tone(b, 'sine', 523, 466, .5, .45, .4); this.hiss(b, 1800, .8, .12, 0, 1.5); }, grazie: () => { [523, 659, 784, 1047].forEach((f, i) => { this.tone(b, 'sine', f, f, .3, .4, i * .09); this.tone(b, 'triangle', f * 2, f * 2, .16, .14, i * .09); }); }, strillo: () => { this.tone(b, 'sawtooth', 420, 980, .3, .35); this.tone(b, 'sawtooth', 980, 300, .7, .4, .28); this.tone(b, 'sine', 1240, 520, .9, .4, .2); this.hiss(b, 2600, .8, .3, .1, 1); },
      magia: () => { [330, 440, 587, 880].forEach((f, i) => this.tone(b, 'triangle', f * (o.k || 1), f * 1.06 * (o.k || 1), .28, .4, i * .08)); this.hiss(b, 3000, .5, .3, .1, 2); }, svanisce: () => [660, 494, 370].forEach((f, i) => this.tone(b, 'triangle', f, f * .94, .2, .3, i * .09)),
      win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(b, 'triangle', f, f, .26, .4, i * .13)), lose: () => [330, 311, 294, 196].forEach((f, i) => this.tone(b, 'sawtooth', f, f * .96, .5, .2, i * .32)),
    })[name]?.();
  }
  burp(b, delay) { const t = this.ctx.currentTime + delay, o = this.tone(b, 'sawtooth', 110, 62, .55, .5, delay), l = this.ctx.createOscillator(), g = this.ctx.createGain(); l.frequency.value = 27; g.gain.value = 28; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + .6); }
  /** Polchetta originale in 2/4 per il menu e il negozio. */
  music(on) {
    if (!on) { clearInterval(this.mt); this.mt = null; return; } if (this.mt || !this.ctx) return;
    const chords = [[131, 330, 392], [98, 294, 392], [98, 294, 349], [131, 330, 392]], tune = [659, 0, 784, 659, 587, 0, 494, 0, 587, 0, 698, 587, 523, 494, 523, 0]; let i = 0;
    this.mt = setInterval(() => { if (this.muted || !this.mus || this.ctx.state !== 'running') return; const b = this.bus(.22 * this.mus), c = chords[(i >> 2) & 3]; if (i % 2 === 0) this.tone(b, 'triangle', i % 4 ? c[0] * 1.5 : c[0], c[0], .22, 1); else for (const f of c.slice(1)) this.tone(b, 'square', f, f, .09, .14); const n = tune[i & 15]; if (n) this.tone(b, 'triangle', n, n, .2, .5); i++; }, 210);
  }
}
