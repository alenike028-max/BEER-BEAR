/** L'orchestrina: ogni strumento viene costruito in memoria all'avvio, senza file audio. */
export const SR = 24000; const TAU = Math.PI * 2, hz = (n) => 440 * 2 ** ((n - 69) / 12), rnd = () => Math.random() * 2 - 1;
const N = 2048, table = (f, amp) => { const t = new Float32Array(N + 1), top = Math.min(40, Math.floor(SR * .45 / f)); for (let h = 1; h <= top; h++) { const a = amp(h, h * f); if (Math.abs(a) < 1e-4) continue; const ph = h * h * .37; for (let i = 0; i <= N; i++) t[i] += a * Math.sin(TAU * h * i / N + ph); } return t; };
const read = (t, p) => { const x = (p - Math.floor(p)) * N, i = x | 0; return t[i] + (t[i + 1] - t[i]) * (x - i); };
/** Porta il picco a `to` e smussa la coda, così non scatta. */
const finish = (b, to = .9, tail = .05) => { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); const n = b.length, k = Math.min(n, tail * SR); for (let i = 0; i < n; i++) b[i] *= to / (m || 1) * Math.min(1, (n - i) / k); return b; };
const make = (secs, fn) => { const b = new Float32Array(secs * SR | 0); for (let i = 0; i < b.length; i++) b[i] = fn(i / SR, i); return b; };
const lowpass = (b, f, times = 1) => { const k = 1 - Math.exp(-TAU * f / SR); while (times--) { let y = 0; for (let i = 0; i < b.length; i++) b[i] = y += (b[i] - y) * k; } return b; };
const bell = (f, c, w) => Math.exp(-(((f - c) / w) ** 2));

export const MAKE = {
  /** Corda pizzicata: un colpo di rumore che gira in un anello e si spegne, più il legno della cassa. */
  basso(n) {
    const f = hz(n), per = SR / f - .5, L = Math.floor(per), fr = per - L, d = lowpass(Float32Array.from({ length: L + 2 }, rnd), 1500), out = new Float32Array(SR * 1.9 | 0); let p = 0, last = 0, b1 = 0;
    for (let i = 0; i < out.length; i++) { const a = d[p], b = d[(p + 1) % (L + 1)], x = a + (b - a) * fr, y = (x + last) * .5 * .9965; last = x; d[p] = y; p = (p + 1) % (L + 1); b1 += (y - b1) * .05; out[i] = y * .75 + b1 * 1.5; }
    const thumb = lowpass(make(.05, (t) => rnd() * Math.exp(-t * 90)), 900); for (let i = 0; i < thumb.length; i++) out[i] += thumb[i] * .5; return finish(out);
  },
  /** Tuba: parte un filo sotto la nota, poi il suono si apre e si richiude. */
  tuba(n) {
    const f = hz(n), dark = table(f, h => 1 / h ** 2.3), bright = table(f, h => (h < 3 ? .8 : 1) / h ** 1.15 * Math.exp(-h * .12)); let p = 0;
    const b = make(1.3, (t) => { p += f * (1 - .035 * Math.exp(-t * 38)) * (1 + .003 * Math.sin(TAU * 5 * t) * Math.min(1, t * 3)) / SR; const o = Math.min(1, t / .05) * (.35 + .65 * Math.exp(-t * 4.5)), a = Math.min(1, t / .028); return a * (read(dark, p) * (1 - o * .5) + read(bright, p) * o * .7 + rnd() * .035 * Math.exp(-t * 14)); }); return finish(lowpass(b, 1900));
  },
  /** Fisarmonica: ance leggermente scordate tra loro e il respiro del mantice. */
  fisa(n) {
    const f = hz(n), t0 = table(f, (h, q) => (h % 2 ? 1 : .72) / h ** .85 * (.5 + bell(q, 1300, 700)) * Math.exp(-q / 5200)), P = [0, .3, .7], D = [2 ** (-8 / 1200), 1, 2 ** (9 / 1200)];
    return finish(lowpass(make(2.2, (t) => { let v = 0; for (let i = 0; i < 3; i++) { P[i] += f * D[i] / SR; v += read(t0, P[i]) * (i === 1 ? 1 : .8); } return (v + rnd() * .05) * Math.min(1, t / .045) * (.86 + .14 * Math.sin(TAU * .9 * t + 1)); }), 4200));
  },
  /** Clarinetto: quasi solo armoniche dispari, soffio e un vibrato che arriva tardi. */
  clarino(n) {
    const f = hz(n), a = table(f, h => (h % 2 ? 1 : .09) / h ** 1.25), b = table(f, h => (h % 2 ? 1 : .22) / h ** .75 * Math.exp(-h * .1)); let p = 0;
    return finish(lowpass(make(1.8, (t) => { const v = Math.min(1, Math.max(0, t - .25) * 3); p += f * (1 - .02 * Math.exp(-t * 45)) * (1 + .005 * v * Math.sin(TAU * 5.4 * t)) / SR; const o = .25 + .25 * Math.exp(-t * 6); return Math.min(1, t / .035) * (read(a, p) * (1 - o) + read(b, p) * o + rnd() * .025); }), 3600));
  },
  /** Carillon: lamelle con parziali stonate, come una scatola musicale vecchia. */
  carillon(n) { const f = hz(n); return finish(make(1.9, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 2.6) + .42 * Math.sin(TAU * f * 2.01 * t) * Math.exp(-t * 4.2) + (f * 5.4 < SR * .45 ? .26 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 11) : 0) + rnd() * .16 * Math.exp(-t * 210)), .8); },
  /** Archi in tremolo: cinque violini che non vanno del tutto d'accordo. */
  archi(n) {
    const f = hz(n), w = table(f, (h, q) => 1 / h * (.35 + bell(q, 500, 260) + .7 * bell(q, 1500, 500)) * Math.exp(-q / 3800)), P = [0, .2, .45, .6, .85], D = [-13, -6, 1, 7, 12].map(c => 2 ** (c / 1200));
    return finish(lowpass(make(2.6, (t) => { let v = 0; for (let i = 0; i < 5; i++) { P[i] += f * D[i] * (1 + .003 * Math.sin(TAU * (4.6 + i * .5) * t + i)) / SR; v += read(w, P[i]) * (.62 + .38 * Math.sin(TAU * (10.5 + i * .35) * t + i * .8)); } return v * Math.min(1, t / .12) + rnd() * .06; }), 3400));
  },
  grancassa: () => { let p = 0; const c = lowpass(make(.03, (t) => rnd() * Math.exp(-t * 160)), 1800); const b = make(.55, (t) => { p += (46 + 74 * Math.exp(-t * 34)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 7.5); }); c.forEach((v, i) => { b[i] += v * .5; }); return finish(b); },
  rullante: () => { const w = make(.3, (t) => rnd() * Math.exp(-t * 17)), l = lowpass(w.slice(), 700); return finish(make(.3, (t, i) => (w[i] - l[i]) * .8 + Math.sin(TAU * 188 * t) * Math.exp(-t * 26) * .6 + Math.sin(TAU * 331 * t) * Math.exp(-t * 32) * .3)); },
  spazzola: () => { const w = lowpass(make(.32, rnd), 5200), l = lowpass(w.slice(), 1500); return finish(make(.32, (t, i) => (w[i] - l[i]) * Math.min(1, t / .05) * Math.exp(-t * 13))); },
  piatto: () => { const w = make(.16, rnd), l = lowpass(w.slice(), 5000); return finish(make(.16, (t, i) => (w[i] - l[i]) * Math.exp(-t * 42))); },
  legnetto: () => finish(make(.12, (t) => (Math.sin(TAU * 870 * t) + .6 * Math.sin(TAU * 1390 * t)) * Math.exp(-t * 58) + rnd() * .15 * Math.exp(-t * 300))),
  /** Porta che cigola, lontano. */
  cigolio: () => { let p = 0; return finish(lowpass(make(1.3, (t) => { const f = 210 + 120 * Math.sin(t * 2.1) + 26 * Math.sin(t * 47); p += f / SR; const x = p - Math.floor(p); return (x < .12 ? 1 - x / .12 : -.1) * Math.sin(Math.PI * t / 1.3) * (.6 + .4 * Math.sin(t * 61)); }), 2600), .7); },
};
/** Note campione di ogni strumento: le altre si ottengono accelerando la più vicina. */
export const NOTES = { basso: [33, 39, 45, 51], tuba: [33, 39, 45], fisa: [55, 61, 67, 73, 79], clarino: [62, 68, 74, 80], carillon: [69, 76, 83], archi: [45, 51, 57, 63], grancassa: [0], rullante: [0], spazzola: [0], piatto: [0], legnetto: [0], cigolio: [0] };

