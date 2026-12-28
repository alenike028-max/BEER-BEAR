import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db, hasDb, whyNoDb } from './db.js';
import { cleanLook, levelOf } from '../shared/looks.js';
import { advance, cleanGoals, doneOf } from '../shared/goals.js';
import { friendRoutes } from './friends.js';
import { today, score, isDay } from '../shared/daily.js';

const scrypt = promisify(scryptCb), DAYS = 60;
const sha = (s) => createHash('sha256').update(s).digest('hex');
const rnd = (n) => randomBytes(n).toString('base64url');
const ABC = 'BCDFGHLMNPRSTVZ', newCode = () => Array.from(randomBytes(4), (b) => ABC[b % 15]).join('');
class Err extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const need = (ok, status, msg) => { if (!ok) throw new Err(status, msg); };

async function hash(pw) { const salt = randomBytes(16); return salt.toString('hex') + ':' + (await scrypt(pw, salt, 32)).toString('hex'); }
async function check(pw, stored) { const [s, h] = stored.split(':'); return timingSafeEqual(await scrypt(pw, Buffer.from(s, 'hex'), 32), Buffer.from(h, 'hex')); }
const DUMMY = '00'.repeat(16) + ':' + '00'.repeat(32);

const cleanName = (n) => typeof n === 'string' ? n.normalize('NFKC').trim() : '';
const okName = (n) => /^[\p{L}\p{N}_-]{3,14}$/u.test(n);
const okPass = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 200;
const pub = (u) => ({ name: u.name, look: cleanLook(u.look, levelOf(u.xp), 0, doneOf(u.goals)), goals: cleanGoals(u.goals), xp: u.xp, level: levelOf(u.xp), nights: u.nights, best: u.best, litres: u.litres, money: u.money });
const int = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0;

async function throttle(q, key, max, minutes) {
  const k = sha(key);
  await q(`delete from attempts where at < now() - interval '1 day'`);
  const [r] = await q(`select count(*)::int n from attempts where key = $1 and at > now() - make_interval(mins => $2)`, [k, minutes]);
  need(r.n < max, 429, 'Troppi tentativi. Riprova tra qualche minuto.');
  await q('insert into attempts(key) values ($1)', [k]);
}
const cookie = (req, v, age) => `bb=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${req.secure ? '; Secure' : ''}`;
async function login(q, req, id) {
  const token = rnd(32);
  await q('delete from sessions where expires < now()');
  await q(`insert into sessions values ($1, $2, now() + make_interval(days => $3))`, [sha(token), id, DAYS]);
  return cookie(req, token, DAYS * 86400);
}
async function me(q, req, must = true) {
  const t = /(?:^|;\s*)bb=([\w-]+)/.exec(req.cookie || '')?.[1];
  const [u] = t ? await q('select u.* from sessions s join users u on u.id = s.user_id where s.token = $1 and s.expires > now()', [sha(t)]) : [];
  need(u || !must, 401, 'Devi accedere.'); return u ? { ...u, token: sha(t) } : null;
}
async function roomOf(q, code, key) {
  const [r] = await q('select * from rooms where code = $1', [code]);
  need(r, 404, 'Nessuna squadra con questo codice.');
  if (key !== undefined) need(typeof key === 'string' && r.key === sha(key), 403, 'Non sei il capo di questa squadra.');
  return r;
}

/** Obiettivi: come l'esperienza, sbloccano solo vestiti. Contano anche le partite brevi, quindi stanno fuori dal limite dei 45 secondi. */
async function goals(q, u, run) { const g = advance(u.goals, run); if (JSON.stringify(g.goals) !== JSON.stringify(cleanGoals(u.goals))) await q('update users set goals = $1 where id = $2', [JSON.stringify(g.goals), u.id]); return g.won; }
/** Punteggio e posto in classifica di un giocatore in un giorno; a pari punti è avanti chi è arrivato prima. */
async function dayRank(q, day, id) { const [r] = await q('select score, rank from (select user_id, score, (rank() over (order by score desc, at))::int rank from daily where day = $1 and score > 0) t where user_id = $2', [day, id]); return r || null; }

