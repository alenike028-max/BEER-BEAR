import { BREWS } from '../shared/brews.js';
import { EVENTS } from '../shared/chaos.js';
import * as K from '../shared/constants.js';
import { PARTS, EMOTES, xpFor, unlocked, find, VAN } from '../shared/looks.js';
import { GOALS } from '../shared/goals.js';
import { me, api, store } from './account.js';
import { KEYS } from './input.js';
import { daily, dayName } from '../shared/daily.js';
import { flash } from './panels.js';

const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const FOES = {
  mastro: ['Mastro Birraio', 'Cieco, ma sente passi, botte e voci. Colpisce col martello o ti solleva per il collo.', 'Stai fermo o vai in punta di zampe (C).'],
  gnomo: ['Gnomo della Spina', 'Si muove solo quando nessuno lo guarda, e corre. Se ti raggiunge, ti salta in faccia.', 'Fissalo e indietreggia. Abbaglialo con Luce (1).'],
  procione: ['Procione Sbronzo', 'Non morde: ruba il bottino lasciato a terra e se lo porta nella tana.', 'Dagli una panciata (clic) e molla tutto.'],
  mimo: ['Barile Mordace', 'Sembra un fusto di birra, ma ogni tanto trema e sulla mappa non c\'è. Se lo tocchi, ti ingoia.', 'Panciata da lontano: sputa un premio e scappa.'],
  re: ['Re della Spina', 'Lancia barili, carica a testa bassa e spara un getto di birra che ti insegue.', 'Dal getto riparati dietro un pilastro. Se la sua carica finisce contro un muro, è stordito: colpiscilo.'],
  capitano: ['Capitan Sbornia', 'Lancia barili, carica e fa roteare l\'ancora: il cerchio rosso a terra dice fin dove arriva.', 'Esci dal cerchio, poi torna sotto. Una birra agitata (R) gli fa molto male.'],
  dj: ['DJ Doppio Malto', 'Lancia casse, carica e fa partire un\'onda sonora che stende tutta la pista.', 'Quando alza le braccia balla (4): l\'onda risparmia chi balla. O mettiti dietro un pilastro.'],
  buttafuori: ['Il Buttafuori', 'Se ti prende, ti trascina fino alla porta e ti butta in cortile. Quello che portavi resta lì.', 'Balla (4): scambia chi balla per un cliente. O spruzzalo.'],
};
const DEV = { mouse: 'Tastiera e mouse', touch: 'Telefono', pad: 'Controller' };
export const keysHtml = (mode) => `<dl class="keys">${KEYS[mode].map(([a, b]) => `<dt><kbd>${a}</kbd></dt><dd>${b}</dd>`).join('')}</dl>`;
export const foeHtml = (k, img, tag = 'h3') => { const [n, a, b] = FOES[k]; return `<div class="foe">${img ? `<img src="${img}" alt="">` : '<span class="ph"></span>'}<div><${tag}>${n}</${tag}><p>${a}</p><p class="do">${b}</p></div></div>`; };

const ACC = SOLO ? [] : [['classifica', 'Classifica']], TABS = [['gioca', 'Gioca'], ...(SOLO ? [] : [['amici', 'Amici']]), ['guardaroba', 'Guardaroba'], ['obiettivi', 'Obiettivi'], ...ACC, ['guida', 'Come si gioca'], ['opzioni', 'Opzioni']];
const PART = { fur: 'Pelo', suit: 'Salopette', hat: 'Cappello', face: 'Muso', belly: 'Pancia', paint: 'Colore', deco: 'Adesivi', roof: 'Tetto', horn: 'Clacson' };