/** Eco di una stanza: primi rimbalzi sulle pareti e poi una coda sempre più scura. */
export function room(ctx, secs) {
  const R = ctx.sampleRate, n = secs * R | 0, b = ctx.createBuffer(2, n, R); // l'eco vuole la frequenza della scheda audio
  let e = 0;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 * (1 - t) ** 2 + .05; y += (rnd() - y) * k * Math.min(1, SR / R); d[i] = y * Math.exp(-6.2 * t) * Math.min(1, i / (R * .012)); } for (const m of [11, 19, 29, 41]) { const i = (m + c * 3) * R * .001 | 0; if (i < n) d[i] += .8 - m * .012; } for (const v of d) e += v * v; }
  const g = 1 / Math.sqrt(e / 2); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= g; } return b;
}
export class Kit {
  constructor() { this.s = {}; this.todo = Object.entries(NOTES).flatMap(([k, l]) => l.map(n => [k, n])).sort((a, b) => b[0].localeCompare(a[0])); }
  one(ctx) { const [k, n] = this.todo.pop(), d = MAKE[k](n), b = ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); (this.s[k] ||= []).push([n, b]); }
  /** Un campione alla volta, per non far scattare il gioco. */
  build(ctx) { if (this.todo.length) { this.one(ctx); setTimeout(() => this.build(ctx), 25); } }
  all(ctx) { while (this.todo.length) this.one(ctx); }
  /** Suona una nota: `cents` la stona, `len` in secondi, attacco e rilascio morbidi. */
  hit(ctx, out, k, n, len, vol, at, cents = 0) {
    const l = this.s[k]; if (!l || vol < .003) return; let [b, buf] = l[0]; for (const q of l) if (Math.abs(q[0] - n) < Math.abs(b - n)) [b, buf] = q;
    const o = ctx.createBufferSource(), g = ctx.createGain(), rate = (b ? 2 ** ((n - b) / 12) : 1) * 2 ** (cents / 1200), end = Math.min(len, buf.duration / rate - .02), rel = Math.min(.14, end * .4); o.buffer = buf; o.playbackRate.value = rate;
    g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + Math.max(0, end - rel)); g.gain.linearRampToValueAtTime(0, at + end); o.connect(g).connect(out); o.start(at); o.stop(at + end + .01);
  }
}
