/*
 * The drawings of the MARS page: the hood that is refined square by square, the strip of tape between
 * two photos, the five steps, and the charts that change with the backbone.
 */
import { $, $$, animate, calm, clamp, fit, mix, onResize, smooth, whenNear } from 'paper';

/* ---------- The quadtree ---------- */

/* The edge of the hood, traced by hand on the photo: x and y in turn, in a frame of 1024 by 768. */
const W = 1024, H = 768, SIZES = [64, 32, 16, 8, 4];
const EDGE = [91, 318, 92, 310, 94, 303, 99, 296, 105, 289, 114, 283, 124, 276, 134, 270, 144, 263, 154, 257, 164, 252, 174, 248,
  194, 242, 214, 238, 234, 234, 254, 233, 284, 231, 314, 229, 354, 228, 394, 226, 434, 225, 454, 225, 474, 227, 494, 229, 524, 233,
  554, 237, 594, 242, 634, 247, 674, 252, 714, 257, 754, 262, 794, 269, 834, 275, 874, 281, 914, 288, 954, 296, 989, 302, 984, 310,
  977, 318, 954, 323, 914, 332, 874, 342, 834, 352, 794, 362, 774, 369, 754, 376, 734, 384, 714, 393, 694, 402, 684, 408, 674, 415,
  664, 426, 654, 435, 640, 446, 628, 456, 616, 466, 606, 475, 596, 486, 586, 496, 578, 506, 570, 516, 563, 526, 556, 534, 544, 535,
  530, 537, 514, 538, 494, 540, 474, 542, 434, 543, 394, 543, 354, 542, 324, 541, 294, 539, 274, 535, 254, 528, 234, 517, 214, 504,
  202, 495, 190, 486, 178, 476, 168, 466, 166, 455, 166, 444, 158, 437, 148, 430, 136, 423, 124, 416, 115, 409, 109, 403, 109, 391,
  104, 378, 100, 367, 98, 357, 94, 346, 92, 336, 90, 326];
const edge = new Path2D();
for (let i = 0; i < EDGE.length; i += 2) edge.lineTo(EDGE[i], EDGE[i + 1]);
edge.closePath();

/* How much of a square lies inside the edge, 0 to 1. The table of sums makes each answer four lookups. */
const inside = (() => {
  const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  g.fill(edge);
  const { data } = g.getImageData(0, 0, W, H), sums = new Float64Array((W + 1) * (H + 1));
  for (let y = 1, i = 3; y <= H; y++) {
    for (let x = 1, row = 0; x <= W; x++, i += 4) {
      row += data[i] / 255;
      sums[y * (W + 1) + x] = sums[(y - 1) * (W + 1) + x] + row;
    }
  }
  const at = (x, y) => sums[y * (W + 1) + x];
  return (x, y, size) => (at(x + size, y + size) - at(x, y + size) - at(x + size, y) + at(x, y)) / size ** 2;
})();

/* A square splits when the edge runs through it. */
function grow(x, y, depth = 0) {
  const size = SIZES[depth], cover = inside(x, y, size), node = { x, y, size, depth, cover, filled: cover >= .5, kids: [] };
  if (cover > .001 && cover < .999 && depth < SIZES.length - 1) {
    const half = size / 2;
    node.kids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => grow(x + i * half, y + j * half, depth + 1));
  }
  return node;
}
const roots = [];
for (let y = 0; y < H; y += SIZES[0]) for (let x = 0; x < W; x += SIZES[0]) roots.push(grow(x, y));

/* The squares of the tree when it may only grow down to a depth. */
const leaves = depth => {
  const out = [], visit = node => (node.depth < depth && node.kids.length ? node.kids.forEach(visit) : out.push(node));
  roots.forEach(visit);
  return out;
};
const levels = SIZES.map((size, depth) => {
  const squares = leaves(depth);
  let both = 0, either = 0, grid = 0;
  for (const s of squares) {
    const area = s.size ** 2;
    if (s.filled) both += s.cover * area;
    either += (s.filled ? 1 : s.cover) * area;
  }
  for (let y = 0; y < H; y += size) for (let x = 0; x < W; x += size) grid += inside(x, y, size) >= .5;
  return { squares, count: squares.filter(s => s.filled).length, grid, overlap: both / either * 100 };
});

