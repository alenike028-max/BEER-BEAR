import { cleanLook, levelOf, PARTS } from '../shared/looks.js';
import { advance, cleanGoals, doneOf, runOf } from '../shared/goals.js';
export const store = { get(k) { try { return localStorage.getItem('bb-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('bb-' + k, v); } catch { /* navigazione privata */ } } };
export async function api(path, body, opt = {}) {
  let r, j; try { r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined, ...opt }); j = await r.json(); } catch { throw new Error('Il server non risponde. Controlla la connessione e riprova.'); }
  if (!r.ok) throw new Error(j.error || 'Qualcosa è andato storto. Riprova.'); return j;
}
const any = (l) => { const f = l.filter(o => (o.lv || 1) === 1 && !o.goal); return f[Math.random() * f.length | 0].id; };
const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
/** Profilo del giocatore: quello dell'account se ha fatto l'accesso, altrimenti salvato nel browser. */
const fresh = () => { const l = { fur: any(PARTS.fur), suit: any(PARTS.suit), hat: 'berretto', face: any(PARTS.face), belly: any(PARTS.belly), paint: any(PARTS.paint) }; store.set('look', JSON.stringify(l)); return l; }; // ogni orso nuovo nasce diverso
export const me = {
  user: null, cfg: { accounts: false, mode: 'off' }, guest: { name: store.get('name') || '', look: parse(store.get('look')) || fresh(), xp: Math.max(0, Number(store.get('xp')) || 0), goals: cleanGoals(parse(store.get('goals'))) }, won: [],
  get xp() { return this.user ? this.user.xp : this.guest.xp; }, get level() { return levelOf(this.xp); },
  get goals() { return (this.user ? this.user.goals : this.guest.goals) || {}; }, get done() { return doneOf(this.goals); },
  get look() { return this.user ? this.user.look : cleanLook(this.guest.look, this.level, 0, this.done); }, get name() { return this.user?.name || this.guest.name || 'Orso'; },
  setName(n) { this.guest.name = n; store.set('name', n); },
  async load() { if (SOLO) return; try { this.cfg = await api('config'); if (this.cfg.accounts) this.user = (await api('me')).user; } catch { /* resta il gioco da soli */ } },
  setLook(l) { const v = cleanLook(l, this.level, 0, this.done); if (!this.user) { this.guest.look = v; store.set('look', JSON.stringify(v)); return; } this.user.look = v; clearTimeout(this.t); this.t = setTimeout(() => api('look', { look: v }).catch(() => {}), 500); },
  async result(r, id) { // esperienza e obiettivi a fine notte
    const run = runOf(r, id); this.won = []; if (!this.user) { const g = advance(this.guest.goals, run); this.guest.goals = g.goals; this.won = g.won; store.set('goals', JSON.stringify(g.goals)); }
    if (r.day) return this.dayResult(r, run);
    if (this.user) { try { const j = await api('result', { win: r.win && !r.prova, night: r.night, litres: r.litres, money: r.money, run }); this.user = j.user; this.won = j.won || []; return j.gained; } catch { return 0; } }
    const g = r.win && !r.prova ? 80 + r.night * 25 + Math.round(r.litres * .4) : 20 + Math.min(40, Math.round(r.litres * .3)); this.guest.xp += g; store.set('xp', this.guest.xp); return g;
  },
  /** Record di oggi: quello del server con l'account, altrimenti quello di questo browser. */
  dayBest(day) { const d = parse(store.get('day')); return d?.day === day ? d.score : 0; },
  async dayResult(r, run) {
    const old = this.dayBest(r.day); if (r.score > old) store.set('day', JSON.stringify({ day: r.day, score: r.score })); r.best = Math.max(old, r.score);
    if (this.user) { try { const j = await api('day', { day: r.day, win: r.win, money: r.money, litres: r.litres, secs: r.secs, run }); this.user = j.user; this.won = j.won || []; r.best = j.best; r.rank = j.rank; return j.gained; } catch (e) { r.fail = e.message; return 0; } }
    const g = !r.score ? 15 : old ? 30 : 150; this.guest.xp += g; store.set('xp', this.guest.xp); return g;
  },
};
