/*
 * The bent word at the top of the DOTA page.
 *
 * Every letter gets a 3 by 3 grid of sampling points, as in a small convolution. On a fixed grid the points
 * stay square to the picture. When they may move, each one goes to the nearest ink of its own letter.
 * The counts are real: each point is looked up in a bitmap of the letters.
 */
import { $, $$, animate, calm, clamp, fit, mix, onResize, smooth } from 'paper';

const FACE = '"Anybody", Arial, sans-serif', MAP = 220; // letters are looked up in bitmaps with this type size
const STEP = .27; // distance between points, as a share of the type size
const sign = $('#sign'), canvas = $('canvas', sign), word = $('#word'), bend = $('#bend'), report = $('#hits');
const grids = $$('[name="grid"]', sign);

let letters = [], length = 0, moved = 0, curve = 0, stop = () => {};

/* Short words get wide letters and long words narrow ones, as a sign painter would do. */
const typeface = (count, size) => `${count < 5 ? 'extra-expanded' : count < 7 ? 'expanded' : count < 9 ? 'normal' : 'condensed'} 850 ${size}px ${FACE}`;

/* One letter: its width, its ink, and the nine points in its own frame (x from its middle, y up from the baseline). */
function cut(letter, font) {
  const sheet = document.createElement('canvas'), pad = MAP * .1, side = Math.ceil(MAP * 1.9), foot = Math.ceil(MAP * 1.05), high = Math.ceil(MAP * 1.4);
  sheet.width = side; sheet.height = high;
  const g = sheet.getContext('2d', { willReadFrequently: true });
  g.font = font;
  g.textAlign = 'center';
  g.fillText(letter, side / 2, foot);
  const wide = g.measureText(letter).width, pixels = g.getImageData(0, 0, side, high).data;
  const inked = (x, y) => { // x and y in type sizes
    const px = Math.round(x * MAP + side / 2), py = Math.round(foot - y * MAP);
    return px >= 0 && py >= 0 && px < side && py < high && pixels[(py * side + px) * 4 + 3] > 127;
  };
  let left = side, right = 0, top = high, low = 0;
  const rim = []; // the outermost ink on every tenth row, to centre the word by what you see
  for (let y = 0; y < high; y++) {
    let first = -1, last = -1;
    for (let x = 0; x < side; x++) if (pixels[(y * side + x) * 4 + 3] > 127) { if (first < 0) first = x; last = x; }
    if (first < 0) continue;
    left = Math.min(left, first); right = Math.max(right, last); top = Math.min(top, y); low = y;
    if (y % 10 === 0) for (const x of [first, last]) rim.push([(x - side / 2) / MAP, (foot - y) / MAP]);
  }
  if (left > right) [left, right, top, low] = [side / 2 - pad, side / 2 + pad, foot - MAP * .7, foot]; // a space
  const box = { left: (left - side / 2) / MAP, right: (right - side / 2) / MAP, top: (foot - top) / MAP, low: (foot - low) / MAP };
  const middle = [(box.left + box.right) / 2, (box.top + box.low) / 2];
  const points = Array.from({ length: 9 }, (_, k) => {
    const x = middle[0] + (k % 3 - 1) * (box.right - box.left) * .4, y = middle[1] + (1 - Math.floor(k / 3)) * (box.top - box.low) * .4;
    for (let r = 0; r < .6; r += .008) { // look outward in rings, and go a little past the edge
      for (let a = 0; a < 6.28; a += .008 / Math.max(r, .008)) {
        const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
        if (inked(px, py) && inked(px + .025 * Math.cos(a), py + .025 * Math.sin(a))) return [px, py];
      }
    }
    return [x, y];
  });
  if (!rim.length) rim.push([box.left, box.low], [box.right, box.top]);
  return { letter, wide: wide / MAP, inked, rim, middle, points };
}

function setWord(text) {
  const all = [...text], font = typeface(all.length, MAP), seen = {};
  letters = all.map(letter => ({ ...(seen[letter] ??= cut(letter, font)) }));
  length = letters.reduce((sum, l) => sum + l.wide, 0);
  let from = -length / 2;
  for (const l of letters) { l.at = from + l.wide / 2; from += l.wide; }
}

