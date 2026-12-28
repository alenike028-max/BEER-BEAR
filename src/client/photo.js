/** Foto di fine notte: gli orsi in posa davanti al furgone, dentro una targa smaltata. */
import * as THREE from 'three';
import * as K from '../shared/constants.js';
import { makeBear, makeMonster } from './characters.js';
import { makeGuest } from './patrons.js';
import { itemModel } from './props.js';
import { groundShadow } from './fx.js';
import { dispose } from './parts.js';

const W = 1600, H = 1200, BAND = 270, TOP = 34, BB = '"Bowlby One", Impact, sans-serif', BC = '600 SZpx "Barlow Condensed", "Arial Narrow", sans-serif';
const SPOTS = [[[0, 0]], [[-.85, 0], [.85, .05]], [[-1.65, .3], [0, -.1], [1.65, .3]], [[-2.4, .4], [-.82, -.05], [.82, 0], [2.4, .4]]];
/** Posa per premio: ognuno viene immortalato per quello che ha combinato. */
const POSE = { ko: 'pancia', furti: 'ciao', carichi: 'porta', sorsi: 'brinda', serviti: 'brinda', rotti: 'balla', cadute: 'giu', botte: 'giu', fuori: 'ciao', panciate: 'pancia' };
const FREE = ['ciao', 'balla', 'brinda', 'pancia'], LEN = { ciao: 2, balla: 4, pancia: 2.2 };

