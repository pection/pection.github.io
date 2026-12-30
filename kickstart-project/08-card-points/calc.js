// Which card gives the most back for one payment. The same arithmetic as src/card_points/calc.py.
// tests/test_calc.py runs both and compares them, so change the two together.
const satang = (baht) => Math.floor(baht * 100 + 0.5 + 1e-9) / 100;

const MILE = 2; // points for one mile, as in calc.py

function worth(rule, amount, point) {
  if (amount < (rule.min ?? 0) || rule.unit === "other") return 0;
  let part = Math.max(0, Math.min(amount, rule.below ?? Infinity) - (rule.above ?? 0));
  if (rule.each) part = Math.floor(part / rule.each) * rule.each;
  if ("percent" in rule) return Math.min(part * rule.percent / 100, rule.cap ?? Infinity);
  return Math.min(Math.floor(part / (rule.per ?? 25)) * rule.points, rule.cap ?? Infinity) * (rule.unit === "mile" ? point * MILE : point);
}

// [baht we can count on, baht at the very most]. One normal rule wins, and "stack" rules come on top.
function back(rules, amount, kinds, point) {
  const fits = rules.filter((r) => r.where.some((w) => kinds.includes(w))).map((r) => [r, worth(r, amount, point)]);
  const total = (these) => Math.max(0, ...these.filter(([r]) => !r.stack).map(([, w]) => w))
    + these.filter(([r]) => r.stack).reduce((sum, [, w]) => sum + w, 0);
  return [satang(total(fits.filter(([r]) => !r.up_to))), satang(total(fits))];
}

// [baht we can count on, baht at the very most] for a normal month, from [{kinds, baht}]. The same as month() in calc.py.
function month(rules, spent, point) {
  const lasting = rules.filter((r) => !r.until);
  const total = (these) => {
    const plain = these.map(({ min, ...r }) => r), fits = plain.map((r) => spent.filter((p) => r.where.some((w) => p.kinds.includes(w))));
    const whole = plain.map((r, i) => worth(r, fits[i].reduce((sum, p) => sum + p.baht, 0), point)), pool = new Map();
    const normal = plain.map((r, i) => i).filter((i) => !plain[i].stack);
    for (const p of spent) {
      const mine = normal.filter((i) => fits[i].includes(p));
      if (!mine.length) continue;
      const best = mine.reduce((a, b) => (worth(plain[b], p.baht, point) > worth(plain[a], p.baht, point) ? b : a));
      pool.set(best, (pool.get(best) ?? 0) + p.baht);
    }
    const shared = [...pool].reduce((sum, [i, baht]) => sum + worth(plain[i], baht, point), 0);
    return Math.max(shared, ...normal.map((i) => whole[i])) + whole.reduce((sum, w, i) => sum + (plain[i].stack ? w : 0), 0);
  };
  return [satang(total(lasting.filter((r) => !r.up_to && !r.min))), satang(total(lasting))];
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

if (typeof module !== "undefined") module.exports = { back, month, rank, suits, worth };
