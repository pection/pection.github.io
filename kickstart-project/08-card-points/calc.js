// Which card gives the most back for one payment. The same arithmetic as src/card_points/calc.py.
// tests/test_calc.py runs both and compares them, so change the two together.
const satang = (baht) => Math.floor(baht * 100 + 0.5 + 1e-9) / 100;

function worth(rule, amount, point) {
  if (amount < (rule.min ?? 0)) return 0;
  const part = Math.max(0, amount - (rule.above ?? 0));
  if ("percent" in rule) return Math.min(part * rule.percent / 100, rule.cap ?? Infinity);
  return Math.min(Math.floor(part / 25) * rule.points, rule.cap ?? Infinity) * point;
}

// [baht we can count on, baht at the very most]. One normal rule wins, and "stack" rules come on top.
function back(rules, amount, kinds, point) {
  const fits = rules.filter((r) => r.where.some((w) => kinds.includes(w))).map((r) => [r, worth(r, amount, point)]);
  const total = (these) => Math.max(0, ...these.filter(([r]) => !r.stack).map(([, w]) => w))
    + these.filter(([r]) => r.stack).reduce((sum, [, w]) => sum + w, 0);
  return [satang(total(fits.filter(([r]) => !r.up_to))), satang(total(fits))];
}

// [{sure, most, cards}], best first. Cards that give the same share one line.
function rank(cards, amount, kinds, point) {
  const groups = new Map();
  for (const card of cards) {
    const [sure, most] = back(card.rules, amount, kinds, point);
    const key = `${sure} ${most}`;
    if (!groups.has(key)) groups.set(key, { sure, most, cards: [] });
    groups.get(key).cards.push(card);
  }
  return [...groups.values()].sort((a, b) => b.sure - a.sure || b.most - a.most);
}

// Does the official text of a card name a benefit at every one of these places that has not ended?
const suits = (spots, places, today) => places.every((p) => spots[p] && (!spots[p][0] || spots[p][0] >= today));

if (typeof module !== "undefined") module.exports = { back, rank, suits };
