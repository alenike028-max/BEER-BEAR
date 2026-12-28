// Colliders: {x0,x1,z0,z1,h}. Tutto si muove come cerchio sul piano.
export function resolve(p, r, cols) {
  let nx = 0, nz = 0, hit = false;
  for (let it = 0; it < 4; it++) {
    let any = false;
    for (const c of cols) {
      if (p.x + r <= c.x0 || p.x - r >= c.x1 || p.z + r <= c.z0 || p.z - r >= c.z1) continue;
      const qx = Math.max(c.x0, Math.min(p.x, c.x1)), qz = Math.max(c.z0, Math.min(p.z, c.z1));
      let dx = p.x - qx, dz = p.z - qz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r - 1e-9) continue;
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2), k = (r - d + 1e-4) / d;
        nx = dx / d; nz = dz / d; p.x += dx * k; p.z += dz * k;
      } else { // centro dentro la scatola: esci dal lato più vicino
        const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z, m = Math.min(l, rr, t, b);
        nx = nz = 0;
        if (m === l) { p.x = c.x0 - r - 1e-4; nx = -1; } else if (m === rr) { p.x = c.x1 + r + 1e-4; nx = 1; }
        else if (m === t) { p.z = c.z0 - r - 1e-4; nz = -1; } else { p.z = c.z1 + r + 1e-4; nz = 1; }
      }
      hit = any = true;
    }
    if (!any) break;
  }
  return hit ? { nx, nz } : null;
}

/** Muove p di (dx,dz) a piccoli passi. Ritorna l'ultima normale di contatto, o null. */
export function moveCircle(p, dx, dz, r, cols) {
  const dist = Math.hypot(dx, dz);
  const n = Math.max(1, Math.ceil(dist / Math.min(0.14, r * 0.8)));
  const x0 = Math.min(p.x, p.x + dx) - r - .5, x1 = Math.max(p.x, p.x + dx) + r + .5;
  const z0 = Math.min(p.z, p.z + dz) - r - .5, z1 = Math.max(p.z, p.z + dz) + r + .5;
  const near = cols.filter(c => c.x0 < x1 && c.x1 > x0 && c.z0 < z1 && c.z1 > z0);
  let hit = null;
  for (let i = 0; i < n; i++) {
    p.x += dx / n; p.z += dz / n;
    hit = resolve(p, r, near) || hit;
  }
  return hit;
}

/** Vero se un ostacolo più alto di minH taglia il segmento. */
export function segBlocked(ax, az, bx, bz, cols, minH = 1.7) {
  const dx = bx - ax, dz = bz - az;
  for (const c of cols) {
    if (c.h < minH) continue;
    let t0 = 0, t1 = 1, ok = true;
    for (const [a, d, lo, hi] of [[ax, dx, c.x0, c.x1], [az, dz, c.z0, c.z1]]) {
      if (Math.abs(d) < 1e-9) { if (a < lo || a > hi) { ok = false; break; } continue; }
      let u = (lo - a) / d, v = (hi - a) / d; if (u > v) [u, v] = [v, u];
      t0 = Math.max(t0, u); t1 = Math.min(t1, v);
      if (t0 > t1) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
