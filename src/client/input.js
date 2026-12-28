/**
 * Telefono e controller. Tutto passa dagli stessi codici della tastiera (`press`/`release`), più una leva analogica e lo sguardo.
 * `mode` è l'ultimo comando usato: 'mouse', 'touch' o 'pad'. Decide quali tasti mostrare nei suggerimenti.
 */
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Nome di ogni tasto nei tre modi. */
const LABEL = {
  touch: { E: 'Prendi', Clic: 'Panciata', R: 'Usa', Q: 'Bevi', C: 'Piano', F: 'Fiuta', H: 'Clacson', G: 'Sabota', V: 'Segnala', 1: 'Luce', 2: 'Spingi', 4: 'Balla', Tab: 'tocca la mappa' },
  pad: { E: 'A', Clic: 'RT', R: 'X', Q: 'Y', C: 'B', F: 'croce su', H: 'R3', G: 'L3', V: 'croce giù', 1: 'LB', 2: 'RB', 4: 'croce destra', Tab: 'Select' },
};
export const KEYS = {
  mouse: [['W A S D', 'cammina'], ['Mouse', 'guarda attorno'], ['Shift', 'corri, ma fai rumore'], ['C', 'punta di zampe, in silenzio'], ['E', 'prendi o posa'], ['Clic', 'lancia; a zampe vuote, panciata'], ['Q', 'bevi: cura, ma ubriaca'], ['R', 'usa: spruzza, agita la birra, sali sul carrello'], ['F', 'fiuta la strada per il furgone'], ['Tab', 'mappa grande'], ['V', 'segnala un punto alla squadra'], ['1  2', 'magie: Luce e Spingi'], ['3 4 5 6', 'saluta, balla, brinda, tamburella'], ['M', 'accendi o spegni il microfono'], ['T', 'tieni premuto per parlare, se lo scegli nelle Opzioni'], ['Esc', 'pausa; nei menu, torna indietro'], ['H', 'clacson: si parte, a quota raggiunta'], ['G', 'sabota, solo se sei il traditore']],
  touch: [['Pollice sinistro', 'cammina; spingi fino al bordo per correre'], ['Pollice destro', 'trascina per guardare attorno'], ['Tasti a destra', 'prendi, lancia, usa e bevi: il nome cambia con quello che hai davanti'], ['Piano', 'punta di zampe, in silenzio'], ['Luce, Spingi', 'magie'], ['Fiuta', 'mostra la strada per il furgone'], ['Balla', 'salva dal Buttafuori e dall\'onda del DJ'], ['Mappa', 'toccala per ingrandirla'], ['Clacson', 'si parte, a quota raggiunta'], ['Sabota', 'compare solo se sei il traditore']],
  pad: [['Leva sinistra', 'cammina'], ['Leva destra', 'guarda attorno'], ['LT', 'corri, ma fai rumore'], ['B', 'tieni premuto: punta di zampe'], ['A', 'prendi o posa'], ['RT', 'lancia; a zampe vuote, panciata'], ['Y', 'bevi: cura, ma ubriaca'], ['X', 'usa: spruzza, agita la birra, sali sul carrello'], ['LB  RB', 'magie: Luce e Spingi'], ['Croce su', 'fiuta la strada per il furgone'], ['Croce giù', 'segnala un punto alla squadra'], ['Croce destra', 'balla'], ['Croce sinistra', 'saluta'], ['Select', 'mappa grande'], ['R3', 'clacson: si parte, a quota raggiunta'], ['L3', 'sabota, solo se sei il traditore'], ['Start', 'pausa']],
};
const PAD = { 0: 'KeyE', 1: 'KeyC', 2: 'KeyR', 3: 'KeyQ', 4: 'Digit1', 5: 'Digit2', 6: 'ShiftLeft', 7: 'Fire', 8: 'Tab', 9: 'KeyP', 10: 'KeyG', 11: 'KeyH', 12: 'KeyF', 13: 'KeyV', 14: 'Digit3', 15: 'Digit4' };
const REST = { E: '', Clic: 'Panciata', R: '', Q: '' };