/* ---------- The hood at the top ---------- */

const clear = () => $('.top').classList.toggle('clear', scrollY < 8);
addEventListener('scroll', clear, { passive: true });
clear();

const car = $('#car'), canvas = $('canvas', car), detail = $('#detail'), count = $('#count');
const photo = new Image();
photo.src = car.dataset.photo;

/* Between two levels, the squares on the edge open up into four, and each of the four turns on or off. */
function hood(level) {
  const [g, w, h] = fit(canvas), k = Math.max(w / W, h / H);
  const depth = Math.min(Math.floor(level), SIZES.length - 1), t = level - depth;
  g.translate((w - W * k) / 2, (h - H * k) / 2);
  g.scale(k, k);
  const groups = [[1, []], [1 - t, []], [t, []]]; // stays, goes, comes
  const add = (group, { x, y, size }, open) => {
    const gap = Math.min(1.6 / k, size * .2) * open;
    groups[group][1].push([x + gap / 2, y + gap / 2, size - gap]);
  };
  for (const s of levels[depth].squares) {
    if (t && s.kids.length && s.depth === depth) s.kids.forEach(kid => { if (kid.filled || s.filled) add(kid.filled && s.filled ? 0 : kid.filled ? 2 : 1, kid, s.filled ? t : 1); });
    else if (s.filled) add(0, s, 1);
  }
  for (const [alpha, squares] of groups) {
    if (!squares.length || alpha <= 0) continue;
    g.save();
    g.beginPath();
    for (const [x, y, size] of squares) g.rect(x, y, size, size);
    g.clip();
    g.globalAlpha = alpha;
    g.drawImage(photo, 0, 0, W, H);
    g.restore();
  }
  g.lineWidth = 2.5 / k;
  g.lineJoin = 'round';
  g.strokeStyle = '#4db1ff';
  g.stroke(edge);
}
const say = n => n.toLocaleString('en');
function tell(level) {
  const { count: squares, grid, overlap } = levels[Math.round(level)];
  count.textContent = `${say(squares)} squares${grid > squares ? `, where a plain grid this fine needs ${say(grid)}` : ''}. They match the traced edge by ${overlap.toFixed(1)}%.`;
}
let stop = () => {};
const show = () => { hood(+detail.value); tell(+detail.value); };
photo.decode().catch(() => {}).then(() => {
  onResize(canvas, show);
  detail.addEventListener('input', () => { stop(); show(); });
  if (calm.matches) return;
  /* From coarse to fine once, with a short rest at every level. */
  stop = animate(3400, t => {
    const x = t * (SIZES.length - 1), whole = Math.min(Math.floor(x), SIZES.length - 2);
    detail.value = whole + smooth(clamp((x - whole - .4) / .6));
    show();
  });
});

/* ---------- Two pictures and a strip of tape ---------- */

const stage = $('#stage'), wipe = $('#wipe'), [under, over] = $$('img', stage);
const names = Object.fromEntries($$('#against input').map(input => [input.value, input.nextElementSibling.textContent]));
const pull = () => {
  const thumb = 48, v = wipe.value / 100;
  stage.style.setProperty('--at', `calc(${v * 100}% + ${(.5 - v) * thumb}px)`);
  wipe.setAttribute('aria-valuetext', `${wipe.value}% ${$('#left').textContent}, ${100 - wipe.value}% MARS`);
};
wipe.addEventListener('input', pull);
function pictures() {
  const id = $('#photos :checked').value, other = $('#against :checked').value, name = $('#photos :checked + img').alt;
  const file = kind => under.src.replace(/[^/]+$/, `${id}-${kind}.webp`);
  under.src = file(other);
  over.src = file('mars');
  under.alt = `${name}: ${names[other]}`;
  over.alt = `${name}: outline from MARS`;
  $('#left').textContent = names[other];
  $$('#says p').forEach(p => { p.hidden = p.dataset.for !== id; });
  pull();
}
$('#photos').addEventListener('change', pictures);
$('#against').addEventListener('change', pictures);
pictures();

