import * as THREE from 'three';
import * as K from '../shared/constants.js';
import { esc } from './ui.js';
const $ = (id) => document.getElementById(id);
/** Il cerchio di fuoco della rissa: una parete di luce che si stringe attorno al ring. */
export class RingFx {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(255,60,30,0)'); l.addColorStop(.75, 'rgba(255,80,30,.45)'); l.addColorStop(1, 'rgba(255,190,80,1)'); g.fillStyle = l; g.fillRect(0, 0, 4, 64);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    this.root = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.root.visible = false; this.root.frustumCulled = false; this.r = 0; scene.add(this.root);
  }
  update(dt, t, r, A, fx) {
    this.root.visible = !!r && !!A; if (!this.root.visible) { this.r = 0; return; } this.r += (r - this.r) * (this.r ? Math.min(1, dt * 6) : 1);
    this.root.position.set(A.cx, .02, A.cz); this.root.scale.set(this.r, 1.5 + Math.sin(t * 5) * .12, this.r); this.root.material.opacity = .8 + Math.sin(t * 9) * .15;
    if (Math.random() < dt * 14) { const a = Math.random() * 6.28; fx.puff(A.cx + Math.sin(a) * this.r, .3, A.cz + Math.cos(a) * this.r, 1, '#ff9a3c', { size: .2, alpha: .7, up: 1.3, spread: .1, life: .7, grow: .2 }); }
  }
}
/** Pannello della votazione. Si costruisce una volta e poi si aggiornano solo tempo e voti. */
export class Vote {
  constructor(cast) { this.cast = cast; this.open = false; this.mine = undefined; $('vote').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b && !b.disabled) this.pick(b.dataset.id || null); }); }
  pick(id) { if (this.mine !== undefined) return; this.mine = id; this.cast(id); for (const b of $('vote').querySelectorAll('button')) { b.disabled = true; b.setAttribute('aria-pressed', (b.dataset.id || null) === id); } }
  key(c) { const n = /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1]; if (n === undefined) return; const b = $('vote').querySelectorAll('button')[n === '0' ? this.list.length : n - 1]; if (b && !b.disabled) this.pick(b.dataset.id || null); }
  show(vo, meta, myId, out, colorOf, keyboard) {
    if (!vo) { if (this.open) { this.open = false; $('vote').hidden = true; } return; }
    if (!this.open) {
      this.open = true; this.mine = undefined; const me = !out.includes(myId); this.list = meta.players.filter(p => p.id !== myId && !out.includes(p.id));
      $('vote').innerHTML = `<div class="sign"><h2>Chi è il traditore?</h2><p>${me ? 'Il gioco è fermo. Parlatene, poi votate: chi ha più voti esce. In parità non esce nessuno.' : 'Sei fuori: stavolta guardi e basta.'}</p>${me ? `<div class="ballot">${this.list.map((p, i) => `<button data-id="${esc(p.id)}"><i class="dot" style="background:${colorOf(p.id)}"></i><span>${esc(p.name)}</span>${keyboard ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('')}<button data-id=""><span>Nessuno</span>${keyboard ? '<kbd>0</kbd>' : ''}</button></div>` : ''}<p class="soft" id="votes"></p></div>`; $('vote').hidden = false;
    }
    const s = `${vo.d.length} voti su ${meta.players.length - out.length}, restano ${vo.t} secondi`; if ($('votes').textContent !== s) $('votes').textContent = s;
  }
}
export const ROLE = {
  traditore: ['Sei il traditore', 'Fai fallire la notte senza farti scoprire. Vinci se il tempo scade, o se gli altri finiscono al tappeto.', 'Sabota (G): vicino al furgone sparisce un pezzo caricato, altrove scatta un guaio che sembra un caso.'],
  onesto: ['Sei un orso onesto', 'Riempite il furgone e partite. Ma uno di voi lavora contro.', 'Tieni d\'occhio chi sta da solo e gli incassi che calano. Due volte si vota.'],
};
export const roleHtml = (r) => `<div class="role ${r}"><h2>${ROLE[r][0]}</h2><p>${ROLE[r][1]}</p><p class="do">${ROLE[r][2]}</p></div>`;
