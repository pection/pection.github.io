// Which card gives the most back for one payment. The same arithmetic as src/card_points/calc.py.
// tests/test_calc.py runs both and compares them, so change the two together.
const satang = (baht) => Math.floor(baht * 100 + 0.5 + 1e-9) / 100;

const MILE = 2; // points for one mile, as in calc.py

// What one rule gives in its own unit: baht, points or miles
function earned(rule, amount) {
  if (amount < (rule.min ?? 0)) return 0;
  let part = Math.max(0, Math.min(amount, rule.below ?? Infinity) - (rule.above ?? 0));
  if (rule.each) part = Math.floor(part / rule.each) * rule.each;
  if ("percent" in rule) return Math.min(part * rule.percent / 100, rule.cap ?? Infinity);
  return Math.min(Math.floor(part / (rule.per ?? 25)) * rule.points, rule.cap ?? Infinity);
}

// The same in baht. Points that nobody has priced count as nothing.
const worth = (rule, amount, point) => (rule.unit === "other" ? 0 : earned(rule, amount) * ("percent" in rule ? 1 : rule.unit === "mile" ? point * MILE : point));

// [what we can count on, the very most] for the value of each rule. One normal rule wins, and "stack" rules come on top.
function strongest(rules, kinds, value) {
  const fits = rules.filter((r) => r.where.some((w) => kinds.includes(w))).map((r) => [r, value(r)]);
  const total = (these) => Math.max(0, ...these.filter(([r]) => !r.stack).map(([, w]) => w))
    + these.filter(([r]) => r.stack).reduce((sum, [, w]) => sum + w, 0);
  return [satang(total(fits.filter(([r]) => !r.up_to))), satang(total(fits))];
}

const back = (rules, amount, kinds, point) => strongest(rules, kinds, (r) => worth(r, amount, point));

// The number of points, whatever one is worth. Miles and money back are not points.
const points = (rules, amount, kinds) => strongest(rules, kinds, (r) => ("points" in r && r.unit !== "mile" ? earned(r, amount) : 0));

// The number of whole miles: earned as miles, or as points that the text says can become miles
const miles = (rules, amount, kinds, swap) => strongest(rules, kinds, (r) => (r.unit === "mile" ? earned(r, amount) : swap && "points" in r && !r.unit ? Math.floor(earned(r, amount) / swap) : 0));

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

// {sure, most, net, free} for twelve normal months: baht back, and baht left after the yearly fee. The same as year() in calc.py.
function year(rules, spent, point, fee = 0, [spend, times] = []) {
  const [sure, most] = month(rules, spent, point), total = 12 * spent.reduce((sum, p) => sum + p.baht, 0);
  const free = total > 0 && ((!!spend && total >= spend) || !!times); // money is spent every month, so at least 12 payments a year
  const minus = (n) => (n < 0 ? -satang(-n) : satang(n));
  return { sure: satang(sure * 12), most: satang(most * 12), net: minus(sure * 12 - (free ? 0 : fee)), free };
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

if (typeof module !== "undefined") module.exports = { back, miles, month, points, rank, suits, worth, year };
