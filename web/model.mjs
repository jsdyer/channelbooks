export const measures = {
  revenue: ['Revenue', 'All revenue the service reported, before expenses.'],
  income: [
    'Operating income',
    'Revenue less operating expenses. Negative amounts indicate an operating loss.',
  ],
  expenses: ['Total expenses', 'Total expenses deducted from revenue to get operating income.'],
  canadian: [
    'Canadian programming',
    'Expenses the service reported for Canadian programming.',
  ],
};
export function comparison(x, y) {
  return x == null || y == null
    ? null
    : { gap: Math.abs(x - y), leader: Math.sign(x - y) };
}
export function ranking(rows, q, key, i) {
  return rows
    .filter((r) =>
      (r.name + ' ' + r.owner + ' ' + r.id)
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
    )
    .sort(
      (a, b) =>
        (b[key][i] ?? -Infinity) - (a[key][i] ?? -Infinity) ||
        a.name.localeCompare(b.name),
    );
}
export function compact(n) {
  if (n == null) return '—';
  const a = Math.abs(n),
    [d, s] = a >= 1e6 ? [1e6, 'M'] : a >= 1e3 ? [1e3, 'K'] : [1, ''];
  return (
    (n < 0 ? '−' : '') +
    '$' +
    (a / d).toLocaleString('en-CA', { maximumFractionDigits: 2 }) +
    s
  );
}
