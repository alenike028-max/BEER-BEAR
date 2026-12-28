/** Arredi e bottino fatti con i modelli veri. Misure e fronte (+z) sono quelli di FURN in shared/level.js. */
const H = Math.PI / 2, pick = (r, l) => l[r() * l.length | 0], bot = (r) => 'bottiglia' + (r() * 4 | 0);
/** Bottiglie in fila, qualcuna manca e qualcuna è caduta. */
const row = (p, r, x0, x1, y, z, k = .75, s = 1.05) => { for (let x = x0; x <= x1; x += .13) if (r() < k) { if (r() < .07) p.put(bot(r), x, y + .04, z, { rz: H, ry: r() * 3, s }); else p.put(bot(r), x + (r() - .5) * .03, y, z + (r() - .5) * .07, { ry: r() * 6, s }); } };
const barrels = (p, r, s, l) => l.forEach(([x, y, z]) => p.put('botte', x, y, z, { ry: r() * 6, s }));
const goods = (p, r, x, y, z) => { const k = r(); if (k < .34) p.put('cartone', x, y, z, { ry: r() * .5 - .25, s: 1.15 }); else if (k < .6) p.put('cassetta', x, y, z, { ry: r() * .3 - .15 }); else if (k < .8) row(p, r, x - .22, x + .22, y, z); else p.put('bombola', x, y, z, { ry: r() * 6, s: .9 }); };

