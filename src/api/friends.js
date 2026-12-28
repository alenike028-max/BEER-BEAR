/** Amici: richieste, presenza e inviti in squadra. Solo chi ha accettato vede se l'altro è in linea. */
import { levelOf } from '../shared/looks.js';
export const FRIENDS_SCHEMA = `
create table if not exists friends (a bigint not null references users(id) on delete cascade, b bigint not null references users(id) on delete cascade, ok boolean not null default false, at timestamptz not null default now(), primary key (a, b));
create index if not exists friends_b on friends(b);
create table if not exists presence (user_id bigint primary key references users(id) on delete cascade, seen timestamptz not null default now(), room text, playing boolean not null default false);
create table if not exists invites (a bigint not null references users(id) on delete cascade, b bigint not null references users(id) on delete cascade, code text not null, at timestamptz not null default now(), primary key (a, b));`;
const MAX = 60;

export function friendRoutes({ me, need, throttle, cleanName }) {
  const other = async (q, u, name) => { const [o] = await q('select id, name from users where name_key = $1', [cleanName(name).toLowerCase()]); need(o, 404, 'Nessun orso con questo nome. Controlla come è scritto.'); need(o.id !== u.id, 400, 'Quel nome è il tuo.'); return o; };
  const pair = async (q, u, o) => (await q('select a, b, ok from friends where (a = $1 and b = $2) or (a = $2 and b = $1)', [u.id, o.id]))[0];
  async function state(q, u) {
    const l = await q(`select u.name, u.xp, f.ok, f.a = $1 as mine, p.seen > now() - interval '80 seconds' as online, p.playing, r.code, r.players, r.phase
      from friends f join users u on u.id = case when f.a = $1 then f.b else f.a end left join presence p on p.user_id = u.id
      left join rooms r on r.code = p.room and r.open and r.seen > now() - interval '40 seconds' where f.a = $1 or f.b = $1 order by u.name_key`, [u.id]);
    const inv = await q(`select u.name, i.code from invites i join users u on u.id = i.a join rooms r on r.code = i.code where i.b = $1 and i.at > now() - interval '3 minutes' and r.seen > now() - interval '40 seconds' and r.players < 4 order by i.at desc limit 5`, [u.id]);
    return {
      friends: l.filter(f => f.ok).map(f => ({ name: f.name, level: levelOf(f.xp), on: !f.online ? 'via' : f.playing ? 'gioca' : 'menu', ...(f.online && f.code && f.players < 4 && f.phase === 'lobby' ? { code: f.code } : {}) })),
      asks: l.filter(f => !f.ok && !f.mine).map(f => f.name), sent: l.filter(f => !f.ok && f.mine).map(f => f.name), invites: inv };
  }
  return {
    'GET friends': async (req, q) => state(q, await me(q, req)),
    // Battito: dice agli amici che ci sei e riporta la lista aggiornata.
    'POST friends/ping': async (req, q) => {
      const u = await me(q, req), code = /^[A-Z]{4}$/.test(req.body.code) ? req.body.code : null;
      await q('insert into presence(user_id, room, playing) values ($1,$2,$3) on conflict (user_id) do update set seen = now(), room = $2, playing = $3', [u.id, code, req.body.playing === true]); return state(q, u);
    },
    'POST friends/away': async (req, q) => { const u = await me(q, req); await q('delete from presence where user_id = $1', [u.id]); return {}; },
    'POST friends/add': async (req, q) => {
      const u = await me(q, req); await throttle(q, 'fr:' + u.id, 30, 60); const o = await other(q, u, req.body.name), f = await pair(q, u, o);
      need(!f?.ok, 409, `${o.name} è già tra i tuoi amici.`); need(!f || f.a !== u.id, 409, `Hai già mandato la richiesta a ${o.name}.`);
      if (f) await q('update friends set ok = true, at = now() where a = $1 and b = $2', [o.id, u.id]);
      else { for (const [id, m] of [[u.id, 'Hai già troppi amici o richieste in sospeso.'], [o.id, `${o.name} ha già troppe richieste.`]]) { const [n] = await q('select count(*)::int n from friends where a = $1 or b = $1', [id]); need(n.n < MAX, 409, m); } await q('insert into friends(a, b) values ($1,$2) on conflict do nothing', [u.id, o.id]); }
      return { ...await state(q, u), said: f ? `Tu e ${o.name} ora siete amici.` : `Richiesta mandata a ${o.name}.` };
    },
    // Rifiuta, annulla o toglie: in ogni caso la riga sparisce, e l'altro non viene avvisato.
    'POST friends/remove': async (req, q) => { const u = await me(q, req), o = await other(q, u, req.body.name); await q('delete from friends where (a = $1 and b = $2) or (a = $2 and b = $1)', [u.id, o.id]); await q('delete from invites where (a = $1 and b = $2) or (a = $2 and b = $1)', [u.id, o.id]); return state(q, u); },
    'POST friends/invite': async (req, q) => {
      const u = await me(q, req); await throttle(q, 'in:' + u.id, 40, 10); const o = await other(q, u, req.body.name); need((await pair(q, u, o))?.ok, 403, 'Puoi invitare solo i tuoi amici.');
      const code = String(req.body.code), [r] = await q(`select players from rooms where code = $1 and seen > now() - interval '40 seconds'`, [code]); need(r, 404, 'La squadra non c\'è più.'); need(r.players < 4, 409, 'La squadra è già al completo (4 orsi).');
      await q('insert into invites values ($1,$2,$3) on conflict (a, b) do update set code = $3, at = now()', [u.id, o.id, code]); return {};
    },
    'POST friends/dismiss': async (req, q) => { const u = await me(q, req); await q('delete from invites where b = $1', [u.id]); return {}; },
  };
}