/** Titolo e riga sotto, in base a com'è finita. */
export function caption(r, players) {
  const n = (id) => players.find(p => p.id === id)?.name, sum = `${r.litres} litri e ${r.money} €`;
  if (r.mode) {
    const T = r.traitor, title = r.mode === 'traditore' ? (T && r.winners.includes(T.id) ? 'Vince il traditore' : 'Traditore battuto') : r.mode === 'duello' ? (r.winners.length && r.teams ? `Vincono i ${K.TEAMS[r.teams[0].s > r.teams[1].s ? 0 : 1][0]}` : 'Pareggio') : r.winners.length ? `Vince ${r.winners.map(n).filter(Boolean).join(' e ')}` : 'Tutti al tappeto';
    return [title, r.mode === 'traditore' && T ? `Il traditore era ${T.name}` : `${K.MODES[r.mode].name}, ${r.venue}`];
  }
  if (r.day) return [r.win ? 'Sfida superata' : 'Sfida fallita', `${r.venue}: ${sum}`];
  if (r.win && r.bossDown) return [`${K.BOSSES[r.boss].name} è a terra`, `Notte ${r.night}, ${r.venue}: ${sum}`];
  return [r.win ? `Notte ${r.night} superata` : r.why === 'morti' ? 'Tutti al tappeto' : 'È già mattina', `${r.win ? '' : `Notte ${r.night}, `}${r.venue}: ${sum}`];
}
/** Chi fa cosa. `take` cambia a ogni nuovo scatto; al primo contano i premi. */
export function cast(r, players, take = 0) {
  return players.slice(0, 4).map((p, i) => {
    const a = r.awards.find(a => a.id === p.id), lost = r.mode ? r.winners.length && !r.winners.includes(p.id) : !r.win;
    const pose = take ? FREE[(take + i * 3) % 4] : a && POSE[a.k] || (lost ? 'giu' : FREE[i % 4]);
    return { id: p.id, name: p.name, look: p.look, pose: lost && pose === 'balla' ? 'ciao' : pose, drunk: a?.k === 'sorsi' ? 70 : lost ? 45 : 8, line: a ? a.title : '' };
  });
}
export class Photo {
  constructor(o) { this.o = o; this.url = ''; this.blob = null; this.take = 0; this.job = null; }
  /** Prenota lo scatto: si fa dentro il prossimo fotogramma, quando la scena è a posto. */
  book(meta, foes) { this.clear(); this.take = 0; this.job = { r: meta.result, players: meta.players.map(p => ({ ...p })), foes, host: meta.host }; this.due = true; }
  again() { if (!this.job) return; this.take++; this.due = true; }
  clear() { if (this.url) URL.revokeObjectURL(this.url); this.url = ''; this.blob = null; this.job = null; this.due = false; this.canvas = null; }
  shoot({ lv, hide, low }) {
    this.due = false; const { renderer, scene, torch, resize, done } = this.o, { r, players, foes } = this.job, set = new THREE.Group(), l = cast(r, players, this.take), T = r.mode === 'duello' && r.teams && r.teams[1].s > r.teams[0].s ? lv.trucks[1] || lv.trucks[0] : lv.trucks[0], X = T.x, Z = T.z - 4.1;
    const was = hide.filter(Boolean).map(o => [o, o.visible]); was.forEach(([o]) => { o.visible = false; });
    l.forEach((c, i) => {
      const b = makeBear(c.look), down = c.pose === 'giu', [x, z] = SPOTS[l.length - 1][i], st = { t: 2 + i * 1.7, seed: i * 2.1, down, drunk: c.drunk, hold: c.pose === 'porta', heavy: c.pose === 'porta', mug: c.pose === 'brinda' };
      for (let k = 0; k < 40; k++) b.update(.04, { ...st, down: false, t: st.t + k * .04 }); if (down) for (let k = 0; k < 5; k++) b.update(.02, { ...st, t: st.t + 1.6 + k * .02 }); if (LEN[c.pose]) { b.play(c.pose); const n = Math.round(LEN[c.pose] * (.42 + i * .05) / .04); for (let k = 0; k < n; k++) b.update(.04, { ...st, t: st.t + 1.6 + k * .04 }); }
      if (c.pose === 'porta') { const m = itemModel('fusto'); m.position.set(0, .72, -.86); b.root.add(m); }
      b.root.position.set(X - x, 0, Z + z); b.root.rotation.y = down ? (i % 2 ? .35 : -.35) : x * -.1; if (down) b.root.rotation.z = i % 2 ? .2 : -.2; const s = groundShadow(1.9); s.position.set(X - x, .03, Z + z); set.add(b.root, s);
    });
    // chi ha rovinato la foto: un mostro o un cliente di stanotte, che spunta di lato
    const k = foes.length ? foes[this.take % foes.length] : 'procione', g = k.startsWith('+') ? makeGuest(k.slice(1)) : makeMonster(k), boss = !!K.BOSSES[k], side = this.take % 2 ? 1 : -1, still = { mv: 0, h: 1, w: 0, s: 1, d: 1, seen: 1, b: boss ? { a: '' } : undefined, st: boss && r.bossDown ? 1 : 0 };
    for (let i = 0; i < 30; i++) g.update(.04, still, 1 + i * .04); g.root.position.set(X + side * (l.length > 3 ? 3.75 : l.length > 2 ? 3.15 : boss ? 3 : 2.5), 0, Z + (boss ? 2.1 : 1.5)); g.root.rotation.set(0, side * .4, side * .1); set.add(g.root);
    const wide = l.length > 2, fill = new THREE.PointLight('#ffd9a0', 26, 16, 1.3), cam = new THREE.PerspectiveCamera(wide ? 49 : 40, W / (H - BAND), .1, 120); fill.position.set(X - 3, 3.4, Z - 4); set.add(fill); scene.add(set);
    cam.position.set(X + .5, 1.75, Z - (wide ? 5.1 : 5.2)); cam.lookAt(X, 1.32, Z + .4); torch.position.set(X + 1.2, 3.2, Z - 6.2); torch.target.position.set(X, 1, Z); torch.intensity = 42; torch.target.updateMatrixWorld();
    const q = low ? 1 : 1.5, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    try {
      renderer.setPixelRatio(1); renderer.setRenderTarget(null); renderer.setSize(W * q, (H - BAND) * q, false); renderer.render(scene, cam);
      x.imageSmoothingQuality = 'high'; x.drawImage(renderer.domElement, 0, 0, W, H - BAND);
    } finally { scene.remove(set); dispose(set); was.forEach(([o, v]) => { o.visible = v; }); resize(); }
    const v = new THREE.Vector3(), at = l.map((c, i) => { v.set(X - SPOTS[l.length - 1][i][0], 0, Z + SPOTS[l.length - 1][i][1] - .5).project(cam); return (v.x * .5 + .5) * W; });
    this.frame(x, r, players, l, at); this.canvas = c;
    c.toBlob((b) => { if (!b || !this.job) return; if (this.url) URL.revokeObjectURL(this.url); this.blob = b; this.url = URL.createObjectURL(b); done(); }, 'image/jpeg', .92);
  }
  frame(x, r, players, l, at) {
    const y = H - BAND, font = (s, f) => f === BB ? `${s}px ${BB}` : BC.replace('SZ', s), fit = (t, s, f, w) => { do x.font = font(s, f); while (x.measureText(t).width > w && (s -= 2) > 14); return s; };
    const g = x.createRadialGradient(W / 2, y * .5, y * .45, W / 2, y * .5, W * .62); g.addColorStop(0, 'rgba(4,16,20,0)'); g.addColorStop(1, 'rgba(4,16,20,.6)'); x.fillStyle = g; x.fillRect(0, 0, W, y);
    // targa: verde bottiglia, filo color schiuma
    x.fillStyle = '#0d3b33'; x.fillRect(0, y, W, BAND); x.fillStyle = '#fff3d6'; x.fillRect(0, y, W, 8);
    x.strokeStyle = '#07231e'; x.lineWidth = TOP; x.strokeRect(TOP / 2, TOP / 2, W - TOP, H - TOP); x.strokeStyle = '#fff3d6'; x.lineWidth = 8; x.beginPath(); x.roundRect(TOP, TOP, W - TOP * 2, H - TOP * 2, 26); x.stroke();
    const [title, sub] = caption(r, players); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#f6a81c'; fit(title, 82, BB, W - 560); x.fillText(title, 84, y + 118); x.fillStyle = '#fff3d6'; fit(sub, 46, BC, W - 560); x.fillText(sub, 86, y + 182);
    x.textAlign = 'right'; x.fillStyle = '#f6a81c'; x.font = font(50, BB); x.fillText('Beer', W - 84, y + 96); x.fillText('Bear', W - 84, y + 142); x.fillStyle = '#b9cfba'; x.font = font(32, BC); x.fillText(SOLO ? 'Orsi da trasloco' : location.host, W - 84, y + 190);
    // nomi sotto gli orsi, con il premio
    const gap = l.length > 1 ? Math.min(...at.slice(1).map((v, i) => Math.abs(v - at[i]))) : 460;
    x.textAlign = 'center'; l.forEach((c, i) => { const w = Math.min(440, gap - 10), s = fit(c.name, 44, BB, w - 50), nw = x.measureText(c.name).width; let lw = 0, ls = 32; if (c.line) { ls = fit(c.line, 32, BC, w - 50); lw = x.measureText(c.line).width; } const bw = Math.max(nw, lw) + 48, bh = c.line ? 98 : 64, cx = Math.max(TOP + 16 + bw / 2, Math.min(W - TOP - 16 - bw / 2, at[i])), by = y - bh - 14;
      x.fillStyle = 'rgba(7,35,30,.9)'; x.beginPath(); x.roundRect(cx - bw / 2, by, bw, bh, 14); x.fill(); x.fillStyle = '#fff3d6'; x.font = font(s, BB); x.fillText(c.name, cx, by + 46); if (c.line) { x.fillStyle = '#ffc75e'; x.font = font(ls, BC); x.fillText(c.line, cx, by + 82); } });
  }
  get file() { return new File([this.blob], 'beer-bear.jpg', { type: 'image/jpeg' }); }
  get canShare() { try { return !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } }
  async share() { try { await navigator.share({ files: [this.file], title: 'Beer Bear' }); return ''; } catch (e) { return e.name === 'AbortError' ? '' : 'Non riesco a mandarla da qui: scaricala e mandala dal telefono.'; } }
  async copy() { await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise((ok, no) => this.canvas.toBlob(b => b ? ok(b) : no(new Error('foto')), 'image/png')) })]); }
  save() { const a = document.createElement('a'); a.href = this.url; a.download = 'beer-bear.jpg'; document.body.append(a); a.click(); a.remove(); }
}
