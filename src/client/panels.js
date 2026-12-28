import { QUALITY } from './gfx.js';
import { keysHtml, esc } from './ui.js';

const $ = (id) => document.getElementById(id), pc = (v) => `${Math.round(v * 100)}%`;
const P = { mic: '<path d="M12 2a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>', spk: '<path d="M3 9v6h4l6 5V4L7 9z"/>', on: '<path d="M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>', no: '<path d="M4 3l16 18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>' };
export const icon = (k, off) => `<svg class="gl" viewBox="0 0 24 24" aria-hidden="true">${P[k]}${off ? P.no : k === 'spk' ? P.on : ''}</svg>`;

/** Domanda di conferma. Risponde true o false; ESC vale come «no». */
export function ask({ title, text, yes, no = 'Resta', danger = true }) {
  const d = $('ask'); if (d.open) d.close('no');
  d.innerHTML = `<form method="dialog" class="sign"><h2>${title}</h2><p>${text}</p><div class="row"><button value="no" autofocus>${no}</button><button value="si" class="${danger ? 'danger' : 'yes'}">${yes}</button></div></form>`; d.returnValue = 'no'; d.showModal();
  return new Promise(ok => d.addEventListener('close', () => ok(d.returnValue === 'si'), { once: true }));
}

/** Impostazioni, scheda della voce e menu di pausa: le stesse parti servono nel menu e in partita. */
export class Panels {
  constructor(d) { this.d = d; this.tab = 'audio'; this.page = 'home'; this.html = ''; this.vuT = 0; }
  get crew() { const m = this.d.meta(); return !!m && m.code !== 'SOLO'; }
  tabs() { return [['audio', 'Audio'], ...(this.d.framed ? [] : [['voce', 'Voce']]), ['video', 'Grafica'], ['gioco', 'Gioco']]; }
  settings() {
    const { opt, snd, tune, voice, chat, framed } = this.d, line = (l, c, s = '') => `<div class="set"><span>${l}${s ? `<small>${s}</small>` : ''}</span>${c}</div>`;
    const sw = (id, on, l, s) => `<button class="set tap" role="switch" aria-checked="${on}" data-do="set" data-v="${id}"><span>${l}${s ? `<small>${s}</small>` : ''}</span><i class="sw"></i></button>`;
    const range = (id, l, v, a, b, st, s) => line(l, `<span class="rng"><input type="range" data-opt="${id}" min="${a}" max="${b}" step="${st}" value="${v}" aria-label="${l}"><output>${pc(v)}</output></span>`, s);
    const T = { audio: () => range('vol', 'Volume generale', snd.vol, 0, 1, .05) + range('mus', 'Musica', tune.vol, 0, 1, .05) + (framed ? '' : range('voci', 'Voci degli amici', chat.vol, 0, 2, .1)),
      voce: () => this.voice() + (voice.on ? `<button class="set tap" data-do="set" data-v="eco"><span>Riascoltati<small>${voice.mon ? 'Parla: ti senti per 5 secondi' : 'Senti come arriva la tua voce agli altri'}</small></span></button>` : '') + (voice.devs.length > 1 ? line('Quale microfono', `<select data-opt="dev" aria-label="Quale microfono">${voice.devs.map(m => `<option value="${esc(m.deviceId)}" ${m.deviceId === voice.dev ? 'selected' : ''}>${esc(m.label || 'Microfono')}</option>`).join('')}</select>`) : '')
        + (this.d.inp.mode === 'touch' ? '' : sw('ptt', voice.ptt, 'Tieni premuto T per parlare', 'Se è spento, il microfono resta sempre aperto')) + sw('voci', chat.on, 'Senti gli amici') + (chat.on ? chat.ids.map(id => range('pal:' + id, esc(this.d.nameOf(id)), chat.muted.has(id) ? 0 : chat.gain.get(id) ?? 1, 0, 2, .1)).join('') : '')
        + sw('words', voice.words, 'Magie a voce', 'Di\' «luce» o «spingi». Chrome le riconosce con un servizio di Google') + '<p class="soft">In partita ti sentono anche i mostri. La voce va diretta ai compagni e non viene registrata. Con le cuffie si evita l\'eco.</p>',
      video: () => line('Qualità', `<span class="seg q">${Object.keys(QUALITY).map(k => `<button data-do="set" data-v="q:${k}" aria-selected="${k === opt.q}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</span>`) + (framed || !document.documentElement.requestFullscreen ? '' : sw('full', !!document.fullscreenElement, 'Schermo intero')) + `<p class="soft">Se il gioco va a scatti, scegli Minima. La risoluzione si adatta da sola.</p><p class="soft">Scheda video: ${esc(this.d.gfx.card.name || 'sconosciuta')}${this.d.gfx.card.soft ? '. Il browser non la sta usando: attiva l\'accelerazione hardware nelle sue impostazioni' : ''}. Ora: ${Math.round(this.d.perf.fps) || '…'} immagini al secondo.</p>`,
      gioco: () => range('sens', 'Velocità dello sguardo', opt.sens, .3, 2.5, .1) + sw('calm', !opt.calm, 'Sbandate da sbornia', 'Spegnile se ti danno fastidio') };
    if (!T[this.tab]) this.tab = 'audio';
    return `<div class="tabs bar4">${this.tabs().map(([k, n]) => `<button data-do="set" data-v="tab:${k}" aria-selected="${this.tab === k}">${n}</button>`).join('')}</div><div class="sets">${T[this.tab]()}</div>${this.note ? `<p class="err" role="alert">${esc(this.note)}</p>` : ''}`;
  }
  /** Il pulsante del microfono, con il livello che si muove mentre parli. */
  voice() {
    const { voice, inp } = this.d, on = voice.on, sub = !on ? this.crew ? 'Accendilo per parlare con la squadra' : 'Provalo qui: la barra si muove quando parli' : voice.ptt ? 'Tieni premuto T per parlare' : this.crew ? 'La squadra ti sente' : 'Funziona se la barra si muove';
    return `<button class="mike" data-do="set" data-v="mic" aria-pressed="${on}">${icon('mic', !on)}<span><b>${on ? 'Microfono acceso' : 'Accendi il microfono'}</b><small>${sub}</small><i class="vu"><i data-vu="me"></i></i></span>${inp.mode === 'mouse' && this.crew ? '<kbd>M</kbd>' : ''}</button>`;
  }
  /** Tasto accanto a ogni orso: il mio accende il microfono, gli altri si zittiscono. */
  ear(id, me) {
    const { voice, chat, framed } = this.d; if (framed) return '';
    if (id === me) return `<button class="ear" data-do="set" data-v="mic" aria-pressed="${voice.on}" aria-label="${voice.on ? 'Spegni' : 'Accendi'} il tuo microfono">${icon('mic', !voice.on)}</button>`;
    const off = chat.muted.has(id), st = chat.state(id), on = chat.mics.has(id);
    return `${st ? `<small class="warn">${st}</small>` : ''}<button class="ear" data-do="set" data-v="zitto:${id}" aria-pressed="${on && !off}" aria-label="${off ? 'Riattiva' : 'Zittisci'} ${esc(this.d.nameOf(id))}" title="${off ? 'Non lo senti' : on ? 'Microfono acceso' : 'Microfono spento'}">${off ? icon('spk', true) : icon('mic', !on)}</button>`;
  }
  /** Barre e aloni di chi parla: si aggiornano senza ridisegnare il menu. */
  meters(dt) {
    if ((this.vuT -= dt) > 0) return; this.vuT = .05; const { voice, chat } = this.d;
    for (const e of document.querySelectorAll('[data-vu]')) e.style.width = `${Math.min(1, voice.vol * 1.3) * 100}%`;
    for (const e of document.querySelectorAll('[data-who]')) { const id = e.dataset.who; e.classList.toggle('parla', (id === this.d.me() ? voice.vol : chat.muted.has(id) ? 0 : chat.talk(id)) > .06); }
  }

  // ------------------------------------------------------------- pausa
  open() { this.page = 'home'; this.note = ''; this.html = ''; this.draw(); $('pause').querySelector('.pour')?.focus({ focusVisible: false }); }
  /** ESC: dalle pagine interne si torna alla prima, dalla prima si riprende a giocare. */
  back() { if (this.page === 'home') return false; this.go('home'); return true; }
  go(p) { this.page = p; this.note = ''; this.draw(true); }
  draw(turn) {
    const el = $('pause'), h = `<div class="sign">${this[this.page]()}</div>`; if (h === this.html) return; this.html = h;
    const a = document.activeElement, key = a?.dataset?.v, top = el.scrollTop; el.innerHTML = h; if (!turn && key) el.querySelector(`[data-v="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }); el.scrollTop = turn ? 0 : top;
    if (turn) el.querySelector('.pour, .danger, button')?.focus({ focusVisible: false });
  }
  head(t) { return `<div class="head"><button class="back" data-p="home" aria-label="Torna alla pausa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${t}</h2></div>`; }
  home() {
    const m = this.d.meta(), { framed, chat } = this.d;
    return `<h2>Pausa</h2><p class="soft">${this.crew ? 'La squadra continua a giocare, e i mostri pure.' : 'Il tempo è fermo.'}</p><button class="pour" data-p="resume">Riprendi</button>
      ${this.crew && !framed ? `<div class="crewbox">${this.voice()}<ul class="list">${m.players.filter(p => p.id !== this.d.me()).map(p => `<li data-who="${p.id}"><i class="dot" style="background:${this.d.colorOf(p.id)}"></i><span>${esc(p.name)}</span><span class="acts">${this.ear(p.id, this.d.me())}</span></li>`).join('')}</ul>${m.players.length < 4 ? `<p class="soft">Codice <b class="nm">${esc(m.code)}</b> <button class="link" data-p="invite">Copia l'invito</button></p>` : ''}</div>` : ''}
      <div class="menu"><button data-p="opzioni">Opzioni</button><button data-p="comandi">Comandi</button>${m.guide ? '<button data-p="skip">Salta questo passo</button>' : ''}<button data-p="esci">${m.guide ? 'Esci dalla guida' : 'Esci dalla partita'}</button></div>${this.note ? `<p class="err">${esc(this.note)}</p>` : ''}`;
  }
  opzioni() { return `${this.head('Opzioni')}${this.settings()}`; }
  comandi() { return `${this.head('Comandi')}${keysHtml(this.d.inp.mode)}`; }
  esci() {
    const m = this.d.meta(), boss = m.host === this.d.me(), solo = !this.crew;
    const why = m.guide ? 'Potrai rifarla quando vuoi da «Come si gioca».' : solo ? 'Perdi l\'incasso di questa notte. Livello, vestiti e obiettivi restano.' : boss ? 'Sei il capo: se esci, la partita finisce per tutta la squadra.' : `La squadra continua senza di te. Finché giocano puoi rientrare con il codice <b class="nm">${esc(m.code)}</b>.`;
    return `${this.head(m.guide ? 'Uscire dalla guida?' : 'Uscire dalla partita?')}<p>${why}</p><div class="menu"><button data-p="home">Resta</button>${boss && this.crew ? '<button data-p="lobby">Riporta tutti in lobby</button>' : ''}<button class="danger" data-p="leave">${m.guide ? 'Esci dalla guida' : 'Torna al menu'}</button></div>`;
  }
}
/** Scrive un esito sul pulsante e poi rimette la scritta di prima. */
export function flash(b, text) { if (!b.isConnected) return; const was = b.dataset.was ?? b.textContent; b.dataset.was = was; b.textContent = text; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = was; delete b.dataset.was; }, 1900); }
