import test from 'node:test';
import assert from 'node:assert/strict';
import { compareStockOrder, orderedEntries, moveEntry, needsNormalize } from '../js/stock-order.js';

test('stock order follows persisted position, numeric strings, then locale name', () => {
  const rows = [
    { id: 'u', name: '未排', display_order: null },
    { id: 'a', name: '甲', display_order: 3 },
    { id: 'b', name: '乙', display_order: 1 },
    { id: 'c', name: '丙', display_order: '2' },
    { id: 'd', name: '甲', display_order: 3 },
  ];
  assert.deepEqual(orderedEntries(rows).map(row => row.id), ['b', 'c', 'a', 'd', 'u']);
  assert.equal(compareStockOrder({ display_order: '10' }, { display_order: 2 }) > 0, true);
});

test('moving a stock entry swaps neighbors without changing the input', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const up = moveEntry(list, 1, -1);
  assert.deepEqual(up.map(row => row.id), ['b', 'a', 'c']);
  assert.deepEqual(list.map(row => row.id), ['a', 'b', 'c']);
  const down = moveEntry(list, 1, 1);
  assert.deepEqual(down.map(row => row.id), ['a', 'c', 'b']);
});

test('moving past the top or bottom is rejected', () => {
  const list = [{ id: 'a' }, { id: 'b' }];
  assert.equal(moveEntry(list, 0, -1), null);
  assert.equal(moveEntry(list, 1, 1), null);
  assert.equal(moveEntry(list, 5, -1), null);
  assert.equal(moveEntry(list, 0.5, 1), null);
  assert.equal(moveEntry(list, 0, 2), null);
  assert.equal(moveEntry([], 0, 1), null);
});

test('normalization is only needed for missing, duplicate or out-of-order positions', () => {
  assert.equal(needsNormalize([{ display_order: 1 }, { display_order: 2 }, { display_order: 3 }]), false);
  assert.equal(needsNormalize([{ display_order: 10 }, { display_order: 20 }]), false);
  assert.equal(needsNormalize([{ display_order: 1 }, { display_order: 1 }, { display_order: 2 }]), true);
  assert.equal(needsNormalize([{ display_order: 1 }, { display_order: 3 }, { display_order: 2 }]), true);
  assert.equal(needsNormalize([{ display_order: 1 }, { display_order: null }]), true);
  assert.equal(needsNormalize([]), false);
});