/* ---------- Five steps ---------- */

const walk = $('#walk'), view = walk.parentElement, steps = $$('.steps li');
const BLUE = '#2a86ea', LIGHT = '#9bd2ff', DIM = [0, .46, .56, .88, 0];
const rough = levels[1].squares.filter(s => s.depth === 1 || !s.kids.length);
const doubtful = rough.filter(s => s.depth === 1 && s.kids.length);
const middle = [W * .53, H * .5], turn = s => Math.atan2(s.y + s.size / 2 - middle[1], s.x + s.size / 2 - middle[0]);
const around = new Map([...doubtful].sort((a, b) => turn(a) - turn(b)).map((s, i, all) => [s, i / all.length])); // the marks run around the edge
const nodes = doubtful.flatMap(s => s.kids.map((kid, i) => ({ ...kid, from: s, right: i % 2, low: i >> 1 })));
const COLUMNS = 26, PITCH = 32, rowsHigh = Math.ceil(nodes.length / COLUMNS) * PITCH;
nodes.forEach((n, i) => {
  n.sx = (W - COLUMNS * PITCH) / 2 + (i % COLUMNS) * PITCH + (PITCH - 20) / 2;
  n.sy = (H - rowsHigh) / 2 + Math.floor(i / COLUMNS) * PITCH + (PITCH - 20) / 2;
  n.late = i / nodes.length;
});
/* A value that starts and ends later for the members at the end of a row. */
const each = (t, late, spread = .5) => smooth(clamp((t * (1 + spread) - late * spread)));

let asking = Math.floor(nodes.length * .4), glow = 0;
function scene(p) {
  const [g, w] = fit(walk), k = w / W, whole = Math.min(Math.floor(p), 3), t = p - whole;
  const [mark, split, line, back] = [0, 1, 2, 3].map(i => clamp(p - i));
  g.scale(k, k);
  g.drawImage(photo, 0, 0, W, H);
  g.fillStyle = '#1c0906';
  g.globalAlpha = mix(DIM[whole], DIM[whole + 1], smooth(t));
  g.fillRect(0, 0, W, H);

  /* The rough mask and its box. */
  const gap = 1.6 / k;
  g.fillStyle = BLUE;
  for (const s of rough) {
    if (!s.filled) continue;
    const on = around.has(s) ? .6 * (1 - each(mark, around.get(s))) : mix(.6, .34, smooth(mark));
    g.globalAlpha = on * (1 - smooth(line));
    g.fillRect(s.x + gap / 2, s.y + gap / 2, s.size - gap, s.size - gap);
  }
  if (mark < 1) {
    g.globalAlpha = 1 - smooth(mark);
    g.strokeStyle = LIGHT;
    g.lineWidth = 3 / k;
    g.strokeRect(76, 211, 928, 346);
  }

  /* The doubtful squares: marked, split, lined up, given a label, put back. */
  const out = smooth(clamp((back - .86) / .14));
  if (mark > 0 && out < 1) {
    for (const n of nodes) {
      const seen = each(mark, around.get(n.from)), away = each(line, n.late) * (1 - each(clamp((back - .4) / .5), n.late, .3));
      const decided = each(clamp(back / .4), n.late, .8), open = 1.5 * gap * each(split, around.get(n.from));
      const x = mix(n.x, n.sx, away), y = mix(n.y, n.sy, away) - Math.sin(away * Math.PI) * 40 * (n.late - .5), size = mix(n.size, 20, away);
      g.globalAlpha = seen * (n.filled ? 1 : 1 - decided * .82) * (1 - out);
      g.fillStyle = decided > .5 && n.filled ? BLUE : '#fff';
      /* Four that still belong together touch on the inside, and have a gap only around them. */
      const left = n.right ? open : gap, top = n.low ? open : gap;
      g.fillRect(x + left / 2, y + top / 2, size - (gap + open) / 2, size - (gap + open) / 2);
    }
  }

  /* One square asks all the others. */
  if (glow > 0) {
    const a = nodes[asking];
    g.lineWidth = 1.1 / k;
    g.strokeStyle = LIGHT;
    g.globalAlpha = .3 * glow;
    g.beginPath();
    nodes.forEach(n => { g.moveTo(a.sx + 10, a.sy + 10); g.lineTo(n.sx + 10, n.sy + 10); });
    g.stroke();
    g.globalAlpha = glow;
    g.fillStyle = BLUE;
    g.fillRect(a.sx - 5, a.sy - 5, 30, 30);
  }

  /* The new mask. */
  if (out > 0) {
    g.globalAlpha = .6 * out;
    g.fillStyle = BLUE;
    g.fill(edge);
    g.globalAlpha = out;
    g.lineWidth = 3 / k;
    g.lineJoin = 'round';
    g.strokeStyle = LIGHT;
    g.stroke(edge);
  }
  g.globalAlpha = 1;
}

