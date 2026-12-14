import test from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './helpers/app-harness.mjs';

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

function ledger() {
  return {
    products: [
      { id: 'p1', name: '甲', unit: '件', spec: '', display_order: 1 },
      { id: 'p2', name: '乙', unit: '件', spec: '', display_order: 2 },
      { id: 'p3', name: '丙', unit: '件', spec: '', display_order: 3 },
    ],
  };
}

const cardIds = h => [...h.byId('stockList').querySelectorAll('.stock-card')].map(card => card.dataset.productId);
const orders = h => h.products.map(product => product.display_order);

test('reorder mode moves products, persists the swap and restores search on exit', async t => {
  const h = await harness({}, { ledger: ledger() });
  t.after(h.close);
  h.byId('stockSearch').value = '乙';
  await h.win.renderStock();
  assert.deepEqual(cardIds(h), ['p2']);

  await h.win.toggleStockOrdering();
  assert.equal(h.byId('stockSearch').disabled, true);
  assert.equal(h.byId('stockSearch').value, '');
  assert.equal(h.byId('btnAddProduct').disabled, true);
  assert.equal(h.byId('stockOrderToggle').textContent, '完成');
  assert.deepEqual(cardIds(h), ['p1', 'p2', 'p3']);
  const cards = () => [...h.byId('stockList').querySelectorAll('.stock-card')];
  assert.equal(cards()[0].querySelector('.stock-move[data-move="-1"]').disabled, true);
  assert.equal(cards()[2].querySelector('.stock-move[data-move="1"]').disabled, true);
  assert.deepEqual(cards().map(card => card.querySelector('.stock-order-no').textContent), ['1', '2', '3']);

  cards()[1].querySelector('.stock-move[data-move="-1"]').click();
  await settle();
  assert.deepEqual(cardIds(h), ['p2', 'p1', 'p3']);
  assert.deepEqual(cards().map(card => card.querySelector('.stock-order-no').textContent), ['1', '2', '3']);
  assert.equal(cards()[0].querySelector('.stock-move[data-move="-1"]').disabled, true);
  assert.equal(cards()[1].querySelector('.stock-move[data-move="-1"]').disabled, false);
  assert.deepEqual(orders(h), [2, 1, 3]);
  assert.match(h.byId('stockOrderHint').textContent, /已保存/);

  await h.win.toggleStockOrdering();
  assert.equal(h.byId('stockSearch').disabled, false);
  assert.equal(h.byId('stockSearch').value, '乙');
  assert.equal(h.byId('stockOrderToggle').textContent, '调整顺序');
  assert.equal(h.byId('btnAddProduct').disabled, false);
  assert.deepEqual(cardIds(h), ['p2']);
  assert.equal(h.byId('stockList').querySelectorAll('.stock-move').length, 0);
});

test('a failed reorder write puts the product back and keeps reorder mode usable offline', async t => {
  const h = await harness({}, { ledger: ledger() });
  t.after(h.close);
  await h.win.toggleStockOrdering();
  h.api.swapProductOrder = async () => { throw new Error('offline'); };
  const cards = () => [...h.byId('stockList').querySelectorAll('.stock-card')];
  cards()[1].querySelector('.stock-move[data-move="-1"]').click();
  await settle();
  assert.deepEqual(cardIds(h), ['p1', 'p2', 'p3']);
  assert.deepEqual(orders(h), [1, 2, 3]);
  assert.equal(h.byId('stockSearch').disabled, true);
  assert.match(h.byId('toastContainer').textContent, /顺序未保存/);
  assert.match(h.byId('stockList').textContent, /甲/);
});

test('entering reorder mode renumbers missing positions before enabling moves', async t => {
  const h = await harness({}, { ledger: { products: [
    { id: 'p1', name: '甲', unit: '件', spec: '', display_order: null },
    { id: 'p2', name: '乙', unit: '件', spec: '', display_order: null },
  ] } });
  t.after(h.close);
  await h.win.renderStock();
  await h.win.toggleStockOrdering();
  assert.deepEqual(orders(h), [1, 2]);
  assert.deepEqual(cardIds(h), ['p1', 'p2']);
});
