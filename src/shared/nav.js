import { W, D } from './constants.js';
const CELL = 0.5;
export class Nav {
  constructor(cols, start = null, r = 0.5) {
    this.w = Math.round(W / CELL); this.d = Math.round(D / CELL);
    const n = this.w * this.d;
    this.blocked = new Uint8Array(n); this.prev = new Int32Array(n); this.queue = new Int32Array(n);
    for (let j = 0; j < this.d; j++) for (let i = 0; i < this.w; i++) {
      const x = (i + .5) * CELL, z = (j + .5) * CELL;
      let b = x < r || z < r || x > W - r || z > D - r;
      if (!b) for (const c of cols) {
        const qx = Math.max(c.x0, Math.min(x, c.x1)), qz = Math.max(c.z0, Math.min(z, c.z1));
        if ((x - qx) ** 2 + (z - qz) ** 2 < r * r) { b = true; break; }
      }
      this.blocked[j * this.w + i] = b ? 1 : 0;
    }
    if (start) { // chiude le sacche tra i mobili che non si raggiungono dalla porta
      const { queue, blocked, w } = this, ok = new Uint8Array(n), s = this.cell(start);
      let h = 0, t = 1; queue[0] = s; ok[s] = 1;
      while (h < t) { const k = queue[h++], i = k % w;
        for (const nk of [i > 0 ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w]) if (nk >= 0 && nk < n && !ok[nk] && !blocked[nk]) { ok[nk] = 1; queue[t++] = nk; } }
      for (let k = 0; k < n; k++) if (!ok[k]) blocked[k] = 1;
    }
  }
  pos(k) { return { x: (k % this.w + .5) * CELL, z: ((k / this.w | 0) + .5) * CELL }; }
  /** Cella libera più vicina al punto. */
  cell(p) {
    const ci = Math.max(0, Math.min(this.w - 1, p.x / CELL | 0)), cj = Math.max(0, Math.min(this.d - 1, p.z / CELL | 0));
    let best = -1, bd = 1e9;
    for (let R = 0; R < 14; R++) {
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== R || i < 0 || j < 0 || i >= this.w || j >= this.d) continue;
        const k = j * this.w + i; if (this.blocked[k]) continue;
        const q = this.pos(k), d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) return best;
    }
    return best;
  }
  /** Percorso come lista di punti (senza la partenza), o null. */
  path(from, to) {
    const a = this.cell(from), b = this.cell(to);
    if (a < 0 || b < 0) return null;
    if (a === b) return [this.pos(b)];
    const { prev, queue, w, d, blocked } = this;
    prev.fill(-1); prev[b] = b; queue[0] = b;
    let h = 0, t = 1;
    while (h < t && prev[a] < 0) {
      const k = queue[h++], i = k % w, j = k / w | 0;
      for (let q = 0; q < 8; q++) {
        const di = [1, -1, 0, 0, 1, 1, -1, -1][q], dj = [0, 0, 1, -1, 1, -1, 1, -1][q];
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= d) continue;
        const nk = nj * w + ni;
        if (prev[nk] >= 0 || blocked[nk]) continue;
        if (di && dj && (blocked[j * w + ni] || blocked[nj * w + i])) continue;
        prev[nk] = k; queue[t++] = nk;
      }
    }
    if (prev[a] < 0) return null;
    const out = [];
    for (let k = prev[a]; ; k = prev[k]) { out.push(this.pos(k)); if (k === b) break; }
    return out;
  }
}
