/*
 * CAREF: the exam sheet that changes hands, the penalty curves, and the chart of scores against weights trained.
 * The curves are computed from the formulas in the paper, for one word with five possible answers.
 */
import { $, $$, clamp, onResize } from 'paper';

/* ---------- The sheet ---------- */

const sheet = $('#sheet'), who = $$('[name="who"]');
let touched = false;
const answer = () => sheet.classList.toggle('with', who[1].checked);
$('#who').addEventListener('change', () => { touched = true; answer(); });
who[0].checked = true;
answer();
/* The first model has nothing to say. After a moment the other one answers. */
document.fonts.ready.then(() => setTimeout(() => { if (!touched) { who[1].checked = true; answer(); } }, 1400));

/* ---------- The penalty ---------- */

const N = 5, TOP = 1.7;
const spread = p => [p, ...Array(N - 1).fill((1 - p) / (N - 1))];
const term = p => p > 0 ? p * Math.log(p * N) : 0;
const kl = p => spread(p).reduce((sum, q) => sum + term(q), 0);
const sced = (p, alpha, beta) => spread(p).reduce((sum, q) => sum + Math.abs(term(q)) ** alpha * (1 - q) ** beta, 0);

/* Try both labels at many places around their dots, and keep the pair that hides the least of each other, the dots and the curves. */
function name(labels, p, a, b, alpha, beta) {
  const w = plot.clientWidth, h = plot.clientHeight, at = (q, v) => [(q - .2) / .8 * w, h * (1 - Math.min(v, TOP) / TOP)];
  const dots = [at(p, a), at(p, b)];
  const ink = Array.from({ length: 81 }, (_, i) => .2 + i / 100).flatMap(q => [at(q, kl(q)), at(q, sced(q, alpha, beta))]);
  const covers = ([left, top, right, bottom], [x, y], room) => x > left - room && x < right + room && y > top - room && y < bottom + room;
  const [first, second] = [['left', 'right', 'above', 'below'], ['below', 'above', 'left', 'right']].map((sides, i) => {
    const [x, y] = dots[i], { offsetWidth: wide, offsetHeight: high } = labels[i];
    return sides.flatMap((side, order) => [0, -24, 24, -48, 48, -72].map(shift => {
      const left = side === 'left' ? x - wide - 12 : side === 'right' ? x + 12 : clamp(x - wide / 2, 0, w - wide);
      const top = shift + (side === 'above' ? y - high - 11 : side === 'below' ? y + 11 : y - high / 2), box = [left, top, left + wide, top + high];
      const outside = left < 0 || left + wide > w || top < -24 || top + high > h;
      const cost = order + Math.abs(shift) / 4 + outside * 5000 + dots.filter(dot => covers(box, dot, 8)).length * 300 + ink.filter(point => covers(box, point, 1)).length * 8;
      return { box, cost, move: `${left - x}px ${top + high - y}px` };
    }));
  });
  const apart = (m, n) => m[2] + 3 < n[0] || n[2] + 3 < m[0] || m[3] + 3 < n[1] || n[3] + 3 < m[1];
  let best = null;
  for (const one of first) for (const two of second) {
    const cost = one.cost + two.cost + !apart(one.box, two.box) * 5000;
    if (!best || cost < best.cost) best = { cost, moves: [one.move, two.move] };
  }
  labels.forEach((label, i) => { label.style.translate = best.moves[i]; });
}

const inputs = { sure: $('#sure'), alpha: $('#alpha'), beta: $('#beta') };
const plot = $('#curves'), curve = $('#sced'), here = $('.here'), rows = $$('#spread li');
const place = (element, x, y) => { element.style.setProperty('--x', x); if (y !== undefined) element.style.setProperty('--y', Math.min(y, TOP)); };

function draw() {
  const sure = +inputs.sure.value, p = sure / 100, alpha = +inputs.alpha.value, beta = +inputs.beta.value;
  $('[for="sure"] ~ output').value = `${sure}%`;
  $('[for="alpha"] ~ output').value = alpha.toFixed(1);
  $('[for="beta"] ~ output').value = beta.toFixed(1);

  const points = Array.from({ length: 161 }, (_, i) => `${(i / 1.6).toFixed(2)},${(100 - sced(.2 + .8 * i / 160, alpha, beta) / TOP * 100).toFixed(2)}`);
  curve.setAttribute('d', `M${points.join(' ')}`);

  spread(p).forEach((q, i) => {
    rows[i].style.setProperty('--v', q * 100);
    $('em', rows[i]).textContent = `${+(q * 100).toFixed(1)}%`;
  });
  const a = kl(p), b = sced(p, alpha, beta), labels = [$('#name-kl'), $('#name-sced')];
  place(here, sure);
  place($('#at-kl'), sure, a); place($('#at-sced'), sure, b);
  labels[0].textContent = `KL ${a.toFixed(2)}`; labels[1].textContent = `SCED ${b.toFixed(2)}`;
  labels.forEach((label, i) => place(label, sure, [a, b][i]));
  $('#at-sced').style.opacity = +(b <= TOP); // off the chart
  name(labels, p, a, b, alpha, beta);
}
Object.values(inputs).forEach(input => input.addEventListener('input', draw));

/* Drag inside the plot to change how sure the model is. */
const reach = event => {
  const box = plot.getBoundingClientRect();
  inputs.sure.value = 20 + 80 * (event.clientX - box.left) / box.width;
  draw();
};
plot.addEventListener('pointerdown', event => { plot.setPointerCapture(event.pointerId); reach(event); });
plot.addEventListener('pointermove', event => { if (event.buttons) reach(event); });
onResize(plot, draw);

/* ---------- Scores against weights trained ---------- */

/* Both scores span six points, so only the labels of the axis change. */
const budget = $('#budget'), BASE = { nbert: 75.6, acc: 83.6 };
$('#metric').addEventListener('change', ({ target }) => {
  const kind = target.value, shift = BASE[kind] - BASE.nbert;
  $$('[data-nbert]', budget).forEach(mark => {
    mark.style.setProperty('--y', mark.dataset[kind] - shift);
    if (mark.dataset.name) mark.dataset.tip = `${mark.dataset.name}|${mark.dataset[kind]}`;
  });
  $$('.tick-y', budget).forEach((tick, i) => { tick.textContent = 76 + i + shift; });
});