/* Which step is being read: each step rests for half of its height, and changes over in the other half. */
const twoColumns = matchMedia('(min-width: 900px)');
function reading() {
  const line = twoColumns.matches ? innerHeight * .52 : (view.getBoundingClientRect().bottom + innerHeight) / 2;
  const middles = steps.map(step => { const box = step.getBoundingClientRect(); return box.top + box.height / 2; });
  const next = middles.findIndex(y => y > line);
  if (next === 0) return 0;
  if (next < 0) return steps.length - 1;
  return next - 1 + smooth(clamp(((line - middles[next - 1]) / (middles[next] - middles[next - 1]) - .22) / .56));
}
let at = 0, frame = 0, seen = false, asked = 0;
function step(now) {
  frame = 0;
  const goal = reading();
  at = calm.matches ? Math.round(goal) : Math.abs(goal - at) < .003 ? goal : mix(at, goal, .16);
  steps.forEach((item, i) => item.classList.toggle('now', i === Math.round(at)));
  const lined = Math.abs(at - 3) < .02;
  glow = calm.matches ? +lined : clamp(glow + (lined ? .05 : -.12));
  if (lined && !calm.matches && now - asked > 1500) { asked = now; asking = Math.floor(Math.random() * nodes.length); glow = .15; }
  scene(at);
  if (seen && !calm.matches && (at !== goal || lined || glow > 0)) wake();
}
const wake = () => { frame ||= requestAnimationFrame(step); };
whenNear(view, () => {
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(walk);
  addEventListener('scroll', wake, { passive: true });
  onResize(walk, wake);
});

/* ---------- Charts for one backbone at a time ---------- */

$('#net').addEventListener('change', ({ target }) => {
  const net = target.value;
  $$('#sizes [data-50]').forEach(mark => {
    const value = mark.dataset[net];
    mark.style.setProperty('--x', value);
    if (mark.dataset.name) mark.dataset.tip = `${mark.dataset.name}|${value}`; else mark.textContent = value;
  });
  $$('#speed [data-50]').forEach(mark => {
    const [fps, ap] = mark.dataset[net].split(' ');
    mark.style.setProperty('--x', fps);
    mark.style.setProperty('--y', ap);
    if (mark.dataset.name) mark.dataset.tip = `${mark.dataset.name}|${ap} at ${fps} images per second`;
  });
  const dots = $$('#speed .dot').map(dot => dot.dataset.tip.replace('|', ': '));
  $('#speed').setAttribute('aria-label', `AP against images per second with ResNet-${net}. ${dots.join('. ')}.`);
  $('#sizes').setAttribute('aria-label', `AP by size of the damage with ResNet-${net}. ${$$('#sizes .dumbbell:not(.axis)').map(row => `${$('b', row).textContent}: ${$$('.dot', row).map(dot => dot.dataset.tip.replace('|', ' ')).join(', ')}`).join('. ')}.`);
});