/** STUN pubblici; con ICE_SERVERS (JSON) si aggiunge un TURN per le reti più chiuse. */
function iceServers() { try { const l = JSON.parse(process.env.ICE_SERVERS || ''); if (Array.isArray(l)) return l; } catch { /* non impostato */ } return [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; }

const routes = {
  'GET config': async (req) => ({ accounts: hasDb(), ...(hasDb() ? {} : { db: whyNoDb(process.env), ambiente: process.env.VERCEL_ENV || 'locale' }), mode: req.ws ? 'ws' : process.env.GAME_SERVER ? 'ws' : hasDb() ? 'p2p' : 'off', server: process.env.GAME_SERVER || null, ice: iceServers() }),
  'GET me': async (req, q) => { const u = await me(q, req, false); return { user: u ? pub(u) : null }; },
  'POST signup': async (req, q) => {
    const name = cleanName(req.body.name); need(okName(name), 400, 'Il nome deve avere da 3 a 14 lettere o numeri, senza spazi.');
    need(okPass(req.body.password), 400, 'La password deve avere almeno 8 caratteri.');
    await throttle(q, 'su:' + req.ip, 10, 60);
    const recovery = rnd(9), key = name.toLowerCase(), g = cleanGoals(req.body.goals);
    const [u] = await q('insert into users(name, name_key, pass, recovery, look, goals) values ($1,$2,$3,$4,$5,$6) on conflict do nothing returning *', [name, key, await hash(req.body.password), await hash(recovery), JSON.stringify(cleanLook(req.body.look, 1, 0, doneOf(g))), JSON.stringify(g)]);
    need(u, 409, 'Questo nome è già preso.');
    return { user: pub(u), recovery, cookie: await login(q, req, u.id) };
  },
  'POST login': async (req, q) => {
    const key = cleanName(req.body.name).toLowerCase(), pw = req.body.password; need(key && typeof pw === 'string' && pw.length <= 200, 400, 'Scrivi nome e password.');
    await throttle(q, 'li:' + req.ip + ':' + key, 10, 15); await throttle(q, 'ln:' + key, 40, 15);
    const [u] = await q('select * from users where name_key = $1', [key]);
    need(await check(pw, u?.pass || DUMMY) && u, 401, 'Nome o password sbagliati.');
    return { user: pub(u), cookie: await login(q, req, u.id) };
  },
  'POST recover': async (req, q) => {
    const key = cleanName(req.body.name).toLowerCase(), c = req.body.recovery; need(key && typeof c === 'string' && c.length < 60, 400, 'Scrivi nome e codice di recupero.');
    need(okPass(req.body.password), 400, 'La nuova password deve avere almeno 8 caratteri.');
    await throttle(q, 're:' + key, 8, 60);
    const [u] = await q('select * from users where name_key = $1', [key]);
    need(await check(c.trim(), u?.recovery || DUMMY) && u, 401, 'Nome o codice di recupero sbagliati.');
    const recovery = rnd(9);
    await q('update users set pass = $1, recovery = $2 where id = $3', [await hash(req.body.password), await hash(recovery), u.id]);
    await q('delete from sessions where user_id = $1', [u.id]);
    return { user: pub(u), recovery, cookie: await login(q, req, u.id) };
  },
  'POST logout': async (req, q) => { const u = await me(q, req, false); if (u) await q('delete from sessions where token = $1', [u.token]); return { cookie: cookie(req, '', 0) }; },
  'POST livello23': async (req, q) => { const u = await me(q, req); need(u.name === 'ORSO', 404, 'Non trovato.'); const [r] = await q('update users set xp = greatest(xp, 58080) where id = $1 returning *', [u.id]); return { user: pub(r) }; },
  'POST look': async (req, q) => { const u = await me(q, req); u.look = cleanLook(req.body.look, levelOf(u.xp), 0, doneOf(u.goals)); await q('update users set look = $1 where id = $2', [JSON.stringify(u.look), u.id]); return { user: pub(u) }; },
  'POST delete': async (req, q) => {
    const u = await me(q, req); await throttle(q, 'de:' + u.id, 8, 15); need(typeof req.body.password === 'string' && await check(req.body.password.slice(0, 200), u.pass), 401, 'Password sbagliata.');
    await q('delete from users where id = $1', [u.id]); return { cookie: cookie(req, '', 0) };
  },
  // Il risultato arriva dal browser: serve solo per livello ed estetica, quindi basta limitarlo.
  'POST result': async (req, q) => {
    const u = await me(q, req), b = req.body, night = int(b.night, 50), litres = int(b.litres, 800), money = int(b.money, 12000), win = b.win === true;
    const won = await goals(q, u, { ...b.run, day: null });
    const xp = win ? 80 + night * 25 + Math.round(litres * 0.4) : 20 + Math.min(40, Math.round(litres * 0.3));
    const [r] = await q(`update users set xp = xp + $1, nights = nights + $2, best = greatest(best, $3), litres = litres + $4, money = money + $5, last_result = now()
      where id = $6 and (last_result is null or last_result < now() - interval '45 seconds') returning *`, [xp, win ? 1 : 0, win ? night : 0, litres, money, u.id]);
    return { user: pub(r || (await me(q, req))), gained: r ? xp : 0, won };
  },
  'GET top': async (req, q) => ({ top: (await q('select * from users where nights > 0 order by best desc, litres desc limit 10')).map(pub).map(({ name, level, best, litres }) => ({ name, level, best, litres })) }),

  'GET day': async (req, q) => {
    const day = today(), u = await me(q, req, false);
    const top = await q('select u.name, u.xp, d.score from daily d join users u on u.id = d.user_id where d.day = $1 and d.score > 0 order by d.score desc, d.at limit 10', [day]);
    return { day, top: top.map(t => ({ name: t.name, level: levelOf(t.xp), score: t.score })), mine: u ? await dayRank(q, day, u.id) : null };
  },
  // Come per i risultati, i numeri arrivano dal browser: il server li limita e rifà il conto dei punti.
  'POST day': async (req, q) => {
    const u = await me(q, req), b = req.body, now = Date.now(); need(isDay(b.day) && (b.day === today(now) || b.day === today(now - 36e5)), 400, 'Questa sfida è già finita.');
    const won = await goals(q, u, { ...b.run, win: b.win === true, day: b.day }), s = score({ win: b.win === true, money: int(b.money, 12000), litres: int(b.litres, 800), secs: int(b.secs, 720) });
    const [free] = await q(`update users set last_result = now() where id = $1 and (last_result is null or last_result < now() - interval '45 seconds') returning id`, [u.id]); need(free, 429, 'Hai appena inviato un punteggio. Riprova tra un minuto.');
    const [old] = await q('select score from daily where day = $1 and user_id = $2', [b.day, u.id]), gained = !s ? 15 : old?.score > 0 ? 30 : 150;
    await q(`insert into daily(day, user_id, score) values ($1,$2,$3) on conflict (day, user_id) do update set tries = daily.tries + 1,
      at = case when excluded.score > daily.score then now() else daily.at end, score = greatest(daily.score, excluded.score)`, [b.day, u.id, s]);
    const [r] = await q('update users set xp = xp + $1 where id = $2 returning *', [gained, u.id]), d = await dayRank(q, b.day, u.id);
    return { user: pub(r), gained, won, score: s, best: d?.score || 0, rank: d?.rank || null };
  },

  ...friendRoutes({ me, need, throttle, cleanName }),

  // ---- squadre: il database serve solo a far incontrare i browser
  'GET rooms': async (req, q) => ({ rooms: await q(`select code, host, players, phase, night from rooms where open and players < 4 and seen > now() - interval '20 seconds' order by seen desc limit 20`) }),
  'POST rooms': async (req, q) => {
    await throttle(q, 'ro:' + req.ip, 30, 60); await q(`delete from rooms where seen < now() - interval '2 minutes'`);
    const host = cleanName(req.body.name).replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 14) || 'Orso', key = rnd(18);
    for (let i = 0; i < 8; i++) { const code = newCode(); if ((await q('insert into rooms(code, key, host, open) values ($1,$2,$3,$4) on conflict do nothing returning code', [code, sha(key), host, req.body.open === true])).length) return { code, key }; }
    throw new Err(503, 'Riprova tra un attimo.');
  },
  'POST rooms/:code/join': async (req, q, code) => {
    await throttle(q, 'jo:' + req.ip, 60, 10);
    const [r] = await q(`select players from rooms where code = $1 and seen > now() - interval '40 seconds'`, [code]); need(r, 404, 'Nessuna squadra con questo codice.'); need(r.players < 4, 409, 'La squadra è già al completo (4 orsi).');
    need(typeof req.body.offer === 'string' && req.body.offer.length < 12000, 400, 'Richiesta non valida.');
    const ticket = rnd(18); await q('insert into signals(ticket, code, offer) values ($1,$2,$3)', [ticket, code, req.body.offer]); return { ticket };
  },
  'POST rooms/:code/wait': async (req, q, code) => { const [s] = await q('select answer from signals where ticket = $1 and code = $2', [String(req.body.ticket), code]); need(s, 404, 'Il capo squadra è uscito.'); return { answer: s.answer }; },
  'POST rooms/:code/poll': async (req, q, code) => {
    await roomOf(q, code, req.body.key); const b = req.body;
    await q('update rooms set seen = now(), players = $2, phase = $3, night = $4, open = $5 where code = $1', [code, int(b.players, 4) || 1, b.phase === 'playing' ? 'playing' : 'lobby', int(b.night, 99) || 1, b.open === true]);
    return { offers: await q('update signals set taken = true where code = $1 and not taken returning ticket, offer', [code]) };
  },
  'POST rooms/:code/answer': async (req, q, code) => { await roomOf(q, code, req.body.key); need(typeof req.body.answer === 'string' && req.body.answer.length < 12000, 400, 'Richiesta non valida.'); await q('update signals set answer = $1 where ticket = $2 and code = $3', [req.body.answer, String(req.body.ticket), code]); return {}; },
  'POST rooms/:code/close': async (req, q, code) => { await roomOf(q, code, req.body.key); await q('delete from rooms where code = $1', [code]); return {}; },
};

