/** Postgres. Con DATABASE_URL usa quello vero; in locale, se richiesto, un Postgres in memoria. */
const SCHEMA = `
create table if not exists users (
  id bigint generated always as identity primary key, name text not null, name_key text not null unique,
  pass text not null, recovery text not null, look jsonb not null default '{}', xp integer not null default 0,
  nights integer not null default 0, best integer not null default 0, litres integer not null default 0, money integer not null default 0,
  last_result timestamptz, created timestamptz not null default now());
create table if not exists sessions (token text primary key, user_id bigint not null references users(id) on delete cascade, expires timestamptz not null);
create table if not exists attempts (key text not null, at timestamptz not null default now());
create index if not exists attempts_key on attempts(key, at);
create table if not exists rooms (code text primary key, key text not null, host text not null, open boolean not null default false,
  players integer not null default 1, phase text not null default 'lobby', night integer not null default 1, seen timestamptz not null default now());
create table if not exists signals (ticket text primary key, code text not null references rooms(code) on delete cascade, offer text not null, answer text, taken boolean not null default false, at timestamptz not null default now());
create index if not exists signals_code on signals(code);`;
let ready = null;
/** Vercel può mettere un prefisso davanti al nome della variabile (es. STORAGE_DATABASE_URL): si accetta anche quello. */
export const findUrl = (env) => env.DATABASE_URL || env.POSTGRES_URL || env[Object.keys(env).sort().find(k => /_(DATABASE|POSTGRES)_URL$/.test(k) && /^postgres(ql)?:\/\//.test(env[k]))];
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
