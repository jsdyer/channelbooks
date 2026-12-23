import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import { ranking, comparison, compact } from '../web/model.mjs';
test('sports comparison flips for income', () => {
  const a = ranking(data.rows, '305417265', 'revenue', 4)[0],
    b = ranking(data.rows, '314600537', 'revenue', 4)[0];
  assert.deepEqual(comparison(a.revenue[4], b.revenue[4]), {
    gap: 141764171,
    leader: 1,
  });
  assert.deepEqual(comparison(a.income[4], b.income[4]), {
    gap: 144822704,
    leader: -1,
  });
  assert.equal(a.canadian[4], 646615462);
});
test('missing, zero and losses are different', () => {
  assert.equal(comparison(null, 10), null);
  assert.equal(compact(null), '—');
  assert.equal(comparison(-22, 0).leader, -1);
  assert.equal(comparison(0, 0).gap, 0);
});
test('additional service can be ranked', () => {
  const r = {
    id: 'new',
    name: 'New Service',
    owner: 'Test',
    revenue: [99999999999],
  };
  assert.equal(ranking([...data.rows, r], '', 'revenue', 0)[0], r);
});
