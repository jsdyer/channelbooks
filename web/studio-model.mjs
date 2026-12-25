// All amounts are reported dollars. Do not infer a withheld field by subtraction.
export function ledger(service, i) {
  const revenue = service.revenue[i];
  const expenses = service.expenses[i];
  const income = service.income[i];
  const complete = [revenue, expenses, income].every(Number.isFinite)
    && revenue >= 0 && expenses >= 0 && revenue - expenses === income;
  return { service, revenue, expenses, income, complete };
}

export function breakdown(first, second, i, perHundred = false) {
  const pair = [first, second].map((r) => ledger(r, i));
  const complete = pair.every((r) => r.complete);
  const canScale = complete && pair.every((r) => r.revenue > 0);
  const scaled = canScale && perHundred;
  const channels = pair.map((r) => {
    const value = (n) => scaled ? n * 100 / r.revenue : n;
    return { ...r, gross: value(r.revenue), spent: value(r.expenses), net: value(r.income) };
  });
  const maximum = Math.max(1, ...channels.flatMap((r) => [r.gross, r.spent]).filter(Number.isFinite));
  const lead = (k) => Math.sign(channels[0][k] - channels[1][k]);
  const before = complete ? lead('revenue') : null;
  const after = complete ? lead('income') : null;
  const gap = complete ? Math.abs(channels[0].income - channels[1].income) : null;
  return {
    channels, maximum, canScale, scaled, complete, before, after, gap,
    flipped: complete && before * after === -1,
    playable: complete && after !== 0 && first.id !== second.id,
  };
}

// Each game uses complete, distinct pairs in a single year. Keep the visitor's
// pair first, then try the other presets and fill from the rest of the index.
export function programme(rows, opening, presets, i, random = Math.random) {
  const available = rows.filter((r) => ledger(r, i).complete);
  const byId = new Map(available.map((r) => [r.id, r]));
  const rounds = [];
  const used = new Set();
  function add(a, b) {
    if (!a || !b || a.income[i] === b.income[i]) return;
    const key = [a.id, b.id].sort().join('/');
    if (used.has(key)) return;
    used.add(key);
    rounds.push([a, b]);
  }
  add(...opening);
  for (const [, a, b] of presets) {
    if (!opening.length || rounds.length >= 3) break;
    add(byId.get(String(a)), byId.get(String(b)));
  }
  for (let j = available.length - 1; j > 0; j--) {
    const k = Math.floor(random() * (j + 1));
    [available[j], available[k]] = [available[k], available[j]];
  }
  // Adjacent pairs first, to give more channels a turn.
  for (let d = 1; d < available.length && rounds.length < 5; d++) {
    for (let j = 0; j + d < available.length && rounds.length < 5; j += 2) {
      add(available[j], available[j + d]);
    }
  }
  return rounds;
}