/* Where a spot of a letter ends up on the arc. s runs along the baseline, y up from it. Down is positive in the result. */
function place(l, x, y) {
  const turn = curve * l.at / length, cos = Math.cos(turn), sin = Math.sin(turn), k = curve / length;
  const bx = Math.abs(k) < 1e-4 ? l.at : Math.sin(turn) / k, by = Math.abs(k) < 1e-4 ? 0 : (1 - cos) / k;
  return [bx + x * cos + y * sin, by + x * sin - y * cos, turn];
}
/* The other way: which spot of the letter is at this place in the picture. */
function lookup(l, px, py) {
  const [ox, oy, turn] = place(l, 0, 0), dx = px - ox, dy = py - oy, cos = Math.cos(turn), sin = Math.sin(turn);
  return l.inked(dx * cos + dy * sin, dx * sin - dy * cos);
}

function draw() {
  const [g, w, h] = fit(canvas);
  if (!letters.length) { report.textContent = ''; return; }
  /* Fit the bent word into the plate. */
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const l of letters) for (const spot of l.rim) {
    const [px, py] = place(l, ...spot);
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const edge = clamp(w * .065, 32, 80), size = Math.min((w - 2 * edge) / (x1 - x0), (h - 2 * edge * .85) / (y1 - y0), h * .9);
  const cx = w / 2 - size * (x0 + x1) / 2, cy = h / 2 - size * (y0 + y1) / 2 + h * .02;
  const screen = ([x, y]) => [cx + x * size, cy + y * size];

  g.textAlign = 'center';
  g.font = typeface(letters.length, size);
  g.fillStyle = '#f5f8fc';
  for (const l of letters) {
    const [x, y, turn] = place(l, 0, 0);
    g.save();
    g.translate(...screen([x, y]));
    g.rotate(turn);
    g.fillText(l.letter, 0, 0);
    g.restore();
  }

  const dot = clamp(size * .026, 2.6, 7.5);
  let on = 0, all = 0;
  for (const l of letters) {
    const [mx, my] = place(l, ...l.middle);
    l.points.forEach((point, k) => {
      const square = [mx + (k % 3 - 1) * STEP, my + (Math.floor(k / 3) - 1) * STEP], [tx, ty] = place(l, ...point);
      const now = [mix(square[0], tx, moved), mix(square[1], ty, moved)], hit = letters.some(other => lookup(other, ...now));
      const [ax, ay] = screen(square), [bx, by] = screen(now);
      all++; on += hit;
      if (moved > .02) { // the offset, from the fixed grid to where the point is now
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by);
        for (const [colour, width] of [['#14389b', dot * .95], ['#ffcf33', dot * .36]]) { g.strokeStyle = colour; g.lineWidth = Math.max(1.2, width); g.stroke(); }
        g.fillStyle = '#ffcf33';
        g.fillRect(ax - dot * .36, ay - dot * .36, dot * .72, dot * .72);
      }
      g.beginPath(); g.arc(bx, by, dot, 0, 7);
      g.lineWidth = Math.max(1.6, dot * .5);
      if (hit) { g.fillStyle = '#ffcf33'; g.strokeStyle = '#14389b'; g.stroke(); g.fill(); } else { g.strokeStyle = '#ffcf33'; g.stroke(); }
    });
  }
  report.textContent = `${on} of ${all} sampling points land on a letter.`;
}

const target = () => +bend.value / 100 * 2;
const choice = () => +grids.find(input => input.checked).value;

function settle(ms = 500) {
  stop();
  const from = [curve, moved], to = [target(), choice()];
  stop = animate(ms, t => { curve = mix(from[0], to[0], smooth(t)); moved = mix(from[1], to[1], smooth(t)); draw(); });
}

word.addEventListener('input', () => { stop(); curve = target(); moved = choice(); setWord(word.value.trim()); draw(); });
bend.addEventListener('input', () => { stop(); curve = target(); moved = choice(); draw(); });
grids.forEach(input => input.addEventListener('change', () => settle()));

/* Attention maps on or off. */
$$('[name="heat"]').forEach(input => input.addEventListener('change', () => $('.signs').classList.toggle('heat', input.value === '1')));

await Promise.race([document.fonts.load(typeface(4, 100)), new Promise(done => setTimeout(done, 1500))]).catch(() => {});
setWord(word.value.trim());
sign.classList.add('drawn');
if (calm.matches) { curve = target(); moved = choice(); }
draw();
onResize(canvas, draw);
/* Once, on load: the word bends and the fixed grid loses it, then the points move onto the strokes. */
if (!calm.matches) {
  stop = animate(1300, t => { curve = target() * smooth(t); draw(); }, () => {
    const wait = setTimeout(() => settle(900), 450);
    stop = () => clearTimeout(wait);
  });
}