/** req: {method, path, body, cookie, ip, origin, host, secure, ws}. Ritorna {status, body, cookie}. */
export async function handle(req) {
  try {
    const seg = req.path.split('/').filter(Boolean); let code, key = `${req.method} ${seg.join('/')}`;
    if (seg[0] === 'rooms' && seg.length === 3) { code = seg[1].toUpperCase(); key = `${req.method} rooms/:code/${seg[2]}`; }
    need(Object.hasOwn(routes, key), 404, 'Non trovato.');
    if (req.method === 'POST') { // solo richieste JSON dalla nostra pagina
      let o = null; try { o = req.origin && new URL(req.origin).host; } catch { /* origine non valida */ }
      need(o === req.host, 403, 'Origine non ammessa.'); need(req.body && typeof req.body === 'object' && !Array.isArray(req.body), 400, 'Richiesta non valida.');
    }
    if (key === 'GET config') return { status: 200, body: await routes[key](req) };
    need(hasDb(), 503, 'Gli account non sono ancora attivi: manca il database.');
    const { cookie: c, ...body } = await routes[key](req, await db(), code);
    return { status: 200, body, cookie: c };
  } catch (e) {
    if (e instanceof Err) return { status: e.status, body: { error: e.message } };
    console.error('api', e?.message); return { status: 500, body: { error: 'Qualcosa è andato storto. Riprova.' } };
  }
}

/** Collega `handle` a una richiesta Node: usato sia dal server locale sia da Vercel. */
export async function serve(req, res, path, ws = false) {
  let body; const h = req.headers;
  if (req.method === 'POST') {
    try {
      if (!/^application\/json/.test(h['content-type'] || '')) throw 0;
      body = req.body; // Vercel lo legge da sé
      if (body === undefined) { let s = ''; for await (const c of req) { s += c; if (s.length > 40000) throw 0; } body = JSON.parse(s); }
    } catch { body = null; }
  }
  const proxied = !!process.env.VERCEL || !!process.env.RENDER, r = await handle({ method: req.method, path, body, cookie: h.cookie, origin: h.origin, host: (proxied && h['x-forwarded-host']) || h.host, secure: h['x-forwarded-proto']?.startsWith('https') || false, ip: (proxied && h['x-forwarded-for']?.split(',')[0].trim()) || req.socket?.remoteAddress || '', ws });
  if (r.cookie) res.setHeader('set-cookie', r.cookie);
  res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.statusCode = r.status; res.end(JSON.stringify(r.body));
}
