// ============================================
// stock-order.js - 库存顺序调整的纯函数
// ============================================

export function orderPosition(row) {
  return row.display_order == null ? Infinity : Number(row.display_order);
}

// 与 fetchCurrentStock 的排序规则保持一致：编号小的在前，没有编号的在后，再按名称。
export function compareStockOrder(a, b) {
  return orderPosition(a) - orderPosition(b) ||
    String(a.name).localeCompare(String(b.name), 'zh-CN') ||
    String(a.id).localeCompare(String(b.id));
}

export function orderedEntries(rows) {
  return [...rows].sort(compareStockOrder);
}

// 把一个商品与相邻位置交换；越界时返回 null，调用方据此禁用按钮。
export function moveEntry(list, index, delta) {
  if (!Array.isArray(list) || !Number.isInteger(index) || !Number.isInteger(delta)) return null;
  const target = index + delta;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return null;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

// 出现空编号、重复编号或不是严格递增时，需要先按当前显示顺序重新编号。
export function needsNormalize(entries) {
  let previous = -Infinity;
  for (const row of entries) {
    const value = orderPosition(row);
    if (!Number.isFinite(value) || value <= previous) return true;
    previous = value;
  }
  return false;
}
