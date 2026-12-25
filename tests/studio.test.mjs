import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ledger, breakdown, programme } from '../web/studio-model.mjs';

const read = (file) => JSON.parse(readFileSync(new URL('../web/' + file, import.meta.url), 'utf8'));
const { rows, years } = read('records.json');
const presets = read('presets.json');
const service = (id) => rows.find((r) => r.id === String(id));
const sports = presets[0].slice(1).map(service);

test('the two real sports services trade places and support per-$100 replay', () => {
  const result = breakdown(...sports, 4);
  assert.equal(result.gap, 144822704);
  assert.equal(result.before, 1);
  assert.equal(result.after, -1);
  assert.ok(result.flipped && result.playable);
  assert.deepEqual(result.channels.map((r) => r.income), [5114303, 149937007]);
  const scaled = breakdown(...sports, 4, true);
  assert.ok(scaled.scaled);
  assert.equal(scaled.maximum, 100);
  assert.equal(scaled.after, -1);
  assert.deepEqual(scaled.channels.map((r) => r.net.toFixed(2)), ['0.67', '24.28']);
  assert.deepEqual(scaled.channels.map((r) => r.spent.toFixed(2)), ['99.33', '75.72']);
});

test('cell addresses follow each real block, even with extra header rows', () => {
  for (const r of rows) {
    for (const field of ['revenue', 'expenses', 'income', 'canadian']) {
      assert.equal(r.cells[field].length, years.length);
      r.cells[field].forEach((cell, i) => {
        assert.match(cell, /^[A-Z]+\d+$/);
        assert.equal(cell[0], 'DEGIK'[i]);
        assert.ok(+cell.slice(1) > r.line);
      });
    }
  }
  assert.deepEqual(sports.map((r) => r.cells.revenue[4]), ['K2681', 'K5649']);
  assert.deepEqual(sports.map((r) => r.cells.expenses[4]), ['K2687', 'K5655']);
  assert.deepEqual(sports.map((r) => r.cells.income[4]), ['K2688', 'K5656']);
});

test('all five years have complete, balanced game examples and preserved gaps', () => {
  assert.deepEqual(years.map((y, i) => rows.filter((r) => ledger(r, i).complete).length),
    [67, 68, 68, 68, 68]);
  for (let i = 0; i < years.length; i++) {
    const rounds = programme(rows, sports, presets, i, () => 0.46);
    assert.deepEqual(rounds[0], sports);
    assert.equal(rounds.length, 5);
    assert.equal(new Set(rounds.map((pair) => pair.map((r) => r.id).sort().join('/'))).size, 5);
    assert.ok(rounds.every(([x, y]) => breakdown(x, y, i).playable));
  }
});

const make = (id, revenue, expenses, income) =>
  ({ id, revenue: [revenue], expenses: [expenses], income: [income] });

test('zero, missing, losses, differing margins and invalid arithmetic stay distinct', () => {
  const x = make('one', 1000, 900, 100);
  const y = make('two', 100, 20, 80);
  const z = make('zero', 0, 0, 0);
  assert.equal(breakdown(x, y, 0, true).after, 1);
  const zero = breakdown(x, z, 0, true);
  assert.ok(!zero.scaled && zero.playable && !zero.canScale);
  const loss = breakdown(make('red', 40, 90, -50), make('blue', 20, 23, -3), 0, true);
  assert.equal(loss.maximum, 225);
  assert.equal(loss.channels[0].net, -125);
  assert.equal(loss.after, -1);
  assert.ok(!breakdown(x, x, 0).playable);
  assert.ok(!breakdown(x, make('tie', 130, 30, 100), 0).playable);
  for (const bad of [make('invalid', 8, 2, 4), make('gap', 99, 20, null), make('blank', null, null, null)]) {
    const state = breakdown(bad, x, 0, true);
    assert.ok(!state.complete && !state.playable && !state.scaled);
    assert.equal(state.gap, null);
  }
});

test('an extra channel beyond the presets can open a round and a short list terminates', () => {
  const newChannel = make('new', 30, 12, 18);
  const base = make('base', 30, 8, 22);
  const few = [base, newChannel];
  assert.deepEqual(programme(few, [newChannel, base], [], 0), [[newChannel, base]]);
  assert.deepEqual(programme([newChannel], [], [], 0), []);
});
