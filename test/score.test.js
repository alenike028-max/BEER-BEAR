import test from 'node:test';
import assert from 'node:assert/strict';
import { mood, layers, tempo, follow, VOICE } from '../src/client/score.js';
import { VENUES } from '../src/shared/constants.js';
const me = { id: 'a', x: 0, z: 0 }, S = (m = [], o = {}) => ({ time: 500, p: [{ id: 'a', a: true, dr: 0 }], m, ...o }), M = (x, o = {}) => ({ k: 'mastro', x, z: 0, ...o }), L = (s, o) => layers(mood(s, me, o));

test('più il mostro ti cerca da vicino, più la musica corre', () => {
  const v = [60, 28, 18, 5].map(x => mood(S([M(x, { h: 1 })]), me).danger); for (let i = 1; i < 4; i++) assert.ok(v[i] > v[i - 1]); assert.equal(v[0], 0);
  assert.ok(L(S([M(5, { h: 1 })])).chase > .9); assert.equal(L(S()).chase, 0); assert.equal(L(S()).calm, 1); const near = L(S([M(6)])); assert.equal(near.chase, 0); assert.ok(near.tense > 0, 'vicino ma ignaro: solo tensione');
  assert.ok(tempo(mood(S([M(5, { h: 1 })]), me)) > tempo(mood(S(), me)) + 30);
});
test('la musica non fa la spia', () => { assert.equal(mood(S([M(2, { k: 'mimo', f: 1 })]), me).danger, 0, 'Mimo travestito'); assert.equal(mood(S([M(2, { b: { h: 100, z: 1 } })]), me).boss, 0, 'boss che dorme'); assert.equal(mood(S([M(2, { h: 1, st: 1 })]), me).danger, 0, 'stordito'); assert.equal(mood(S([], { cl: [{ x: 1, z: 0, s: 1 }] }), me).danger, 0); assert.ok(mood(S([], { cl: [{ x: 1, z: 0, s: 2 }] }), me).danger > .7); });
test('boss, risse, voto, karaoke e tappeto hanno la loro aria', () => {
  const b = L(S([M(9, { b: { h: 20 } })])); assert.equal(b.boss, 1); assert.equal(b.calm, 0); assert.equal(mood(S([M(9, { b: { h: 20 } })]), me).low, 1); assert.equal(L(S(), { mode: 'rissa' }).polka, 1);
  const v = L(S([], { vo: {} })); assert.equal(v.calm, 0); assert.ok(v.tense > .8); assert.ok(Object.values(L(S([M(3, { h: 1 })]), { jukebox: true })).every(x => x === 0)); assert.equal(mood(S([], { p: [{ id: 'a', a: false, dr: 90 }] }), me).muffled, 1); assert.equal(mood(S([], { time: 40 }), me, { guide: true }).hurry, 0);
});
test('sale in fretta e scende piano', () => { const n = follow({}, { danger: 1 }, 1); assert.ok(n.danger > .9); follow(n, { danger: 0 }, 1); assert.ok(n.danger > .6); for (let i = 0; i < 60; i++) follow(n, { danger: 0 }, 1); assert.equal(n.danger, 0); });
test('ogni locale ha la sua voce', () => { for (const k in VENUES) assert.ok(VOICE[k], k); });