export const REAL = {
  bancone(p, r, h) { p.put('bancone', 0, 0, 0); p.put('cassa_soldi', -.95, 1.1, .02, { ry: Math.PI, s: .72 }); row(p, r, .2, 1.1, 1.1, -.2, .35); if (r() < .7) p.put('calici', .45, 1.1, .12, { ry: r() * 6 }); h.mug(p, -.25, 1.1, .16); if (r() < .5) h.mug(p, .95, 1.1, .2, 1, false); },
  bottigliera(p, r) { if (r() < .55) { p.put('credenza', 0, 0, 0, { sx: 1.06, sz: .74, sy: 1.02 }); row(p, r, -.8, .8, .97, .1, .6); } else { p.put('scaffale', 0, 0, 0, { sx: .92, sz: .66 }); row(p, r, -.95, -.2, .73, 0); row(p, r, .2, .95, 1.05, 0); row(p, r, -.95, -.2, 1.33, 0, .8); row(p, r, .2, .95, 1.62, 0, .7); } },
  tavolo(p, r, h) { p.put('tavolo', 0, 0, 0, { s: .82, sx: 1.1, sz: 1.1, ry: r() * 6 }); if (r() < .7) h.mug(p, .2, .82, .12); if (r() < .7) p.put(bot(r), -.22, .82, -.1, { ry: r() * 6 }); if (r() < .4) p.put('calici', 0, .82, -.3, { ry: r() * 6, s: .8 }); for (const [x, z] of [[.5, .5], [-.5, -.5]]) p.put(pick(r, ['sgabello', 'sgabello_basso']), x, 0, z, { ry: r() * 6 }); },
  biliardo(p, r) { p.put('biliardo', 0, 0, 0); ['#e8dfc4', '#b08010', '#801410', '#152f6a', '#0a0a0a', '#a04a10', '#42154a', '#104a22'].forEach((c, i) => p.sph(.04, -.75 + ((i * 7) % 8) * .2, .925, Math.sin(i * 9) * .4, c, { m: 'gloss' }, 16)); p.cap(.012, 1.35, .25, .925, .12, '#6b4526', { m: 'gloss', rz: H, ry: .5 }); },
  botte(p, r) { if (r() < .5) barrels(p, r, 1.9, [[0, 0, 0]]); else { barrels(p, r, 1.02, [[-.38, 0, -.38], [.38, 0, -.38], [-.38, 0, .38], [.38, 0, .38]]); barrels(p, r, 1.02, r() < .5 ? [[0, .89, -.1]] : [[-.36, .89, 0], [.4, .89, .1]]); } },
  scaffale(p, r) { if (r() < .5) { p.put('scaffale', 0, 0, 0, { sy: 1.15, sz: 1.1 }); for (const [x, y] of [[-.55, .84], [.55, .84], [.55, 1.22], [-.55, 1.53], [.55, 1.87]]) row(p, r, x - .35, x + .35, y, 0, .6); goods(p, r, .3, 2.66, 0); goods(p, r, -.55, 2.66, 0); } else for (const x of [-.6, .6]) { p.put('scaffale_ferro', x, 0, 0, { sx: 1.26, sy: 1.4, sz: 1.3 }); for (const y of [.26, 1.0, 1.72]) for (const q of [-.27, .27]) if (r() < .72) goods(p, r, x + q, y, 0); } },
  casse(p, r) { const k = ['cassa_legno', 'cassa_lunga', 'cassetta', 'cartone'], b = (x, y, z) => { const n = pick(r, k); p.put(n, x, y, z, { ry: (n === 'cassa_lunga' ? H : 0) + r() * .16 - .08, ...(n === 'cassa_legno' ? { s: .8, sy: 1.35 } : n === 'cassa_lunga' ? { s: .58, sy: 1.75 } : n === 'cassetta' ? { s: 1.25, sy: 1.5 } : { sx: 1.55, sz: 1.15, sy: 1.38 }) }); }; for (const x of [-.35, .35]) for (const z of [-.4, .4]) { b(x, 0, z); if (r() < .75) b(x, .47, z); if (r() < .3) b(x, .94, z); } },
  pallet(p, r) { for (let i = 0; i < 6; i++) p.box(.18, .03, 1.35, -.58 + i * .232, .145, 0, '#8a7458'); for (const z of [-.6, 0, .6]) p.box(1.35, .11, .1, 0, .07, z, '#5f4a34'); const k = r(); if (k < .4) for (const x of [-.36, .36]) for (const z of [-.36, .36]) p.put(pick(r, ['bidone', 'bidone_blu', 'bidone_ruggine']), x, .16, z, { ry: r() * 6, sy: .62 }); else if (k < .75) for (const x of [-.32, .32]) for (const z of [-.36, .36]) p.put('sacco', x, .16, z, { ry: r() * 6, sy: .8, s: 1.1 }); else for (const x of [-.34, .34]) for (const z of [-.4, 0, .4]) p.put('cassetta', x, .16, z, { s: 1.2, ry: r() * .1 }); },
  cucina(p, r) { p.put('cucina', -.68, 0, 0, { sx: 1.25, sy: 1.06, sz: 1.08 }); p.put('mobiletto', .35, 0, -.02, { sx: 1.1, sy: .78, sz: 1.08 }); p.put('pentola', -.75, .91, -.05, { s: .95 }); p.put('pentola', .1, .92, 0, { s: 1.1 }); p.put('brocca', .6, .92, .05, { ry: 2 }); if (r() < .5) p.put('secchio', .85, .92, -.05, { s: .8 }); },
  scrivania(p, r) { p.put('scrivania', 0, 0, 0, { sx: .85, sz: .84 }); p.put('tv', -.45, .79, -.05, { ry: .3 }); p.put(bot(r), .2, .79, .1); if (r() < .5) p.put('stereo', .45, .79, -.12, { s: .75, ry: -.2 }); },
  divano(p, r) { if (r() < .6) p.put('divano', 0, 0, 0, { sx: 1.14, sy: 1.15, sz: 1.1 }); else p.put('divano_chiaro', 0, 0, 0, { sx: 1.3, sy: 1.05, sz: 1.3 }); if (r() < .3) p.put(bot(r), .3, .5, .1, { rz: H }); },
  cuccetta(p, r) { for (const y of [0, .98]) { p.put('letto', 0, y, 0, { ry: H, sy: .76 }); p.rbox(1.86, .13, .8, .05, 0, y + .42, 0, '#8f8672'); p.rbox(1.1, .06, .84, .03, .32, y + .5, 0, pick(r, ['#3a4650', '#54382e'])); } },
  baule(p) { p.put('baule', 0, 0, 0, { s: 1.32 }); },
  trono(p) { p.rbox(1.4, .14, 1, .03, 0, .07, 0, '#4c443a'); p.put('trono', 0, .14, 0, { s: 1.42, sy: 1.12 }); for (const s of [-1, 1]) p.put('toro', s * .52, 1.05, .3, { s: .5 }); },
  tavolata(p, r, h) { p.put('tavolata', 0, 0, 0, { ry: H, s: .96, sx: .74, sy: 1.12 }); for (let x = -1.2; x < 1.25; x += .4) { if (r() < .55) h.mug(p, x, .81, r() * .3 - .15); else if (r() < .6) p.put(bot(r), x, .81, r() * .3 - .15, { ry: r() * 6 }); } p.put('calici', 0, .81, 0); },
};
/** Roba abbandonata negli angoli: non blocca il passaggio e fa sembrare il posto vissuto. */
export function clutter(p, r, venue, x, z) {
  const k = r(), a = r() * 6;
  if (k < .26) { p.put('sacco', x, 0, z, { ry: a, s: 1.1 }); if (r() < .6) p.put('sacco', x + .3, 0, z + .12, { ry: a + 2, s: .85 }); } else if (k < .42) p.put(venue === 'castello' ? 'secchio' : pick(r, ['bidone', 'bidone_blu', 'bidone_ruggine']), x, 0, z, { ry: a });
  else if (k < .54) p.put('secchio', x, 0, z, { ry: a }); else if (k < .66) p.put('sgabello', x, .24, z, { ry: a, rz: H }); else if (k < .78) { p.put('cartone', x, 0, z, { ry: a }); p.put('cartone', x + .05, .34, z, { ry: a + .4, s: .8 }); } else if (k < .86 && venue !== 'castello') p.put('cartello', x, 0, z, { ry: a, rx: r() < .4 ? 1.4 : 0 });
  else p.put('pendola', x, 0, z, { ry: Math.atan2(-Math.sign(p.cx), -Math.sign(p.cz)) });
  for (let i = 0; i < 3; i++) if (r() < .5) p.put(bot(r), x + (r() - .5) * 1.1, .04, z + (r() - .5) * 1.1, { rz: H, ry: r() * 6 });
  if (r() < .3) p.put('topo', x + r() * .6, 0, z + r() * .6, { ry: r() * 6, s: 1.6 });
}
export const LOOT = {
  registratore: (p) => p.put('cassa_soldi', 0, 0, 0, { s: .95 }), trofeo: (p) => p.put('toro', 0, 0, 0, { s: 1.05 }), estintore: (p) => p.put('estintore', 0, 0, 0, { s: .95 }),
  liquore: (p) => p.put('bottiglia3', 0, 0, 0, { s: 1.4 }), bottiglia: (p) => p.put('bottiglia0', 0, 0, 0, { s: 1.35 }),
  cassa: (p) => { p.put('cassetta', 0, 0, 0, { sx: 1.25, sy: 1.25, sz: 1.15 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p.put('bottiglia' + (i + j) % 2, -.21 + i * .14, .03, -.14 + j * .14, { ry: i * 2 + j, s: 1.1 }); },
};
