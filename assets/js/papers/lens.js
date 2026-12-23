/*
 * The optics of the lens page. A lens under stress sits between two polarizing filters, and every pixel
 * is worked out from three things: the angle of each filter, the strength of the stress and its direction.
 *
 *   1. Colour    what white light becomes when one half of it falls behind the other
 *   2. Lens      the stress in a good lens, around a circle and along a line, on the graphics chip
 *   3. Page      the lens at the top, the ruler, the four steps, the tray of 400
 */
import { $, $$, animate, calm, clamp, fit, mix, onResize, shader, smooth, whenNear, whenSeen } from 'paper';

/* ---------- 1. Colour ---------- */

/* How the eye takes in each wavelength: the fits to the CIE 1931 curves by Wyman, Sloan and Shirley (2013). */
const bell = (x, middle, left, right) => Math.exp(-.5 * ((x - middle) / (x < middle ? left : right)) ** 2);
const seen = nm => [
  1.056 * bell(nm, 599.8, 37.9, 31) + .362 * bell(nm, 442, 16, 26.7) - .065 * bell(nm, 501.1, 20.4, 26.2),
  .821 * bell(nm, 568.8, 46.9, 40.5) + .286 * bell(nm, 530.9, 16.3, 31.1),
  1.217 * bell(nm, 437, 11.8, 36) + .681 * bell(nm, 459, 26, 13.8),
];
const screen = ([x, y, z]) => [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z];
const lamp = Array.from({ length: 65 }, (_, i) => 390 + i * 5).map(nm => [nm, screen(seen(nm))]);
const white = [0, 1, 2].map(c => lamp.reduce((sum, [, rgb]) => sum + rgb[c], 0));

/* The light that passes crossed filters, for every 4 nm that one half is behind. Linear red, green, blue. */
const STEP = 4, COUNT = 512, tints = new Float32Array(COUNT * 4);
for (let i = 0; i < COUNT; i++) {
  const t = [0, 0, 0];
  for (const [nm, rgb] of lamp) for (let c = 0; c < 3; c++) t[c] += rgb[c] / white[c] * Math.sin(Math.PI * i * STEP / nm) ** 2;
  const gray = .2126 * t[0] + .7152 * t[1] + .0722 * t[2];
  t.forEach((v, c) => { tints[i * 4 + c] = mix(v, gray, .06); }); // a little gray keeps the purest colours inside what a screen can show
}
const encode = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
const DARK = .0024, BRIGHT = .86; // light through crossed and through parallel filters
const tint = behind => { const i = clamp(Math.round(behind / STEP), 0, COUNT - 1) * 4; return `rgb(${[0, 1, 2].map(c => Math.round(encode(clamp(tints[i + c] * BRIGHT)))).join(' ')})`; };

/* ---------- 2. Lens ---------- */

const RIM = 920; // nm behind at the rim, the same order of colours as in photos of real lenses
const light = angle => mix(DARK, BRIGHT, Math.cos(angle) ** 2);

