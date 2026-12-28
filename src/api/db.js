import { FRIENDS_SCHEMA } from './friends.js';
/** Postgres. Con DATABASE_URL usa quello vero; in locale, se richiesto, un Postgres in memoria. */
const SCHEMA = `
create table if not exists users (
  id bigint generated always as identity primary key, name text not null, name_key text not null unique,
  pass text not null, recovery text not null, look jsonb not null default '{}', xp integer not null default 0,
  nights integer not null default 0, best integer not null default 0, litres integer not null default 0, money integer not null default 0,
  last_result timestamptz, created timestamptz not null default now());
create table if not exists sessions (token text primary key, user_id bigint not null references users(id) on delete cascade, expires timestamptz not null);
create table if not exists daily (day text not null, user_id bigint not null references users(id) on delete cascade, score integer not null, tries integer not null default 1, at timestamptz not null default now(), primary key (day, user_id));
create table if not exists attempts (key text not null, at timestamptz not null default now());
create index if not exists attempts_key on attempts(key, at);
create table if not exists rooms (code text primary key, key text not null, host text not null, open boolean not null default false,
  players integer not null default 1, phase text not null default 'lobby', night integer not null default 1, seen timestamptz not null default now());
create table if not exists signals (ticket text primary key, code text not null references rooms(code) on delete cascade, offer text not null, answer text, taken boolean not null default false, at timestamptz not null default now());
create index if not exists signals_code on signals(code);
alter table users add column if not exists goals jsonb not null default '{}';` + FRIENDS_SCHEMA;
let ready = null;
/** Vercel può mettere un prefisso davanti al nome della variabile (es. STORAGE_DATABASE_URL): si accetta anche quello. */
const isPg = (v) => /^\s*["']?postgres(ql)?:\/\//.test(v || ''), clean = (v) => v.trim().replace(/^["']|["']$/g, '');
export function findUrl(env) {
  const keys = Object.keys(env).filter(k => /(DATABASE|POSTGRES|NEON|PG)/i.test(k) && isPg(env[k])), rank = (k) => ['DATABASE_URL', 'POSTGRES_URL'].indexOf(k) + 1 || (/(DATABASE|POSTGRES)_URL$/.test(k) ? 3 : 4);
  const k = keys.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1))[0]; return k && clean(env[k]);
}
/** Perché il database manca, senza rivelare nomi né valori: 'assente' (nessuna variabile), 'vuota' o 'formato' (non è un indirizzo Postgres). */
export function whyNoDb(env) { const l = Object.keys(env).filter(k => /(DATABASE|POSTGRES)\w*URL/i.test(k)); return !l.length ? 'assente' : l.every(k => !env[k]?.trim()) ? 'vuota' : 'formato'; }
const url = () => findUrl(process.env);
export const hasDb = () => !!url() || process.env.DEV_DB === '1';
export function db() {
  return ready ||= (async () => {
    let q, script;
    if (url()) {
      const { default: pg } = await import('pg');
      const pool = new pg.Pool({ connectionString: url(), max: 3, idleTimeoutMillis: 10_000 });
      pool.on('error', () => {}); q = async (s, p = []) => (await pool.query(s, p)).rows; script = (s) => pool.query(s);
    } else {
      const name = '@electric-sql/pglite', { PGlite } = await import(name); // nome a parte: non va nel pacchetto online
      const lite = new PGlite(); q = async (s, p = []) => (await lite.query(s, p)).rows; script = (s) => lite.exec(s);
    }
    await script(SCHEMA); return q;
  })().catch((e) => { ready = null; throw e; });
}
