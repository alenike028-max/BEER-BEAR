import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { Room } from '../src/shared/room.js';
const out = await build({ entryPoints: ['src/client/photo.js'], bundle: true, write: false, format: 'esm', define: { SOLO: 'false' }, logLevel: 'silent', plugins: [{ name: 'vuoti', setup(b) { b.onResolve({ filter: /^(modelli|materiali|corpi)$/ }, a => ({ path: a.path, namespace: 'vuoto' })); b.onLoad({ filter: /.*/, namespace: 'vuoto' }, () => ({ contents: 'export default ``' })); } }] });
const { caption, cast } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const P = ['a', 'b', 'c', 'd'].map(id => ({ id, name: id.toUpperCase(), look: {} })), N = { win: true, night: 3, venue: 'Bar X', money: 900, litres: 80, awards: [] };

test('il titolo dice com\'è andata, in ogni modalità', () => {
  assert.deepEqual(caption(N, P), ['Notte 3 superata', 'Bar X: 80 litri e 900 €']); assert.equal(caption({ ...N, win: false, why: 'morti' }, P)[0], 'Tutti al tappeto'); assert.equal(caption({ ...N, win: false, why: 'tempo' }, P)[0], 'È già mattina');
  assert.match(caption({ ...N, boss: 're', bossDown: true }, P)[0], /è a terra$/); assert.equal(caption({ ...N, day: '2026-12-28' }, P)[0], 'Sfida superata');
  const M = { ...N, win: false }; assert.deepEqual(caption({ ...M, mode: 'traditore', winners: ['a'], traitor: { id: 'b', name: 'B' } }, P), ['Traditore battuto', 'Il traditore era B']);
  assert.equal(caption({ ...M, mode: 'duello', winners: ['a'], teams: [{ s: 1 }, { s: 5 }] }, P)[0], 'Vincono i Blu'); assert.equal(caption({ ...M, mode: 'duello', winners: [], teams: [{ s: 1 }, { s: 1 }] }, P)[0], 'Pareggio'); assert.equal(caption({ ...M, mode: 'rissa', winners: ['c'] }, P)[0], 'Vince C');
});
test('la posa segue il premio, poi cambia a ogni scatto', () => {
  const l = cast({ ...N, awards: [{ k: 'sorsi', id: 'a', title: 'Spugna' }, { k: 'cadute', id: 'b', title: 'Re' }] }, P); assert.deepEqual(l.map(c => c.pose).slice(0, 2), ['brinda', 'giu']); assert.equal(l[0].line, 'Spugna'); assert.equal(l.length, 4);
  assert.notDeepEqual(cast(N, P, 1).map(c => c.pose), cast(N, P, 2).map(c => c.pose)); assert.ok(cast({ ...N, win: false }, P).every(c => c.pose === 'giu'));
});
test('i premi portano con sé il tipo', () => { const r = new Room('T', () => {}, 3); r.join('a', 'A'); r.players.get('a').st.sorsi = 4; assert.equal(r.awards()[0].k, 'sorsi'); });