const LENS = `#version 300 es
precision highp float;
uniform vec2 box, grid;
uniform float first, second, rim, field;
uniform vec4 circle, line; // where, how big or at what angle, how strong
uniform sampler2D tints;
out vec4 color;

vec3 tint(float behind) {
  float i = min(behind / ${STEP}., ${COUNT - 2}.);
  return mix(texelFetch(tints, ivec2(int(i), 0), 0).rgb, texelFetch(tints, ivec2(int(i) + 1, 0), 0).rgb, fract(i));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

/* Stress as a vector: its length is its strength, and it points at twice the angle of its direction. */
vec2 stress(vec2 p, vec4 circle, vec4 line) {
  vec2 s = rim * vec2(p.x * p.x - p.y * p.y, 2. * p.x * p.y) + vec2(7., -5.);

  /* Around a round flaw the stress falls with the square of the distance. Inside it there is none of its own. */
  vec2 d = p - circle.xy;
  float far = dot(d, d), edge = circle.z * circle.z;
  s += circle.w * edge * vec2(d.x * d.x - d.y * d.y, 2. * d.x * d.y) / max(far * far, 1e-6) * smoothstep(edge * .86, edge * 1.1, far);

  /* A thin flaw: strong along the line, and gathered at its two ends. */
  float c = cos(line.z), t = sin(line.z), reach = .24;
  vec2 q = p - line.xy;
  q = vec2(c * q.x + t * q.y, c * q.y - t * q.x);
  vec2 w = vec2(q.x * q.x - q.y * q.y - reach * reach, -2. * q.x * q.y);
  vec2 ends = 2. * reach * vec2(w.x, -w.y) / (dot(w, w) + .0006);
  float strip = exp(-q.y * q.y / .00042) * smoothstep(reach + .03, reach - .05, abs(q.x));
  vec2 own = ends * .05 + vec2(strip * 1.25, 0.);
  s += line.w * vec2(cos(2. * line.z) * own.x - sin(2. * line.z) * own.y, sin(2. * line.z) * own.x + cos(2. * line.z) * own.y);
  return s;
}

void main() {
  vec2 cell = gl_FragCoord.xy / box * grid, p = fract(cell) * 2. - 1.;
  float pixel = 2. * grid.y / box.y, r;
  vec4 round = circle, thin = line;
  if (grid.y > 1.) { // the tray: every lens has its own flaw, or none
    vec2 id = floor(cell);
    float luck = hash(id + 3.), way = hash(id + 9.) * 6.283, off = .25 + .4 * hash(id + 5.);
    vec2 at = off * vec2(cos(way), sin(way));
    round = vec4(at, .22, luck > .62 && luck < .82 ? 620. : 0.);
    thin = vec4(at, way, luck >= .82 ? 420. : 0.);
    p *= 1.16;
    pixel *= 1.16;
  } else p *= 1.012;
  r = length(p);
  vec2 s = stress(p, round, thin);
  float behind = length(s), a = first * 2., b = second * 2.;
  vec2 way = s / max(behind, 1e-4);
  float through = (way.y * cos(a) - way.x * sin(a)) * (way.y * cos(b) - way.x * sin(b));
  vec3 c = vec3(field) - through * tint(behind) * ${BRIGHT};
  c = mix(c, vec3(mix(.2, .3, field)), .5 * smoothstep(.965, .985, r)); // the polished edge
  c = clamp(c, 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  float in_ = 1. - smoothstep(1. - pixel, 1., r);
  color = vec4(c * in_, in_);
}`;

const chip = (() => { try { return shader(document.createElement('canvas'), LENS, { alpha: true }); } catch { return null; } })();
if (chip) {
  const { gl, program, at } = chip;
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, COUNT, 1, 0, gl.RGBA, gl.FLOAT, tints);
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
}
const HOME = { circle: [-.4, -.34], line: [.16, .56] };
const good = { kind: 'good', at: [0, 0], power: 0, first: 0, second: Math.PI / 2 };

