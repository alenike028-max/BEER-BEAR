/** Lo spazio sonoro: eco dei locali, posizione attorno alla testa, muri che coprono, volume finale sotto controllo. */
function room(c, secs, dark, early) { // risposta d'ambiente: primi rimbalzi netti, poi una coda che si scurisce
  const n = c.sampleRate * secs | 0, b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .85 - dark * u * .7; y += ((Math.random() * 2 - 1) - y) * Math.max(.04, k); d[i] = y * (1 - u) ** 3.2 * .5; } for (let i = 0; i < early; i++) { const at = (.004 + Math.random() * .05) * c.sampleRate | 0; if (at < n) d[at] += (Math.random() < .5 ? -1 : 1) * (.7 - i / early * .5); } }
  return b;
}
const CURVE = (() => { const a = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; a[i] = Math.tanh(x * 1.35) / Math.tanh(1.35); } return a; })();
export class Space {
  constructor(c) {
    this.c = c; this.light = false; const G = (v = 1) => { const g = c.createGain(); g.gain.value = v; return g; };
    const glue = c.createDynamicsCompressor(); glue.threshold.value = -18; glue.ratio.value = 3; glue.attack.value = .004; glue.release.value = .22; const clip = c.createWaveShaper(); clip.curve = CURVE; clip.oversample = '2x';
    this.master = G(); this.master.connect(glue).connect(clip).connect(c.destination);
    this.send = G(); this.rooms = [[1.5, .9, 9, .5], [.7, .6, 4, .12]].map(([s, d, e, v]) => { const k = c.createConvolver(), g = G(0); k.normalize = true; k.buffer = room(c, s, d, e); this.send.connect(k).connect(g).connect(this.master); return { g, v }; }); this.at(1);
  }
  /** Dentro (0) o fuori (1): la coda dell'eco cambia con dolcezza. */
  at(i, size = 1) { if (this.i === i && Math.abs(size - this.size) < .1) return; this.i = i; this.size = size; this.rooms.forEach((r, j) => r.g.gain.setTargetAtTime(j === i ? r.v * size : 0, this.c.currentTime, .4)); }
  /** Da orecchie a mondo: destra, avanti e distanza. */
  static rel(ear, at) { const dx = at.x - ear.x, dz = at.z - ear.z, s = Math.sin(ear.yaw), k = Math.cos(ear.yaw); return { r: dx * k - dz * s, f: -dx * s - dz * k, d: Math.hypot(dx, dz) }; }
  /** Nodo che mette un suono nel punto giusto, anche alle spalle. */
  pan() { const p = this.c.createPanner(); p.panningModel = this.light ? 'equalpower' : 'HRTF'; p.rolloffFactor = 0; p.distanceModel = 'linear'; return p; }
  put(p, q, smooth) { const m = Math.max(1, q.d), t = this.c.currentTime; for (const [a, v] of [[p.positionX, q.r / m], [p.positionY, 0], [p.positionZ, -q.f / m]]) smooth ? a.setTargetAtTime(v, t, .05) : a.value = v; }
}
