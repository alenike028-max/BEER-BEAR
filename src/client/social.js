/** Amici in linea: un battito ogni tanto dice agli altri che ci sei e riporta richieste e inviti. */
import { me, api } from './account.js';
const EMPTY = { friends: [], asks: [], sent: [], invites: [] };
export class Social {
  /** h: { where() => {code, playing}, changed(), invited(inv) } */
  constructor(h) {
    this.h = h; this.data = null; this.err = ''; this.said = ''; this.sentTo = new Map(); this.seen = new Set(); this.active = Date.now(); if (SOLO) return;
    for (const e of ['pointerdown', 'keydown', 'pointermove']) addEventListener(e, () => { const idle = this.idle(); this.active = Date.now(); if (idle) this.ping(); }, { passive: true });
    addEventListener('pagehide', () => { if (me.user) api('friends/away', {}, { keepalive: true }).catch(() => {}); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.ping(); });
  }
  // scheda nascosta o ferma da 10 minuti: niente battiti, così anche il database riposa
  idle() { return document.hidden || (!this.h.where().code && Date.now() - this.active > 6e5); }
  get badge() { return me.user && this.data ? this.data.asks.length : 0; }
  get list() { return this.data || EMPTY; }
  reset() { this.data = null; this.err = this.said = ''; this.sentTo.clear(); this.seen.clear(); clearTimeout(this.t); this.ping(); }
  async ping() {
    clearTimeout(this.t); if (SOLO || !me.user) return; const who = me.user.name;
    if (!this.idle()) try { const d = await api('friends/ping', this.h.where()); if (me.user?.name === who) this.take(d); } catch { /* si riprova al prossimo battito */ }
    clearTimeout(this.t); const l = this.list; this.t = setTimeout(() => this.ping(), l.friends.length || l.asks.length || l.sent.length ? 20000 : 60000);
  }
  take(d) {
    const old = JSON.stringify(this.data); this.data = { friends: d.friends, asks: d.asks, sent: d.sent, invites: d.invites };
    for (const i of d.invites) { const k = i.name + i.code; if (!this.seen.has(k)) { this.seen.add(k); this.h.invited(i); } } if (old !== JSON.stringify(this.data)) this.h.changed();
  }
  async call(what, name, extra = {}) {
    this.err = this.said = '';
    try { const d = await api('friends/' + what, { name, ...extra }); if (d.friends) this.take(d); this.said = d.said || ''; if (what === 'invite') this.sentTo.set(name, Date.now()); return true; } catch (e) { this.err = e.message; return false; } finally { this.h.changed(); }
  }
  dismiss() { if (this.data) this.data.invites = []; api('friends/dismiss', {}).catch(() => {}); this.h.changed(); }
}
