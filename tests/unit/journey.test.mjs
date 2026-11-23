import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeJourney } from '../../lib/journey.js';

const D = 864e5, T = 1_790_000_000_000;
const mine = (title, t, ref = 'R1') => ({ kind: 'urgent', job: 'J1', title, ref, t });
const hub = (p, t, s = 2) => ({ p, t, s, c: 'interview', end: 0 });

test('matches by exact title within 3 days', () => {
  const r = mergeJourney([mine('Cleaner', T)], [hub('Cleaner', T + 2 * D, 2)], T + 5 * D);
  assert.equal(r.length, 1); assert.equal(r[0].step, 2); assert.equal(r[0].code, 'interview'); assert.equal(r[0].upd, T + 5 * D);
});

test('matches a multi-position post by the chosen position title', () => {
  const r = mergeJourney([mine('Waiter / Waitress', T)], [hub('waiter – waitress', T, 1)]);
  assert.equal(r[0].step, 1);
});

test('drops a hub record not sent from this account', () => {
  const r = mergeJourney([mine('Cleaner', T)], [hub('Cleaner', T, 1), hub('Security guard', T, 3)]);
  assert.equal(r.length, 1); assert.equal(r[0].title, 'Cleaner');
});

test('does not match the same title 10 days apart', () => {
  const r = mergeJourney([mine('Cleaner', T)], [hub('Cleaner', T + 10 * D, 3)]);
  assert.equal(r[0].step, 0); assert.equal(r[0].code, null); assert.equal(r[0].upd, null);
});

test('each hub record is used once and newest comes first', () => {
  const r = mergeJourney([mine('Cleaner', T, 'A'), mine('Cleaner', T + D, 'B')], [hub('Cleaner', T + D, 4)]);
  assert.equal(r[0].ref, 'B'); assert.equal(r[0].step, 4); assert.equal(r[1].step, 0);
});

test('a short title is not found inside a longer word ("IT" is not in "Waitress")', () => {
  const r = mergeJourney([mine('IT', T)], [hub('Waitress', T, 3)]);
  assert.equal(r[0].step, 0);
});

test('an exact title wins over a partial one', () => {
  const r = mergeJourney([mine('Cook', T, 'A')], [hub('Cook helper', T, 1), hub('Cook', T, 3)]);
  assert.equal(r[0].step, 3);
});
