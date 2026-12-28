import * as K from '../shared/constants.js';
const { S, W, D } = K, $ = (id) => document.getElementById(id);
const FL = { legno: '#4a3826', moquette: '#46262a', piastrelle: '#3b443f', pietra: '#48423a', cemento: '#3a403e', pista: '#362a42' };
/** Mappa: si scopre camminando. La riga verde è la strada per uscire. */
export class MapView {
  reset(lv) { this.lv = lv; this.seen = new Set(); }
  visit(r) { if (!r || this.seen.has(r)) return false; this.seen.add(r); return true; }
  route(me, built) { // punti dalla posizione al furgone, passando dalle porte
    const T = this.lv.truck, out = [[me.x, me.z]]; let r = built.room(me.x, me.z), n = 0;
    while (r && n++ < 30) { const [dx, dz] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[r.out]; out.push([r.cx + dx * S / 2, r.cz + dz * S / 2]); r = r.steps ? built.other(r, r.out) : null; if (r) out.push([r.cx, r.cz]); }
    out.push([T.x, T.z - 2]); return out;
  }
  draw(g, k, { me, route, crew, marks, names, items, boss }) {
    const lv = this.lv, wall = (x0, z0, x1, z1) => { g.beginPath(); g.moveTo(x0 * k, z0 * k); g.lineTo(x1 * k, z1 * k); g.stroke(); }, G = K.DOOR_W / 2;
    for (const r of lv.rooms) {
      const x = r.c * S, z = r.r * S, on = this.seen.has(r); g.fillStyle = on ? FL[r.floor] : '#15120f'; g.fillRect(x * k, z * k, S * k + .5, S * k + .5);
    }
    g.strokeStyle = '#b9ae96'; g.lineWidth = Math.max(1.5, k * .17); g.lineCap = 'round';
    for (const r of this.seen) for (const s of 'nswe') { const e = this.edge(r, s); if (e === 'open') continue; const shut = e === 'secret' && !lv.secret.open; const h = s === 'n' || s === 's', a = (h ? r.c : r.r) * S, l = h ? (r.r + (s === 's' ? 1 : 0)) * S : (r.c + (s === 'e' ? 1 : 0)) * S, sg = (p, q) => h ? wall(p, l, q, l) : wall(l, p, l, q); if (e === 'wall' || shut) sg(a, a + S); else { sg(a, a + S / 2 - G); sg(a + S / 2 + G, a + S); } }
    if (route) { g.strokeStyle = '#8fae8a'; g.lineWidth = Math.max(2, k * .2); g.setLineDash([k * .9, k * .8]); g.beginPath(); route.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x * k, z * k)); g.stroke(); g.setLineDash([]); }
    if (lv.arena && boss) { const A = lv.arena, q = Math.max(1.1, 14 / k); g.strokeStyle = '#cf9240'; g.lineWidth = Math.max(3, k * .4); g.strokeRect((A.x0 + .4) * k, (A.z0 + .4) * k, (A.x1 - A.x0 - .8) * k, (A.z1 - A.z0 - .8) * k); g.fillStyle = '#cf9240'; g.beginPath(); [[-1.4, 1], [-1.6, -.9], [-.7, .05], [0, -1.3], [.7, .05], [1.6, -.9], [1.4, 1]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((A.cx + x * q) * k, (A.cz + y * q) * k)); g.closePath(); g.fill(); }
    lv.trucks.forEach((T, i) => { g.fillStyle = i ? '#46607c' : '#a5301f'; g.fillRect((T.x - 1.9) * k, (T.z - 2.6) * k, 3.8 * k, 7.5 * k); g.fillStyle = '#b9ae96'; g.fillRect((T.x - 1.5) * k, (T.z - 2.2) * k, 3 * k, 4.4 * k); });
    for (const [x, z, c] of items || []) { g.fillStyle = c; g.beginPath(); g.arc(x * k, z * k, Math.max(2, k * .28), 0, 7); g.fill(); }
    if (names) { g.textAlign = 'center'; g.textBaseline = 'middle'; for (const r of this.seen) { g.fillStyle = r.tint; g.fillRect((r.c * S + 1) * k, (r.r * S + S - 1.3) * k, (S - 2) * k, .5 * k); g.font = '600 31px "Barlow Condensed", sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(9,7,5,.9)'; r.name.split(/ (?=\S+$)/).forEach((w, i, a) => { const y = r.cz * k + (i - (a.length - 1) / 2) * 31; g.strokeText(w, r.cx * k, y); g.fillStyle = '#b9ae96'; g.fillText(w, r.cx * k, y); }); } lv.trucks.forEach((T, i) => g.fillText(lv.trucks.length > 1 ? K.TEAMS[i][0] : 'Furgone', T.x * k, (T.z + 6.6) * k)); }
    for (const m of marks) { g.strokeStyle = m.c; g.lineWidth = 4; g.beginPath(); g.arc(m.x * k, m.z * k, k * (.6 + m.p * .9), 0, 7); g.stroke(); }
    for (const p of [...crew, me]) { g.save(); g.translate(p.x * k, p.z * k); g.rotate(-p.yaw); g.fillStyle = p.c; g.strokeStyle = '#10201c'; g.lineWidth = 2; const q = Math.max(8, k * .95); g.beginPath(); g.moveTo(0, -q); g.lineTo(q * .72, q * .75); g.lineTo(0, q * .35); g.lineTo(-q * .72, q * .75); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  mini(o) { const c = $('mini'), g = c.getContext('2d'), k = 9.5; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 360, 360); g.save(); g.beginPath(); g.arc(180, 180, 180, 0, 7); g.clip(); g.translate(180, 205); g.rotate(o.me.yaw); g.translate(-o.me.x * k, -o.me.z * k); this.draw(g, k, o); g.restore(); }
  big(o) { const c = $('big'), g = c.getContext('2d'), k = 19.6; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1100, 1300); g.translate(550 - W / 2 * k, 40); this.draw(g, k, { ...o, names: true }); }
}
export const pct = (e, k) => { e.style.width = Math.max(0, Math.min(1, k)) * 100 + '%'; };
export const text = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