const HEAD = '<circle cx="6" cy="7" r="4"/><circle cx="20" cy="7" r="4"/><circle cx="13" cy="14" r="10"/><ellipse class="mz" cx="13" cy="18" rx="4.6" ry="3.6"/>';
const heads = (n) => `<svg class="ic" viewBox="0 0 48 40" aria-hidden="true">${(n === 1 ? [[7.5, 2, 1.3]] : [[0, 3, .85], [26, 3, .85], [9.5, 9, 1.12]]).map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${HEAD}</g>`).join('')}</svg>`;
const KEY = '<svg class="ic" viewBox="0 0 48 40" aria-hidden="true"><path d="M5 9h38v7a4.5 4.5 0 0 0 0 9v7H5v-7a4.5 4.5 0 0 0 0-9z"/><path class="mz" d="M15 17h18v2.6H15zM15 22.5h12v2.6H15z"/></svg>'; // un biglietto
const SIGN = '<svg class="ic" viewBox="0 0 48 40" aria-hidden="true"><path d="M4 4h32l9 8.500-9 8.500H4zM18 21h6v17h-6z"/><path class="mz" d="M10 10.500h22v4H10z"/></svg>';
const CAL = '<svg class="ic" viewBox="0 0 48 40" aria-hidden="true"><path d="M7 6h34a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM12 1h5v8h-5zM31 1h5v8h-5z"/><path class="mz" d="M9 14h30v19H9z"/><path d="m24 15.500 2.600 5.300 5.800.8-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.200-4.100 5.800-.8z"/></svg>', pts = (n) => `${Math.round(n).toLocaleString('it-IT')} punti`;
/** Menu: disegna le schermate e chiama `h` per le azioni. */
export class UI {
  constructor(h) {
    this.h = h; this.view = 'gioca'; this.part = 'fur'; this.form = 'login'; this.err = ''; this.img = {}; this.busy = false; this.note = '';
    $('ui').addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) this.act(b.dataset.do, b.dataset.v, b); });
    $('ui').addEventListener('submit', (e) => { e.preventDefault(); this.submit(e.target.id, new FormData(e.target)); });
    $('ui').addEventListener('input', (e) => { if (e.target.id === 'nm') me.setName(e.target.value.trim()); if (e.target.dataset.opt) { h.option(e.target.dataset.opt, e.target.value); const o = e.target.nextElementSibling; if (o?.tagName === 'OUTPUT') o.value = `${Math.round(e.target.value * 100)}%`; } });
  }
  go(v) { this.view = v; this.err = ''; this.off = null; const S = this.h.social; S.err = S.said = ''; if (v === 'amici') S.ping(); this.recovery = null; this.draw(); if (v === 'classifica') { this.loadTop(); this.loadDay().then(() => this.draw()); } if (v === 'gioca') { this.loadRooms(); this.loadDay().then(() => { if (this.view === 'gioca') this.draw(); }); } }
  async act(a, v, b) {
    const h = this.h; h.click();
    if (a === 'go') return this.go(v);
    if (a === 'garage') { this.part = v; return this.draw(); }
    if (a === 'part') { this.part = v; return this.draw(); }
    if (a === 'wear') { me.setLook({ ...me.look, [this.part]: v }); h.dress(); if (this.part === 'horn') h.honk(v); return this.draw(); }
    if (a === 'equip') { const g = GOALS.find(o => o.id === v); me.setLook({ ...me.look, [g.part]: g.item }); h.dress(); return this.draw(); }
    if (a === 'bigpic') { const d = $('bigpic'); d.querySelector('img').src = h.state().photo.url; return d.showModal(); }
    if (a === 'copypic') { try { await h.copyPic(); flash(b, 'Copiata'); } catch { this.picErr = 'Qui la copia non è permessa: scarica la foto.'; this.draw(); } return; }
    if (a === 'sharepic') { this.picErr = await h.share(); return this.picErr && this.draw(); }
    if (a === 'snap') { this.picErr = ''; return h.snap(); }
    if (a === 'savepic') { h.savePic(); return flash(b, 'Scaricata'); }
    if (a === 'accept') return h.social.call('add', v);
    if (a === 'invite') return h.social.call('invite', v, { code: h.state()?.code });
    if (a === 'stay') { h.hum(); return this.go('gioca'); }
    if (a === 'unfriend') { if (this.off !== v && b.dataset.ask) { this.off = v; return this.draw(); } this.off = null; return h.social.call('remove', v); }
    if (a === 'form') { this.form = v; this.err = ''; return this.draw(); }
    if (a === 'rooms') return this.loadRooms();
    if (a === 'top') { this.topTab = v; return this.draw(); }
    if (a === 'auth') { this.form = v; return this.go('account'); }
    if (a === 'peek') { const i = $('pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Nascondi' : 'Mostra'; b.setAttribute('aria-pressed', on); return i.focus(); }
    if (a === 'keepcode') { try { await navigator.clipboard.writeText(this.recovery); flash(b, 'Copiato'); } catch { b.textContent = 'Selezionalo e copialo a mano'; } return; }
    if (a === 'logout') { try { await api('logout', {}); me.user = null; this.form = 'login'; h.dress(); h.signed(); } catch (e) { this.err = e.message; } return this.draw(); }
    if (a === 'copy') { if (await h.copyInvite(v)) return flash(b, 'Copiato'); this.err = `${location.origin}${location.pathname}?squadra=${v}`; return this.draw(); }
    if (a === 'enter') { this.busy = true; this.err = ''; this.draw(); await h.enter(v, b.dataset.code); this.busy = false; return this.draw(); }
    h[a]?.(v);
  }
  async submit(id, f) {
    if (id === 'join') { const c = String(f.get('code')).trim().toUpperCase(); if (c.length !== 4) { this.err = 'Il codice ha 4 lettere.'; return this.draw(); } this.busy = true; this.err = ''; this.draw(); await this.h.enter('join', c); this.busy = false; return this.draw(); }
    if (id === 'addfriend') { const n = String(f.get('name')).trim(); if (n && await this.h.social.call('add', n)) { $('fn').value = ''; } return; }
    const o = Object.fromEntries(f); this.keep = o.name;
    if (id === 'delete' && !this.sure) { this.sure = true; this.err = 'Premi di nuovo per cancellare davvero account e progressi. Non si torna indietro.'; return this.draw(o.password); }
    this.busy = true; this.err = ''; this.draw(); try { const r = await api(id, { ...o, ...(id === 'signup' ? { look: me.look, goals: me.goals } : {}) }); me.user = id === 'delete' ? null : r.user; this.recovery = r.recovery || null; this.h.dress(); this.h.signed(); if (id === 'login') { this.busy = false; return this.go('gioca'); } } catch (e) { this.err = e.message; } this.busy = this.sure = false; this.draw(o.password);
  }
  /** Sfida di oggi: data e classifica dal server, oppure solo la data se si gioca senza rete. */
  async loadDay() { let d = null; if (me.cfg.accounts) try { d = await api('day'); } catch { /* si gioca lo stesso, senza classifica */ } this.day = d || { day: daily().day, top: null, mine: null }; return this.day.day; }
  async loadTop() { try { this.top = (await api('top')).top; } catch (e) { this.err = e.message; } this.draw(); }
  async loadRooms() { if (me.cfg.mode !== 'p2p' || this.h.state()) return; try { this.rooms = (await api('rooms')).rooms; } catch { this.rooms = []; } if (this.view === 'gioca') this.draw(); }

  /** Ridisegna solo ciò che è cambiato: chi sta usando il menu non perde posizione, tasto scelto o testo scritto. */
  draw(keepPw) {
    $('ui').dataset.view = this.view; const s = this.h.state(), el = $('panel'), v = this.view; $('ui').hidden = s?.phase === 'playing'; if ($('ui').hidden) return void (this.seen = '');
    const a = document.activeElement, own = $('ui').contains(a), fid = own && a.id, key = own && !fid && a.dataset.do ? `[data-do="${a.dataset.do}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '', val = a?.tagName === 'INPUT' ? a.value : null, scr = el.scrollTop, lobby = !!s, xp0 = xpFor(me.level), xp1 = xpFor(me.level + 1), page = `${v}/${s?.phase || ''}/${this.form}/${this.recovery ? 1 : 0}`, turned = page !== this.seen; this.seen = page;
    const put = (n, h) => { if (n._h === h) return; n._h = h; n.innerHTML = h; };
    put($('top'), `<button class="mark" ${v === 'gioca' && !lobby ? 'hidden' : ''} data-do="go" data-v="gioca" aria-label="Beer Bear, torna a Gioca">Beer<br>Bear</button><nav>${(lobby ? TABS.filter(t => t[0] !== 'classifica') : TABS).map(([k, n]) => `<button data-do="go" data-v="${k}" aria-selected="${v === k}">${k === 'amici' ? `<span id="t-amici">${n}</span>` : lobby && k === 'gioca' ? s.solo ? 'Partita' : 'Squadra' : n}</button>`).join('')}</nav>
      <div id="who"><span class="lv" title="Livello ${me.level}" aria-label="Livello ${me.level}">${me.level}</span>${me.user ? `<button data-do="go" data-v="account">${esc(me.user.name)}</button>` : me.cfg.accounts && !lobby ? '<button data-do="auth" data-v="login">Accedi</button><button class="new" data-do="auth" data-v="signup">Crea account</button>' : `<span>${esc(me.name)}</span>`}</div>`);
    this.dot(); const h = v === 'gioca' && s ? this[(s.day ? 'day' : '') + (s.phase === 'lobby' ? s.day ? 'Lobby' : 'lobby' : s.day ? 'After' : 'after')](s) : (this[v] || this.gioca).call(this, { s, xp0, xp1 }); put(el, v === 'gioca' && !s ? h : `<div class="sign">${h}</div>`);
    put($('dock'), s && v === 'gioca' ? EMOTES.map(e => `<button data-do="emote" data-v="${e.id}">${e.name}</button>`).join('') : !s && (v === 'gioca' || v === 'guardaroba') ? this.plate({ xp0, xp1 }) : '');
    if (keepPw) { const i = el.querySelector('[name=password]'); if (i) i.value = keepPw; }
    if (own && document.activeElement !== a) { const n = fid && fid !== 'panel' ? $(fid) : key ? $('ui').querySelector(key) : null; if (n && fid && val !== null) n.value = val; n?.focus({ preventScroll: true }); }
    el.scrollTop = turned ? 0 : scr; if (turned && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.firstElementChild?.animate([{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
  /** Pallino sulle richieste di amicizia in attesa. */
  dot() { const t = $('t-amici'), n = this.h.social.badge; if (t) t.innerHTML = `Amici${n ? ` <i class="badge" aria-label="${n === 1 ? '1 richiesta' : `${n} richieste`}">${n}</i>` : ''}`; }
/** Si arriva qui con «Esci dal gioco»: un sito non può chiudere da solo la scheda. */
  addio() { return `<h2>Alla prossima bevuta</h2><p>Microfono e musica sono spenti. Puoi chiudere questa scheda.</p><button class="pour" data-do="stay">Torna a giocare</button>`; }

  gioca() {
    const on = me.cfg.mode !== 'off', dis = this.busy ? 'disabled' : '', pick = (v, cls, ic, t, d) => `<button class="pick ${cls}" data-do="enter" data-v="${v}" ${dis}>${heads(ic)}<span><b>${t}</b><small>${d}</small></span></button>`;
    const nuovo = !store.get('guidato') && !me.xp;
    return `<h1 class="hero ${nuovo ? 'one' : ''}">Beer <br>Bear</h1><div class="play">
      ${nuovo ? `<button class="pick pour" data-do="enter" data-v="guidata" ${dis}>${SIGN}<span><b>Prima notte guidata</b><small>Impari giocando, in pochi minuti</small></span></button>` : ''}${pick('solo', nuovo ? '' : 'pour', 1, 'Gioca da solo', 'Si parte subito')}
      ${this.day ? `<button class="pick" data-do="enter" data-v="day" ${dis}>${CAL}<span><b>Sfida del giorno</b><small>${this.dayLine()}</small></span></button>` : ''}
      ${on ? `${pick('create', '', 3, 'Crea una squadra', 'Fino a 4 orsi, con un codice da mandare')}
      <form id="join" class="pick">${KEY}<span><label for="code"><b>Entra con un codice</b></label><span class="row"><input type="text" id="code" name="code" maxlength="4" autocomplete="off" spellcheck="false" placeholder="4 lettere" value="${esc(this.h.invite || '')}"><button class="fix" ${dis}>Entra</button></span></span></form>` : SOLO ? '' : '<p class="soft">Il gioco in squadra per ora non è disponibile.</p>'}
      <p class="${this.busy ? 'soft' : 'err'}" role="status">${this.busy ? 'Collegamento in corso' : esc(this.err)}</p></div>
      ${on ? `<div class="open"><h3>Squadre aperte</h3>${this.rooms?.length ? `<ul class="list">${this.rooms.map(r => `<li><span>${esc(r.host)}, notte ${r.night}</span><span class="soft">${r.players} su 4</span><button data-do="enter" data-v="join" data-code="${esc(r.code)}" ${dis}>Entra</button></li>`).join('')}</ul>` : '<p class="soft">Nessuna in questo momento.</p>'}<button class="link" data-do="rooms">Aggiorna</button></div>` : ''}${this.h.framed ? '' : '<button class="link exit" data-do="bye">Esci dal gioco</button>'}`;
  }
  dayLine() { const b = this.day.mine?.score || me.dayBest(this.day.day); return b ? `${dayName(this.day.day)}, il tuo record è ${pts(b)}` : `${dayName(this.day.day)}, stesso locale per tutti`; }
  dayTop(d = this.day) {
    if (!me.cfg.accounts) return ''; if (!d?.top) return '<p class="soft">Classifica di oggi non disponibile.</p>'; const me1 = me.user?.name;
    return d.top.length ? `<ol class="list ranks">${d.top.map((t, i) => `<li ${t.name === me1 ? 'class="me"' : ''}><b>${i + 1}</b><span>${esc(t.name)}</span><span>${pts(t.score)}</span></li>`).join('')}</ol>${d.mine && d.mine.rank > d.top.length ? `<p>Sei al posto ${d.mine.rank} con ${pts(d.mine.score)}.</p>` : ''}` : '<p>Oggi non ha ancora vinto nessuno. Il primo posto è libero.</p>';
  }
  dayLobby(s) {
    return `<h2>Sfida del ${dayName(s.day)}</h2><p>Stesso locale per tutti, da soli. Conta il tuo punteggio migliore.</p>${this.job(s)}${this.start(s, 'Andiamo')}
      <p class="soft">Un euro vale 1 punto, un litro 10, ogni secondo avanzato 2. Contano solo le notti superate.</p>${me.cfg.accounts ? `<div><h3>Classifica di oggi</h3>${this.dayTop()}</div>${me.user ? '' : '<p class="soft">Per entrare in classifica serve un account.</p>'}` : ''}<button class="link" data-do="quit">Torna al menu</button>`;
  }
  dayAfter(s) {
    const r = s.result, win = r.win, row = (l, n, v) => `<li><span>${l}</span><span>${n}</span><b>${v}</b></li>`, rec = win && r.best === r.score;
    return `<h2>${win ? pts(r.score) : r.why === 'morti' ? 'Al tappeto' : 'È già mattina'}</h2>${win ? `<ul class="list sums">${row('Incasso', `${r.money} €`, r.money)}${row('Birra', `${r.litres} litri`, r.litres * 10)}${row('Tempo avanzato', `${r.secs} secondi`, r.secs * 2)}</ul>` : `<p>${r.litres} litri su ${r.quota.litres} e ${r.money} € su ${r.quota.money}. Senza le quote non si fanno punti.</p>`}
      <p>${r.rank && win ? `Sei al posto ${r.rank} di oggi${rec ? '.' : ` con ${pts(r.best)}.`}` : r.best && !rec ? `Il tuo record di oggi resta ${pts(r.best)}.` : win && !me.user && me.cfg.accounts ? 'Con un account questo punteggio entrerebbe in classifica.' : ''}</p>${r.fail && win ? `<p class="err">${esc(r.fail)}</p>` : ''}${s.gained ? `<p>+${s.gained} punti esperienza, livello ${me.level}</p>` : ''}
      ${this.pic(s)}${this.medals(s)}${this.start(s, 'Riprova')}${me.cfg.accounts ? `<div><h3>Classifica di oggi</h3>${this.dayTop()}</div>` : ''}<button class="link" data-do="quit">Torna al menu</button>`;
  }
  /** Targhetta sotto l'orso: nome e guardaroba stanno accanto a chi riguardano. */
  plate({ xp0, xp1 }) {
    if (this.garage) return '<div class="plate short"><button class="fix" data-do="go" data-v="gioca">Fatto</button></div>';
    const g = this.view === 'gioca' ? '<button class="fix" data-do="go" data-v="guardaroba">Cambia look</button>' : '<button class="fix" data-do="go" data-v="gioca">Fatto</button>';
    return `<div class="plate">${me.user ? `<div class="grow"><b class="nm">${esc(me.user.name)}</b><div class="bar xp" role="img" aria-label="${me.xp - xp0} punti su ${xp1 - xp0} per il livello ${me.level + 1}"><i style="width:${(me.xp - xp0) / (xp1 - xp0) * 100}%"></i></div></div>` : `<div class="grow"><label for="nm">Come si chiama il tuo orso?</label><input type="text" id="nm" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Orso" value="${esc(me.guest.name)}"></div>`}${g}</div>`;
  }
  guardaroba() {
    const l = me.look, P = this.part, col = P === 'fur' || P === 'suit' || P === 'paint', van = this.van, s = this.h.state(), crew = s && !s.solo;
    return `<h2>Guardaroba</h2><div class="seg">${[['fur', 'Orso'], ['paint', 'Furgone']].map(([k, n]) => `<button data-do="garage" data-v="${k}" aria-selected="${van === (k === 'paint')}">${n}</button>`).join('')}</div><p class="soft">${!van ? 'Trascina l\'orso per girarlo.' : crew && s.host !== s.me ? 'Questo è il tuo furgone. In questa squadra si usa quello del capo.' : 'Trascina il furgone per girarlo. In squadra si usa quello del capo.'}</p><div class="tabs">${Object.entries(PART).filter(([k]) => k in VAN === van).map(([k, n]) => `<button data-do="part" data-v="${k}" aria-selected="${P === k}">${n}</button>`).join('')}</div>
      <div class="opts ${col ? 'tints' : ''}">${PARTS[P].map(o => { const lock = !unlocked(o, me.level, me.done); return `<button data-do="wear" data-v="${o.id}" aria-pressed="${l[P] === o.id}" aria-label="${o.name || o.id}" ${lock ? 'disabled' : ''} ${o.c ? `style="--c:${o.c}"` : ''}>${col ? '' : o.name}${lock ? `<small>${o.goal ? 'obiettivo' : `livello ${o.lv}`}</small>` : ''}</button>`; }).join('')}</div>
      ${P === 'horn' ? '<p class="soft">Tocca un clacson per sentirlo. In partita ognuno suona il suo.</p>' : ''}${PARTS[P].some(o => o.goal && !me.done.includes(o.goal)) ? '<p>Alcuni pezzi si vincono con gli obiettivi. <button class="link" data-do="go" data-v="obiettivi">Guarda quali</button></p>' : ''}<p class="soft">${me.user ? 'Le modifiche si salvano nel tuo account.' : me.cfg.accounts ? 'Per ritrovare l\'orso su altri computer, crea un account.' : 'Le modifiche restano in questo browser.'}</p>`;
  }
  obiettivi() {
    const p = me.goals, n = me.done.length, worn = (g) => me.look[g.part] === g.item;
    return `<h2>Obiettivi</h2><p>${n} su ${GOALS.length} raggiunti. Ognuno sblocca un pezzo di guardaroba o del furgone.</p><ul class="goals">${GOALS.map(g => { const v = Math.min(g.n, p[g.id] || 0), ok = v >= g.n; return `<li class="${ok ? 'ok' : ''}"><div><h3>${g.name}</h3><p>${g.desc}</p>${g.n > 1 && !ok ? `<div class="bar" role="img" aria-label="${v} su ${g.n}"><i style="width:${v / g.n * 100}%"></i></div>` : ''}<p class="soft">${this.piece(g)}${g.n > 1 && !ok ? `, ${v} su ${g.n}` : ''}</p></div>${ok ? `<button data-do="equip" data-v="${g.id}" ${worn(g) ? 'disabled' : ''}>${this.verb(g, worn(g))}</button>` : ''}</li>`; }).join('')}</ul>${me.user || !me.cfg.accounts ? '' : '<p class="soft">Per ora i progressi restano in questo browser. Se crei un account, li porti con te.</p>'}`;
  }
  get van() { return this.part in VAN; }
  /** In garage la telecamera guarda il furgone. */
  get garage() { return this.view === 'guardaroba' && this.van; }
  piece(g) { return `${PART[g.part]}: ${find(g.part, g.item).name}`; }
  verb(g, on) { return g.part in VAN ? (on ? 'Montato' : 'Monta') : on ? 'Indosso' : 'Indossa'; }
  /** Obiettivi appena raggiunti, nella schermata di fine partita. */
  medals(s) { return (s.won || []).map(id => GOALS.find(g => g.id === id)).filter(Boolean).map(g => `<div class="medal"><div><h3>Obiettivo raggiunto: ${g.name}</h3><p>${this.piece(g)}</p></div><button data-do="equip" data-v="${g.id}" ${me.look[g.part] === g.item ? 'disabled' : ''}>${this.verb(g, me.look[g.part] === g.item)}</button></div>`).join(''); }
  amici() {
    if (!me.cfg.accounts) return '<h2>Amici</h2><p>La lista amici si attiva con gli account.</p>';
    if (!me.user) return '<h2>Amici</h2><p>Con un account vedi quali amici sono in linea e li inviti in squadra con un tocco, senza mandare codici.</p><button class="pour" data-do="auth" data-v="signup">Crea account</button><button class="link" data-do="auth" data-v="login">Ho già un account</button>';
    const S = this.h.social, d = S.list, s = this.h.state(), ON = { via: 'non in linea', menu: 'in linea', gioca: 'sta giocando' }, team = s && !s.solo && s.p2p, rank = { menu: 0, gioca: 1, via: 2 };
    const act = (a, v, l, x = '') => `<button data-do="${a}" data-v="${esc(v)}" ${x}>${l}</button>`;
    return `<h2>Amici</h2><form id="addfriend" class="stack"><div><label for="fn">Aggiungi un amico con il suo nome</label><div class="row"><input type="text" id="fn" name="name" maxlength="14" autocomplete="off" spellcheck="false" required><button class="fix">Aggiungi</button></div></div></form><p class="err" role="alert">${esc(S.err)}</p>${S.said ? `<p role="status" class="good">${esc(S.said)}</p>` : ''}
      ${d.asks.length ? `<div><h3>Vogliono essere tuoi amici</h3><ul class="list pals">${d.asks.map(n => `<li><span>${esc(n)}</span><span class="acts">${act('accept', n, 'Accetta', 'class="yes"')}${act('unfriend', n, 'Rifiuta')}</span></li>`).join('')}</ul></div>` : ''}
      ${!S.data ? '<p class="soft">Carico la lista.</p>' : d.friends.length ? `<ul class="list pals">${[...d.friends].sort((a, b) => rank[a.on] - rank[b.on]).map(f => `<li class="${f.on}"><i class="dot"></i><span>${esc(f.name)}<small>livello ${f.level}, ${ON[f.on]}</small></span><span class="acts">${this.off === f.name ? act('unfriend', f.name, 'Confermi?', 'class="yes"') : `${team && f.on !== 'via' ? this.ask(f, s) : f.code && !s ? act('joinFriend', f.code, 'Entra', 'class="yes"') : ''}${act('unfriend', f.name, 'Togli', 'data-ask="1"')}`}</span></li>`).join('')}</ul>` : `<p>Ancora nessuno. Chiedi agli amici il nome del loro account, o di' loro il tuo: <b class="nm">${esc(me.user.name)}</b></p>`}
      ${d.sent.length ? `<div><h3>In attesa di risposta</h3><ul class="list pals">${d.sent.map(n => `<li><span>${esc(n)}</span><span class="acts">${act('unfriend', n, 'Annulla')}</span></li>`).join('')}</ul></div>` : ''}`;
  }
  /** Pulsante d'invito: torna premibile dopo mezzo minuto. */
  ask(f, s) { if (s.players.some(p => p.name === f.name)) return '<span class="soft">è qui</span>'; const done = Date.now() - (this.h.social.sentTo.get(f.name) || 0) < 3e4; return `<button data-do="invite" data-v="${esc(f.name)}" ${done || s.players.length > 3 ? 'disabled' : ''}>${done ? 'Invitato' : 'Invita'}</button>`; }
  callPals(s) {
    if (s.solo || !s.p2p || !me.user || s.players.length > 3) return ''; const S = this.h.social, on = S.list.friends.filter(f => f.on !== 'via' && !s.players.some(p => p.name === f.name));
    return `<div><h3>Invita gli amici</h3>${on.length ? `<ul class="list pals">${on.map(f => `<li class="${f.on}"><i class="dot"></i><span>${esc(f.name)}<small>${f.on === 'gioca' ? 'sta giocando' : 'in linea'}</small></span><span class="acts">${this.ask(f, s)}</span></li>`).join('')}</ul>` : `<p class="soft">${S.list.friends.length ? 'Nessun amico in linea adesso.' : 'La tua lista è vuota.'} <button class="link" data-do="go" data-v="amici">Apri la lista</button></p>`}${S.err ? `<p class="err">${esc(S.err)}</p>` : ''}</div>`;
  }
  guida() { const now = this.h.mode(); return `<h2>Come si gioca</h2>${this.h.state() ? '' : '<button class="pour" data-do="enter" data-v="guidata">Prima notte guidata</button><p class="soft">Il modo più rapido per imparare. Oppure leggi qui sotto.</p>'}` + this.h.hint(`<p>Entrate nel locale, prendete birra e roba di valore, portatele nel furgone. Raggiunte le due quote, suonate il clacson (H).</p><p>Ogni botta rompe la merce. Bere cura, ma l'orso sbanda, singhiozza e si ribalta. Sopra le porte c'è scritto dove portano: seguite <b>USCITA</b>.</p><h3>I mostri</h3><div class="foes">${Object.keys(FOES).filter(k => !K.BOSSES[k]).map(k => foeHtml(k, this.img[k])).join('')}</div><h3>Se un mostro ti prende</h3><p>Dimenati: premi a ripetizione il comando della panciata. Un amico può liberarti con una panciata al mostro o con LUCE (1).</p><h3>I boss</h3><p>Ogni cinque notti un boss occupa la sala segnata in oro sulla mappa, e il furgone non parte finché non è a terra. Si sveglia quando entrate. In sala trovate le prime birre: agitatele (R) e tiratele. Anche il carrello lanciato e le panciate funzionano, soprattutto quando è stordito. La sua corona vale 400 €.</p><div class="foes">${Object.keys(K.BOSSES).map(k => foeHtml(k, this.img[k])).join('')}</div><h3>Modalità di squadra</h3><p>In lobby il capo sceglie a cosa si gioca.</p>${Object.entries(K.MODES).filter(([k]) => k !== 'notte').map(([, m]) => `<p><b>${m.name}</b> (da ${m.min} a 4): ${m.desc}</p>`).join('')}<h3>Attrezzi</h3><p><b>Carrello:</b> spingilo (E), caricaci fino a quattro pezzi e portalo nel furgone, che si scarica da solo. Un amico può salirci (R). Contro il muro, la merce si rompe.</p><p><b>Estintore:</b> spruzza (R). Respinge i mostri e lascia schiuma scivolosa per tutti.</p><p><b>Birra agitata:</b> bottiglie, casse e fusti. Agita (R), poi lancia (clic) prima che scoppi in mano.</p><h3>La stanza segreta</h3><p>Dalla seconda notte, in ogni locale c'è una stanza che manca sulla mappa. È dietro una bottigliera che chiude una porta: sfondala con una panciata o con SPINGI (2). Dentro c'è un boccale d'oro da 350 € e dell'altro bottino, ma il rumore attira il Mastro Birraio.</p><h3>Birre speciali</h3><p>In ogni notte ce n'è una per tipo, con l'etichetta accesa. Bevila (Q): l'effetto parte subito, uno alla volta. Oppure lanciala (clic): dove si rompe, colpisce chi è vicino, te compreso. Sul furgone vale 60 €.</p>${Object.entries(BREWS).map(([k, b]) => `<p><b style="color:${b.color}">${K.ITEMS[k].name}</b> (${b.secs} secondi): ${b.desc}</p>`).join('')}<h3>La voce</h3><p>In lobby vi sentite tutti allo stesso volume. In partita conta la distanza: più siete vicini, più vi sentite, e i muri attutiscono. Attenti, vi sentono anche i mostri. Il microfono si accende in lobby, in pausa o con M. Nelle Opzioni potete scegliere di parlare solo tenendo premuto T.</p><h3>La musica</h3><p>Cambia con quello che succede: accelera quando un mostro vi cerca, rallenta quando lo avete seminato. Se di colpo corre, guardatevi le spalle. Il volume è nelle Opzioni.</p><h3>Foto di fine notte</h3><p>A fine partita gli orsi si mettono in posa davanti al furgone, ognuno per quello che ha combinato. Potete mandarla, scaricarla o farne un'altra.</p><h3>Clienti fantasma</h3><p>In ogni notte ce ne sono due o tre. Quando vi vedono ordinano una birra precisa: portategliela e premete E, oppure lanciategliela. Avete due minuti.</p><p>Ragionier Spuma lascia una mancia, Nonna Luppola addormenta i mostri e cura gli orsi, Facchino Ettore porta un pezzo di valore nel furgone.</p><p>Se li ignorate si arrabbiano: vi inseguono, vi strillano in faccia e vi fanno cadere la merce. LUCE (1) li scaccia, una panciata li ferma per poco.</p><h3>Sorprese della notte</h3>${Object.values(EVENTS).map(e => `<p><b>${e.name}:</b> ${e.desc}</p>`).join('')}`) + `<h3>Comandi</h3>${[now, ...Object.keys(DEV).filter(m => m !== now)].map(m => `<details ${m === now ? 'open' : ''}><summary>${DEV[m]}</summary>${keysHtml(m)}</details>`).join('')}`; }
  opzioni() { return `<h2>Opzioni</h2>${this.h.settings()}`; }
  classifica() {
    const day = this.topTab !== 'sempre', tabs = `<h2>Classifica</h2>${me.cfg.accounts ? `<div class="seg">${[['oggi', 'Sfida di oggi'], ['sempre', 'Di sempre']].map(([k, n]) => `<button data-do="top" data-v="${k}" aria-selected="${day === (k === 'oggi')}">${n}</button>`).join('')}</div>` : ''}`;
    if (day && me.cfg.accounts) return `${tabs}${this.day ? this.dayTop() : '<p>Carico i punteggi.</p>'}<button class="pour" data-do="enter" data-v="day" ${this.busy || this.h.state() ? 'disabled' : ''}>Gioca la sfida</button>`;
    return `${tabs}<p class="err">${esc(this.err)}</p>${!me.cfg.accounts ? '<p>La classifica si attiva con gli account.</p>' : !this.top ? '<p>Carico i punteggi.</p>' : this.top.length ? `<ol class="list">${this.top.map(t => `<li><span class="lv">${t.level}</span><span>${esc(t.name)}</span><span>notte ${t.best}, ${t.litres} l</span></li>`).join('')}</ol>` : '<p>Nessuno ha ancora superato una notte. Il primo posto è libero.</p>'}`; }
  account({ xp0, xp1 }) {
    const e = `<p class="err" role="alert">${esc(this.err)}</p>`, dis = this.busy ? 'disabled' : '', u = me.user;
    if (this.recovery) return `<h2>Codice di recupero</h2><p>Conservalo: è l'unico modo per rientrare se dimentichi la password.</p><p class="code" style="font-size:1.5rem;letter-spacing:.04em">${esc(this.recovery)}</p><button data-do="keepcode">Copia il codice</button><button class="pour" data-do="go" data-v="gioca">L'ho salvato, si gioca</button>`;
    if (u) return `<h2>${esc(u.name)}</h2><div><p>Livello ${u.level}, ${u.xp - xp0} di ${xp1 - xp0} punti per il prossimo</p><div class="bar xp"><i style="width:${(u.xp - xp0) / (xp1 - xp0) * 100}%"></i></div></div><div class="stats"><p><b>${u.nights}</b>notti superate</p><p><b>${u.best}</b>notte più alta</p><p><b>${u.litres}</b>litri caricati</p><p><b>${u.money} €</b>incassati</p></div><button data-do="logout">Esci dall'account</button><hr><form id="delete" class="stack"><div><label for="dpw">Per cancellare l'account scrivi la password</label><input type="password" id="dpw" name="password" autocomplete="current-password" required></div>${e}<button ${dis}>Cancella account</button></form>`;
    if (!me.cfg.accounts) return '<h2>Account</h2><p>Gli account si attivano quando il sito è collegato al database.</p>';
    const f = this.form, nm = `<div><label for="un">${f === 'signup' ? "Nome dell'orso" : 'Nome'}</label><input type="text" id="un" name="name" maxlength="14" autocomplete="username" spellcheck="false" required value="${esc(this.keep ?? (f === 'signup' ? me.guest.name : ''))}">${f === 'signup' ? '<small class="soft">Da 3 a 14 lettere o numeri, senza spazi.</small>' : ''}</div>`;
    const pw = (l, ac, hint = '') => `<div><label for="pw">${l}</label><div class="row"><input type="password" id="pw" name="password" minlength="8" autocomplete="${ac}" required><button type="button" class="fix" data-do="peek" aria-pressed="false">Mostra</button></div>${hint}</div>`;
    const tabs = `<div class="seg">${[['login', 'Accedi'], ['signup', 'Crea account']].map(([k, n]) => `<button data-do="form" data-v="${k}" aria-selected="${f === k}">${n}</button>`).join('')}</div>`, go = (l) => `<button class="pour" ${dis}>${this.busy ? 'Un momento' : l}</button>`;
    if (f === 'signup') return `${tabs}<h2>Dai un nome al tuo orso</h2><p>Con l'account ritrovi orso, livello e record su ogni computer, ed entri in classifica.</p><form id="signup" class="stack">${nm}${pw('Password', 'new-password', '<small class="soft">Almeno 8 caratteri. Non serve l\'email.</small>')}${e}${go('Crea account')}</form>`;
    if (f === 'recover') return `<h2>Password dimenticata</h2><p>Serve il codice di recupero che hai salvato quando hai creato l'account.</p><form id="recover" class="stack">${nm}<div><label for="rc">Codice di recupero</label><input type="text" id="rc" name="recovery" autocomplete="off" spellcheck="false" required></div>${pw('Nuova password', 'new-password')}${e}${go('Cambia password')}</form><button class="link" data-do="form" data-v="login">Torna all'accesso</button>`;
    return `${tabs}<h2>Bentornato al furgone</h2><form id="login" class="stack">${nm}${pw('Password', 'current-password')}${e}${go('Accedi')}</form><button class="link" data-do="form" data-v="recover">Password dimenticata</button>`;
  }
  job(s) { const q = s.lv.quota, m = K.MODS[s.lv.mod]; return `<div><h3>Notte ${s.night}: ${esc(s.lv.name)}</h3><p>${q.litres} litri di birra e ${q.money} € di roba, in ${K.NIGHT_TIME / 60} minuti.</p>${s.lv.boss ? `<p class="do" style="color:var(--beer)">Boss: ${K.BOSSES[s.lv.boss].name}. Va battuto prima di ripartire.</p>` : ''}${m.name ? `<p class="do" style="color:var(--beer)">${m.name}: ${m.desc}</p>` : ''}</div>`; }
  /** Notte di partenza: i boss si provano subito, ma solo dalla prima notte si va in classifica. */
  nights(s) {
    if (s.host !== s.me) return s.from > 1 ? `<p class="soft">Si parte dalla notte ${s.from}: partita di prova, fuori classifica.</p>` : '';
    return `<div><h3>Da quale notte partire</h3><div class="nights">${K.STARTS.map(n => `<button data-do="from" data-v="${n}" aria-pressed="${s.from === n}">Notte ${n}<small>${n === 1 ? 'partita vera' : K.BOSSES[K.bossOf(n)].name}</small></button>`).join('')}</div>${s.from > 1 ? '<p class="soft">Partita di prova: avete già qualche potenziamento, ma pochi punti e niente classifica.</p>' : ''}</div>`;
  }
  /** Modalità: le sceglie il capo, gli altri la vedono scritta nella partita. */
  modes(s) {
    if (s.solo) return ''; if (s.host !== s.me) return `<div><h3>${K.MODES[s.mode].name}</h3><p>${K.MODES[s.mode].desc}</p></div>`;
    return `<div><h3>A cosa si gioca</h3><div class="nights">${Object.entries(K.MODES).map(([k, m]) => `<button data-do="gamemode" data-v="${k}" aria-pressed="${s.mode === k}">${m.name}<small>${m.min > 1 ? `da ${m.min} a 4 orsi` : 'da 1 a 4 orsi'}</small></button>`).join('')}</div><p>${K.MODES[s.mode].desc}</p></div>`;
  }
  rules(s) {
    const q = s.lv.quota, min = K.MODES[s.mode].time / 60, l = { traditore: `${q.litres} litri di birra e ${q.money} € di roba, in ${min} minuti. Ma il traditore rema contro, e solo lui sa di esserlo.`, duello: `${min} minuti. Un euro vale 1 punto, un litro 10. Chi va al tappeto torna dopo 8 secondi.`, rissa: 'Niente mostri. Fuori dal cerchio si brucia, e ogni tanto piove birra.' }[s.mode];
    return `<div><h3>${esc(s.lv.name)}</h3><p>${l}</p></div>`;
  }
  lack(s) { const m = K.MODES[s.mode], n = s.players.length; return s.mode === 'notte' ? '' : n < m.min ? `Servono almeno ${m.min} orsi: ne manca${m.min - n === 1 ? ' 1' : `no ${m.min - n}`}.` : s.mode === 'duello' && [0, 1].some(t => !s.players.some(p => p.team === t)) ? 'Serve almeno un orso per squadra.' : ''; }
  modeAfter(s) {
    const r = s.result, won = r.winners.includes(s.me), who = r.winners.map(id => s.players.find(p => p.id === id)?.name).filter(Boolean).map(esc).join(' e '), T = r.traitor;
    const head = r.mode === 'traditore' ? (T && r.winners.includes(T.id) ? 'Vince il traditore' : 'Vincono gli onesti') : r.mode === 'duello' ? (r.why === 'pari' ? 'Pareggio' : r.why === 'fuga' ? 'Squadra ritirata' : `Vincono i ${K.TEAMS[r.teams[0].s > r.teams[1].s ? 0 : 1][0]}`) : r.winners.length ? `Vince ${who}` : 'Tutti al tappeto';
    const why = { scoperto: `Avete scoperto ${esc(T?.name)}.`, quota: 'Il furgone è partito con le quote piene.', tempo: r.mode === 'rissa' ? 'Tempo scaduto: conta chi ha più vita.' : 'È mattina e il furgone è mezzo vuoto.', morti: 'Nessun orso onesto è rimasto in piedi.', fuga: 'L\'altra parte ha lasciato la partita.', punti: '', pari: '', ultimo: '' }[r.why];
    return `<h2>${head}</h2>${why ? `<p>${why}</p>` : ''}${T ? `<p>Il traditore era <b class="hot">${esc(T.name)}</b>, con ${T.n === 1 ? 'un sabotaggio' : T.n ? `${T.n} sabotaggi` : 'nessun sabotaggio'}.</p>` : ''}${r.teams ? `<div class="versus">${r.teams.map((t, i) => `<p style="--c:${K.TEAMS[i][1]}"><b>${t.s}</b>${K.TEAMS[i][0]}<small>${t.l} litri, ${t.m} €</small></p>`).join('')}</div>` : ''}<p>${won ? 'Hai vinto.' : r.winners.length ? 'Stavolta è andata male.' : 'Nessun vincitore.'}${s.gained ? ` +${s.gained} punti esperienza, livello ${me.level}.` : ''}</p>${this.pic(s)}${this.medals(s)}${this.prizes(s, r)}${this.crew(s)}${this.start(s, 'Rivincita')}${s.host === s.me ? this.modes(s) : ''}<button class="link" data-do="quit">Lascia la squadra</button>`;
  }
  /** Fine della prima notte guidata: da qui si va a giocare davvero. */
  guideAfter() {
    const p2p = me.cfg.mode !== 'off';
    return `<h2>Sei un orso da trasloco</h2><p>Nelle notti vere cambiano tre cose: le quote sono più alte, hai ${K.NIGHT_TIME / 60} minuti e puoi finire al tappeto. Quando incontri un mostro nuovo, un cartello ti spiega come cavartela.</p>
      <button class="pour" data-do="next" data-v="solo">Gioca la prima notte</button><div class="row">${p2p ? '<button data-do="next" data-v="create">Crea una squadra</button>' : ''}<button data-do="start">Rifai la guida</button></div><button class="link" data-do="quit">Torna al menu</button>`;
  }
  /** La foto della notte, con i modi per mandarla. */
  pic(s) {
    const p = s.photo; if (!p) return ''; if (!p.url) return '<div class="pic wait"><span>Tutti in posa…</span></div>';
    return `<div class="pic"><button class="shot" data-do="bigpic" aria-label="Guarda la foto in grande"><img src="${p.url}" alt="Gli orsi in posa davanti al furgone"></button><div class="row">${p.framed ? '' : `${p.can ? '<button class="fix" data-do="sharepic">Manda agli amici</button>' : '<button class="fix" data-do="copypic">Copia la foto</button>'}<button data-do="savepic">Scarica</button>`}<button data-do="snap">Altro scatto</button></div>${p.framed ? '<p class="soft">Per salvarla aprila in grande, poi tasto destro o tieni premuto.</p>' : ''}${this.picErr ? `<p class="err">${this.picErr}</p>` : ''}</div>`;
  }
  prizes(s, r) { return r.awards.length ? `<div><h3>${s.solo ? 'La tua notte' : 'Premi della notte'}</h3><ul class="list">${r.awards.map(a => `<li><span>${a.title}${s.solo ? '' : `: <b style="color:var(--beer)">${esc(a.name)}</b>`}</span><span class="soft">${a.n} ${a.unit}</span></li>`).join('')}</ul></div>` : ''; }
  crew(s) {
    const duel = s.mode === 'duello', st = (p) => `${duel ? `${K.TEAMS[p.team][0]}, ` : ''}${s.mode !== 'notte' && p.wins ? `${p.wins === 1 ? '1 vittoria' : `${p.wins} vittorie`}, ` : ''}${p.id === s.host ? 'capo' : p.ready ? 'pronto' : 'si prepara'}`; if (s.solo) return '';
    return `<div class="crewbox"><ul class="list">${s.players.map(p => `<li data-who="${p.id}"><i class="dot" style="background:${duel ? K.TEAMS[p.team][1] : K.COLORS[p.color]}"></i><span>${esc(p.name)}${p.id === s.me ? ' (tu)' : ''}<small class="${p.ready && p.id !== s.host ? 'good' : ''}">${st(p)}</small></span><span class="acts">${p.id === s.me ? '' : this.h.ear(p.id)}</span></li>`).join('')}${s.players.length < 4 ? '<li class="soft"><i class="dot free"></i><span>Posto libero</span></li>' : ''}</ul>${this.h.voice()}</div>${duel && s.players.filter(p => p.team !== s.players.find(q => q.id === s.me)?.team).length < 3 ? '<button data-do="team">Cambia squadra</button>' : ''}`;
  }
  start(s, label) { const mine = s.players.find(p => p.id === s.me), wait = s.players.filter(p => p.id !== s.host && !p.ready).length; return s.host === s.me ? `<button class="pour" data-do="start" ${this.lack(s) ? 'disabled' : ''}>${label}</button>${this.lack(s) ? `<p class="soft">${this.lack(s)}</p>` : wait ? `<p class="soft">${wait === 1 ? 'Un orso non è ancora pronto' : wait + ' orsi non sono ancora pronti'}. Puoi partire lo stesso.</p>` : ''}` : `<button class="pour" data-do="ready">${mine?.ready ? 'Aspetta, non sono pronto' : 'Sono pronto'}</button><p class="soft">Il via lo dà il capo.</p>`; }
  lobby(s) {
    return `${s.solo ? '<h2>Pronto a partire?</h2>' : `<h2>La squadra</h2><div class="row" style="align-items:center"><span class="code">${esc(s.code)}</span><button class="fix" data-do="copy" data-v="${esc(s.code)}">Copia l'invito</button></div>${s.canOpen ? `<button data-do="open" aria-pressed="${s.open}">${s.open ? 'Aperta a tutti: visibile nella lista' : 'Solo su invito'}</button>` : ''}`}
      ${this.crew(s)}${this.callPals(s)}${this.modes(s)}${s.mode === 'notte' ? this.job(s) + this.nights(s) : this.rules(s)}${this.start(s, 'Andiamo')}<p class="err">${esc(this.err)}</p><button class="link" data-do="quit">${s.solo ? 'Torna al menu' : 'Lascia la squadra'}</button>`;
  }
  after(s) {
    const out = `<button class="link" data-do="quit">${s.solo ? 'Torna al menu' : 'Lascia la squadra'}</button>`;
    if (s.guide) return this.guideAfter(); if (s.result.mode) return this.modeAfter(s); const r = s.result, win = s.phase === 'shop', aw = this.prizes(s, r);
    const g = s.gained ? `<p>+${s.gained} punti esperienza, livello ${me.level}${r.prova ? ' (partita di prova)' : ''}</p>` : '', gg = g + this.pic(s) + this.medals(s);
    if (win) return `<h2>Notte ${r.night} superata</h2><p>${r.litres} litri e ${r.money} € da ${esc(r.venue)}.${r.bossDown ? ` ${K.BOSSES[r.boss].name} è a terra: 120 monete in più.` : ''}</p>${gg}${aw}<div><h3>Officina: ${s.coins} monete</h3><div class="shop">${Object.entries(K.UPGRADES).map(([id, u]) => { const l = s.up[id], c = K.upgradeCost(id, l), mx = l >= K.UP_MAX; return `<div><b>${u.name} <span class="pips" aria-label="${l} su ${K.UP_MAX}">${'●'.repeat(l)}${'○'.repeat(K.UP_MAX - l)}</span></b><span>${u.desc}</span><button data-do="buy" data-v="${id}" ${mx || c > s.coins ? 'disabled' : ''}>${mx ? 'Al massimo' : c + ' monete'}</button></div>`; }).join('')}</div></div>${this.crew(s)}${this.job(s)}${this.start(s, 'Prossimo locale')}${out}`;
    return `<h2>${r.why === 'morti' ? 'Tutti al tappeto' : 'È già mattina'}</h2><p>Arrivati alla notte ${r.night} con ${r.litres} litri su ${r.quota.litres} e ${r.money} € su ${r.quota.money}.</p>${gg}${aw}${this.crew(s)}${this.nights(s)}${this.start(s, s.from > 1 ? `Riprova dalla notte ${s.from}` : 'Riprova dalla prima notte')}${out}`;
  }
}
