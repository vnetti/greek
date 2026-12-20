import test from 'node:test';
import assert from 'node:assert/strict';
import { practice, summarize, render } from './dashboard.mjs';

test('practice reads stats.days (string keys) plus stats.last', () => {
  const p = practice({ last: 1000, streak: 2, days: { 998: 1, 999: 1 } });
  assert.deepEqual([...p.days].sort((a, b) => a - b), [998, 999, 1000]);
  assert.equal(p.last, 1000);
  assert.deepEqual(practice({}).last, null);
});

test('summarize counts active windows, freezes, series and signups', () => {
  const t = 1000, u = (stats, created, extra = {}) => ({ created, ...practice(stats), push: false, cards: 0, ...extra });
  const s = summarize([
    u({ last: 1000, streak: 3, days: { 999: 1 } }, 1000, { cards: 5, push: true }),
    u({ last: 996, streak: 4, freezes: 3 }, 990), // 3 missed days, covered by freezes: still alive
    u({ last: 960, streak: 4 }, 900),
    u({}, 999),
  ], t);
  assert.deepEqual([s.total, s.withCards, s.dau, s.wau, s.mau, s.push, s.streaks], [4, 1, 1, 2, 2, 1, 2]);
  assert.deepEqual(s.active.slice(-2), [[999, 1], [1000, 1]]);
  assert.equal(s.signups.at(-1)[1], 1);
  assert.match(render(s), /всего аккаунтов/);
});
