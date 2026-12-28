import { BOSSES } from './constants.js';
/** Sfida del giorno: stessa mappa e stessa notte per tutti, da soli. Il giorno cambia a mezzanotte, ora italiana. */
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
export const today = (ms = Date.now()) => fmt.format(ms);
export const isDay = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const NIGHTS = [2, 3, 4, 6, 7, 8, 9];
export function daily(day = today()) {
  let h = 2166136261; for (const c of 'birra' + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  const seed = (h >>> 0) % 1e9, sunday = new Date(day + 'T12:00:00Z').getUTCDay() === 0; // la domenica tocca a un boss
  return { day, seed, night: sunday ? 5 * (1 + seed % Object.keys(BOSSES).length) : NIGHTS[seed % NIGHTS.length] };
}
/** Punti: un euro vale 1, un litro 10, ogni secondo avanzato 2. Conta solo chi raggiunge le quote. */
export const score = (r) => r.win ? Math.round(r.money) + Math.round(r.litres) * 10 + Math.round(r.secs) * 2 : 0;
export const dayName = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' });