export class Input {
  /** h: {press(code), release(code), look(dx, dy), playing(), paused(), sens()} */
  constructor(h) {
    this.h = h; this.mode = matchMedia('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'mouse'; this.move = { f: 0, s: 0 }; this.was = []; this.acts = {}; this.navT = 0; this.stick = null; this.eye = null; this.show();
    addEventListener('pointerdown', (e) => this.set(e.pointerType === 'touch' ? 'touch' : 'mouse'), true); addEventListener('keydown', () => this.set('mouse'), true);
    const pad = $('touch'), opt = { passive: false };
    pad.addEventListener('touchstart', (e) => e.preventDefault(), opt); // niente finti clic del mouse dopo il tocco
    pad.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return; pad.setPointerCapture?.(e.pointerId);
      if (e.clientX < innerWidth * .42) { if (this.stick) return; this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stick').style.cssText = `left:${e.clientX}px;top:${e.clientY}px`; $('stick').classList.add('on'); this.lever(e); } else if (!this.eye) this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    pad.addEventListener('pointermove', (e) => {
      if (this.stick?.id === e.pointerId) this.lever(e);
      else if (this.eye?.id === e.pointerId) { h.look((e.clientX - this.eye.x) * .0062 * h.sens(), (e.clientY - this.eye.y) * .0062 * h.sens()); this.eye.x = e.clientX; this.eye.y = e.clientY; }
    });
    const up = (e) => { if (this.stick?.id === e.pointerId) this.drop(); if (this.eye?.id === e.pointerId) this.eye = null; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up);
    for (const b of document.querySelectorAll('[data-key]')) {
      const c = b.dataset.key, hold = 'hold' in b.dataset; let on = false;
      b.addEventListener('touchstart', (e) => e.preventDefault(), opt);
      b.addEventListener('pointerdown', (e) => {
        if (this.mode !== 'touch') return; e.preventDefault(); e.stopPropagation();
        if (hold) { on = !b.classList.contains('down'); b.classList.toggle('down', on); return void (on ? h.press(c) : h.release(c)); }
        b.setPointerCapture?.(e.pointerId); b.classList.add('down'); on = true; h.press(c);
      });
      if (!hold) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (!on) return; on = false; b.classList.remove('down'); h.release(c); });
    }
  }
  set(m) { if (this.mode === m) return; this.mode = m; this.reset(); this.show(); this.h.changed?.(); }
  show() { document.documentElement.dataset.input = this.mode; }
  lever(e) {
    const R = 52, dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, d = Math.hypot(dx, dy), k = Math.min(1, d / R); $('knob').style.translate = `${dx / (d || 1) * k * R}px ${dy / (d || 1) * k * R}px`;
    const m = k < .16 ? 0 : k; this.move = { f: -dy / (d || 1) * m, s: dx / (d || 1) * m }; const run = d > R * 1.25; $('stick').classList.toggle('run', run); if (run !== this.run) { this.run = run; run ? this.h.press('ShiftLeft') : this.h.release('ShiftLeft'); }
  }
  drop() { this.stick = null; this.move = { f: 0, s: 0 }; $('stick').classList.remove('on', 'run'); $('stick').style.cssText = ''; $('knob').style.translate = ''; if (this.run) this.h.release('ShiftLeft'); this.run = false; }
  /** Lascia tutto: serve in pausa, a fine notte e quando si cambia comando. */
  reset() { this.drop(); this.eye = null; for (const b of document.querySelectorAll('[data-key].down')) { b.classList.remove('down'); this.h.release(b.dataset.key); } }
  /** Riscrive i tasti nominati in una frase, per esempio "Balla (4)". */
  hint(s) {
    const L = LABEL[this.mode]; if (!L) return s;
    return s.replace(/([^\s<>"]{1,24}) \((E|Q|R|C|F|H|G|V|1|2|4|Tab|clic)\)/g, (_, w, k) => { const l = L[k === 'clic' ? 'Clic' : k]; return w.toLowerCase().endsWith(l.toLowerCase()) ? w : `${w} (${l})`; }).replace('Clicca per', `${this.mode === 'pad' ? 'Premi RT' : 'Tocca Panciata'} per`);
  }
  kbd(k) { return LABEL[this.mode]?.[k] || k; }
  /** Sul telefono i verbi del momento finiscono sui tasti grandi, non sotto il mirino. */
  verbs(acts, ghost) {
    if (this.mode !== 'touch') return; const key = JSON.stringify([acts, ghost]); if (key === this.vk) return; this.vk = key;
    for (const k in REST) { const b = $('t-' + k), v = ghost ? (k === 'Clic' ? 'BOO' : '') : acts[k] ?? REST[k], w = v ? v.replace(/ \(.*| per le mance|, sta per.*/g, '') : ''; b.textContent = w ? w[0].toUpperCase() + w.slice(1) : { E: 'Prendi', R: 'Usa', Q: 'Bevi' }[k]; b.classList.toggle('off', !w); }
  }
  rumble(k = .6) {
    if (this.mode === 'touch') navigator.vibrate?.(60 * k); else if (this.mode === 'pad') this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 180, strongMagnitude: k, weakMagnitude: k })?.catch?.(() => {});
  }
  /** Da chiamare a ogni fotogramma: legge il controller. */
  poll(dt) {
    const p = this.pad = [...(navigator.getGamepads?.() || [])].find(g => g?.connected && g.mapping === 'standard') || [...(navigator.getGamepads?.() || [])].find(g => g?.connected); if (!p) { if (this.was.length) { this.freeze(); this.was = []; } return; }
    const ax = (i) => { const v = p.axes[i] || 0, a = Math.abs(v); return a < .16 ? 0 : Math.sign(v) * (a - .16) / .84; }, down = p.buttons.map(b => b.pressed || b.value > .4), any = down.some((d, i) => d && !this.was[i]) || Math.abs(ax(0)) + Math.abs(ax(1)) + Math.abs(ax(2)) + Math.abs(ax(3)) > .35;
    if (any) this.set('pad'); if (this.mode !== 'pad') { this.was = down; return; }
    const live = this.h.playing() && !this.h.paused();
    if (live) {
      this.move = { f: -ax(1), s: ax(0) }; const c = (v) => v * Math.abs(v) * .5 + v * .5; if (ax(2) || ax(3)) this.h.look(c(ax(2)) * 3.1 * dt * this.h.sens(), c(ax(3)) * 2.1 * dt * this.h.sens());
    } else { this.move = { f: 0, s: 0 }; this.menu(dt, down, ax(1), ax(0)); }
    for (let i = 0; i < down.length; i++) { const c = PAD[i]; if (!c || down[i] === !!this.was[i]) continue; if (!down[i]) this.h.release(c); else if (live || (c === 'KeyP' && this.h.playing())) this.h.press(c); }
    this.was = down;
  }
  freeze() { for (const i in PAD) if (this.was[i]) this.h.release(PAD[i]); this.move = { f: 0, s: 0 }; }
  /** Nei menu: croce o leva per spostarsi, A per scegliere, B per tornare. */
  menu(dt, down, y, x) {
    const hit = (i) => down[i] && !this.was[i], root = document.querySelector('dialog[open]') || (this.h.voting?.() ? $('vote') : this.h.playing() ? $('pause') : $('ui')), l = [...root.querySelectorAll('button:not(:disabled), input, select')].filter(e => e.offsetParent), cur = document.activeElement, i = l.indexOf(cur);
    if (!l.length) return; if (hit(0)) { if (i < 0) l.find(e => e.classList.contains('pour'))?.focus({ focusVisible: true }); else cur.click(); return; }
    if (hit(1)) { const d = document.querySelector('dialog[open]'); return void (d ? d.close('no') : this.h.back?.()); }
    const dy = down[13] || y > .5 ? 1 : down[12] || y < -.5 ? -1 : 0, dx = down[15] || x > .5 ? 1 : down[14] || x < -.5 ? -1 : 0; if (!dy && !dx) { this.navT = 0; return; } if ((this.navT -= dt) > 0) return; this.navT = this.navT < -.2 || !this.rep ? .38 : .16; this.rep = true; setTimeout(() => { this.rep = false; }, 600);
    if (i >= 0 && dx && cur.type === 'range') { dx > 0 ? cur.stepUp() : cur.stepDown(); cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (i < 0) return void (l.find(e => e.classList.contains('pour')) || l[0]).focus({ focusVisible: true });
    const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bd = 1e9;
    for (const e of l) { if (e === cur) continue; const q = e.getBoundingClientRect(), a = q.left + q.width / 2 - cx, b = q.top + q.height / 2 - cy, along = dy ? b * dy : a * dx, gx = Math.max(0, q.left - r.right, r.left - q.right), gy = Math.max(0, q.top - r.bottom, r.top - q.bottom), side = dy ? gx : gy; if (along < 4 || (dy ? gy <= 0 && Math.abs(b) < r.height * .6 : gx <= 0 && Math.abs(a) < 6)) continue; const d = along + side * 3; if (d < bd) { bd = d; best = e; } }
    if (best) { best.focus({ focusVisible: true }); best.scrollIntoView({ block: 'nearest' }); }
  }
}