/* Draw one lens, or a grid of them, into a box of another canvas. */
function draw(g, x, y, w, h, lens = good, grid = [1, 1], finer = 1) {
  const { gl, at } = chip, { a, d } = g.getTransform(), pw = Math.max(1, Math.round(w * a * finer)), ph = Math.max(1, Math.round(h * d * finer));
  if (gl.canvas.width !== pw || gl.canvas.height !== ph) { gl.canvas.width = pw; gl.canvas.height = ph; }
  gl.viewport(0, 0, pw, ph);
  gl.uniform2f(at('box'), pw, ph);
  gl.uniform2f(at('grid'), ...grid);
  gl.uniform1f(at('rim'), RIM * (lens.load ?? 1));
  gl.uniform1f(at('first'), lens.first);
  gl.uniform1f(at('second'), lens.second);
  gl.uniform1f(at('field'), light(lens.second - lens.first));
  gl.uniform4f(at('circle'), ...lens.at, .2, lens.kind === 'circle' ? 640 * lens.power : 0);
  gl.uniform4f(at('line'), ...lens.at, 1.12, lens.kind === 'line' ? 430 * lens.power : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  g.drawImage(gl.canvas, x, y, w, h);
}

/* ---------- 3. Page ---------- */

const bar = $('.top'), hero = $('#hero');
const clear = () => bar.classList.toggle('clear', scrollY < 8);
addEventListener('scroll', clear, { passive: true });
clear();

/* The field behind the lens is the light that passes both filters. In dark mode the whole page is behind them, and
   the text turns black or white to match. */
function field(angle) {
  const v = light(angle), level = Math.round(encode(v)), bright = v > .18;
  hero.style.setProperty('--angle', `${angle * 180 / Math.PI}deg`);
  for (const part of [hero, bar]) {
    part.style.setProperty('--field', `rgb(${level} ${level} ${level})`);
    part.style.setProperty('--on-field', bright ? '#000' : '#fff'); // at least 4.5 to 1, even at the grayest point
    part.style.setProperty('--ring', bright ? '#0b57a8' : '#6cc4ff');
  }
}

if (!chip) { // no graphics chip: the pictures in the page stay
  field(Math.PI / 2);
  $$('.live, #says, .shot:not(.net)').forEach(part => { part.hidden = true; });
} else {
  $$('.glass').forEach(box => box.classList.add('drawn'));

  /* The lens at the top. */
  const canvas = $('#lens'), angle = $('#angle'), lens = { ...good };
  const show = () => {
    lens.second = angle.value * Math.PI / 180;
    field(lens.second);
    $('[for=angle] ~ output').textContent = `${Math.round(angle.value)}°`;
    const [g, w, h] = fit(canvas);
    draw(g, 0, 0, w, h, lens);
  };
  let rest = () => {};
  angle.addEventListener('input', () => { rest(); lens.load = 1; show(); });
  onResize(canvas, show);

  let settle = () => {};
  $('#kind').addEventListener('change', ({ target }) => {
    lens.kind = target.value;
    lens.at = [...HOME[target.value] ?? [0, 0]];
    canvas.classList.toggle('held', lens.kind !== 'good');
    $('#says').textContent = target.dataset.say;
    settle();
    settle = animate(700, t => { lens.power = smooth(t); show(); });
  });
  const place = (x, y) => {
    const far = Math.hypot(x, y), most = .8;
    lens.at = far > most ? [x / far * most, y / far * most] : [x, y];
    show();
  };
  let hold = null;
  canvas.addEventListener('pointerdown', event => {
    if (lens.kind === 'good') return;
    canvas.setPointerCapture(event.pointerId);
    hold = true;
    drag(event);
  });
  const drag = event => {
    if (!hold) return;
    const box = canvas.getBoundingClientRect();
    place((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
  };
  canvas.addEventListener('pointermove', drag);
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { hold = null; });
  canvas.addEventListener('keydown', event => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!way || lens.kind === 'good') return;
    event.preventDefault();
    place(lens.at[0] + way[0] * .05, lens.at[1] + way[1] * .05);
  });

  /* In light mode the page opens with parallel filters. Then the second one turns, the light goes out and the stress
     appears. In dark mode the filters are crossed from the start, so nothing flashes: there the stress itself grows. */
  if (calm.matches) show();
  else if (isDark()) rest = animate(3000, t => { lens.load = smooth(t); show(); });
  else rest = animate(3000, t => { angle.value = 90 * smooth(clamp((t - .18) / .82)); show(); });

  /* The ruler, and the lens that is read with it. */
  whenNear($('#light'), () => {
    const probe = $('#probe'), turn = $('#turn'), mark = $('#mark'), dial = $('#behind');
    let point = [.354, .354];
    $('#strip').style.background = `linear-gradient(90deg, ${Array.from({ length: 101 }, (_, i) => `${tint(i * 10)} ${i}%`).join(', ')})`;
    const read = () => {
      const [g, w, h] = fit(probe), first = turn.value * Math.PI / 180;
      draw(g, 0, 0, w, h, { ...good, first, second: first + Math.PI / 2 });
      const behind = Math.round(RIM * (point[0] ** 2 + point[1] ** 2)), x = (point[0] + 1) / 2 * w, y = (1 - point[1]) / 2 * h;
      g.lineWidth = 6; g.strokeStyle = '#08080a';
      g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke();
      g.lineWidth = 3; g.strokeStyle = '#fff';
      g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke();
      mark.style.setProperty('--x', behind);
      dial.value = behind;
      $('output', mark).textContent = `${behind} nm`;
      $('[for=turn] ~ output').textContent = `${turn.value}°`;
      $('#glass2').style.setProperty('--angle', `${+turn.value + 90}deg`);
    };
    onResize(probe, read);
    turn.addEventListener('input', read);
    const aim = event => {
      const box = probe.getBoundingClientRect(), x = (event.clientX - box.left) / box.width * 2 - 1, y = 1 - (event.clientY - box.top) / box.height * 2;
      const far = Math.max(1, Math.hypot(x, y) / .985);
      point = [x / far, y / far];
      read();
    };
    probe.addEventListener('pointermove', aim);
    probe.addEventListener('pointerdown', aim);
    /* The other way round: the marker on the ruler moves the ring in or out along its spoke. */
    dial.addEventListener('input', () => {
      const old = Math.hypot(...point), far = Math.min(.985, Math.sqrt(dial.value / RIM));
      point = old > .01 ? point.map(v => v / old * far) : [far * Math.SQRT1_2, far * Math.SQRT1_2];
      read();
    });
  });

  /* The four steps, on a lens of your choice. */
  whenNear($('#machine'), () => {
    const raw = $('#raw'), tiny = $('#tiny'), vary = $('#vary');
    const chosen = () => { const kind = $('#send :checked').value; return { ...good, kind, at: HOME[kind] ?? [0, 0], power: 1 }; };
    const big = Object.assign(document.createElement('canvas'), { width: 224, height: 224 }), b = big.getContext('2d');
    const chance = (from, to) => from + Math.random() * (to - from);
    let versions = [];
    /* The same ranges as in the code: turned by up to 45 degrees, moved by .3 and .1, sheared by .2, zoomed by .2. */
    const roll = () => { versions = Array.from({ length: 9 }, () => [chance(-45, 45) * Math.PI / 180, chance(-.3, .3) * 28, chance(-.1, .1) * 28, chance(-.2, .2), chance(.8, 1.2), chance(.8, 1.2), Math.random() < .5 ? -1 : 1]); };
    const steps = () => {
      const lens = chosen();
      const [g, w, h] = fit(raw), r = w * .33, x = w * .46, y = h * .53;
      g.fillStyle = '#08080a';
      g.fillRect(0, 0, w, h);
      draw(g, x - r, y - r, r * 2, r * 2, lens);
      g.strokeStyle = '#f4f5f5';
      g.lineWidth = 2;
      g.setLineDash([7, 6]);
      g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke();
      g.setLineDash([]);
      const s = r + 14, arm = 16;
      g.beginPath();
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + i * (s - arm), y + j * s); g.lineTo(x + i * s, y + j * s); g.lineTo(x + i * s, y + j * (s - arm)); }
      g.stroke();

      b.fillStyle = '#000';
      b.fillRect(0, 0, 224, 224);
      draw(b, 0, 0, 224, 224, lens);
      const t = tiny.getContext('2d');
      t.imageSmoothingQuality = 'high';
      t.drawImage(big, 0, 0, 28, 28);
      $('#seen').setAttribute('href', tiny.toDataURL());

      const v = vary.getContext('2d');
      v.clearRect(0, 0, 88, 88);
      versions.forEach(([turned, dx, dy, shear, zx, zy, flip], i) => {
        v.save();
        v.beginPath();
        v.rect(i % 3 * 30, Math.floor(i / 3) * 30, 28, 28);
        v.clip();
        v.fillStyle = '#000';
        v.fill();
        v.translate(i % 3 * 30 + 14 + dx, Math.floor(i / 3) * 30 + 14 + dy);
        v.rotate(turned);
        v.transform(1, 0, -Math.sin(shear), Math.cos(shear), 0, 0);
        v.scale(zx * flip, zy);
        v.drawImage(tiny, -14, -14);
        v.restore();
      });
    };
    roll();
    onResize(raw, steps);
    $('#send').addEventListener('change', steps);
    $('#again').addEventListener('click', () => { roll(); steps(); });
  });

  /* 400 lenses. Nine are sorted wrong. */
  const WRONG = [46, 71, 113, 161, 163, 259, 274, 343, 359];
  whenNear($('#result'), () => {
    const tray = $('#tray');
    let shown = calm.matches ? 1 : 0;
    const fill = () => {
      const [g, w, h] = fit(tray), columns = w / h > 2 ? 40 : 20, rows = 400 / columns, cell = w / columns;
      const circle = (x, y, r) => { g.beginPath(); g.arc((x + .5) * cell, (y + .5) * cell, r * cell, 0, 7); };
      g.fillStyle = '#08080a'; // each lens between its two filters; in dark mode the page has the same colour
      for (let i = 0; i < 400; i++) { circle(i % columns, Math.floor(i / columns), .48); g.fill(); }
      draw(g, 0, 0, w, h, good, [columns, rows], devicePixelRatio < 2 ? 2 : 1);
      WRONG.forEach((place, i) => {
        const on = smooth(clamp(shown * 9 - i));
        if (!on) return;
        for (const [colour, wide] of [['#08080a', .24], ['#fff', .09]]) { // a white ring with a dark edge
          g.globalAlpha = on;
          g.strokeStyle = colour;
          g.lineWidth = Math.max(wide * 22, cell * wide);
          circle(place * 7 % columns, Math.floor(place / columns), mix(1.1, .52, on));
          g.stroke();
        }
      });
      g.globalAlpha = 1;
    };
    onResize(tray, fill);
    if (!calm.matches) whenSeen(tray, () => animate(1600, t => { shown = t; fill(); }), .4);
  });
}
