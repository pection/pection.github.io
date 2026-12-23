/*
 * Draws what you see through the round lenses on this site. No libraries.
 *
 *   1. Colour     one scale for every lens, taken from optics
 *   2. Squares    a quadtree: squares that split only where there is an edge
 *   3. Hero       the name, the portrait, the loupe and the detail slider
 *   4. Figures    the "Selected work" lenses
 *   5. Page       small behaviour: the name in the bar, the light and dark switch, the copy button
 */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const FONT = '"Atkinson Next", "Atkinson Fallback", Arial, sans-serif'; // the same list as in lenses.css
  const fontLoaded = () => document.fonts.load(`800 100px ${FONT}`).catch(() => {});
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);

  /* Call draw(t) every frame while t goes from 0 to 1. Returns a function that stops it.
     With reduced motion it goes straight to the end. */
  function animate(ms, draw) {
    if (calm.matches) { draw(1); return () => {}; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = clamp((now - start) / ms);
      draw(t);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }

  /* A short break between heavy steps, so the page keeps reacting to the reader. */
  const pause = () => new Promise(done => setTimeout(done));

  function offscreen(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return [canvas.getContext('2d', { willReadFrequently: true }), canvas];
  }

  /* Match a canvas to its box on screen. Returns a context that draws in CSS pixels, and the box size. */
  function fit(canvas) {
    const size = canvas.clientWidth;
    const pixels = Math.round(size * Math.min(devicePixelRatio || 1, 2));
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    const g = canvas.getContext('2d');
    g.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
    g.globalAlpha = 1;
    return [g, size];
  }

  /* Zooming the page changes how many pixels a canvas needs, even when its size stays the same. */
  function onZoom(redraw) {
    let ratio = devicePixelRatio;
    addEventListener('resize', () => {
      if (devicePixelRatio === ratio) return;
      ratio = devicePixelRatio;
      redraw();
    });
  }


  /* ---------- 1. Colour ---------- */

  /* Stressed glass between two crossed polarizers shows these colours, in this order, as the
     path difference between the two light waves grows: 0, 25, 50 ... 900 nanometres.
     Computed from sin²(π · difference / wavelength) for daylight, not picked by eye. */
  const FRINGE = ('000000 202732 445062 64748b 8194af 9bb0cc b2c8e3 c7dcf4 d8ecfd e6f6ff f2fefb faffef fffddc '
    + 'fff4c2 ffe9a4 fad97d f1c34e e5aa00 d38c00 c16830 aa3d66 8a008d 6300a2 3c23d1 0058d3 007bdc 009bec 00b8f8 '
    + '00d1fc 59e4f0 83f3de a6fcc5 c1ffa4 daff80 f0fb54 fff01a ffd700')
    .split(' ').map(hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)));

  function fringe(nm) {
    const x = clamp(nm / 25, 0, FRINGE.length - 1);
    const i = Math.min(Math.floor(x), FRINGE.length - 2);
    return FRINGE[i].map((c, k) => mix(c, FRINGE[i + 1][k], x - i));
  }
  const paint = nm => `rgb(${fringe(nm).map(Math.round).join(' ')})`;

  /* Big squares sit deep inside a shape, small ones on its edge. Glass colours run the same way:
     pale in the middle, then yellow, magenta and blue toward the rim. */
  const GLASS = { 64: paint(215), 32: paint(300), 16: paint(365), 8: paint(440), 4: paint(515), 2: paint(625) };


  /* ---------- 2. Squares ---------- */

  /* look(x, y, size) describes one square and says if an edge runs through it.
     If so, split it into four and look again, down to the smallest size allowed. */
  function split(look, x, y, size, smallest, out) {
    const square = look(x, y, size);
    if (!square.edge || size <= smallest) {
      out.push({ x, y, size, ...square });
      return;
    }
    const half = size / 2;
    split(look, x, y, half, smallest, out);
    split(look, x + half, y, half, smallest, out);
    split(look, x, y + half, half, smallest, out);
    split(look, x + half, y + half, half, smallest, out);
  }

  function quadtree(look, w, h, biggest, smallest) {
    const out = [];
    for (let y = 0; y < h; y += biggest) {
      for (let x = 0; x < w; x += biggest) split(look, x, y, biggest, smallest, out);
    }
    return out;
  }

  /* Average of any square of an image in constant time, using a summed-area table. */
  function averages(w, h, valueAt) {
    const row = w + 1;
    const sum = new Float64Array(row * (h + 1));
    for (let y = 0; y < h; y++) {
      let run = 0;
      for (let x = 0; x < w; x++) {
        run += valueAt(y * w + x);
        sum[(y + 1) * row + x + 1] = sum[y * row + x + 1] + run;
      }
    }
    return (x, y, size) => {
      const x0 = Math.min(w, x), x1 = Math.min(w, x + size);
      const y0 = Math.min(h, y) * row, y1 = Math.min(h, y + size) * row;
      return (sum[y1 + x1] - sum[y0 + x1] - sum[y1 + x0] + sum[y0 + x0]) / (size * size);
    };
  }

  /* Squares of a shape drawn on a canvas. "cover" is how much of the square the shape fills. */
  function shapeSquares(g, w, h, sizes) {
    const pixels = g.getImageData(0, 0, w, h).data;
    const coverage = averages(w, h, i => pixels[i * 4 + 3] / 255);
    const look = (x, y, size) => {
      const cover = coverage(x, y, size);
      return { cover, edge: cover > .002 && cover < .998 };
    };
    return sizes.map(smallest => quadtree(look, w, h, sizes[0], smallest));
  }

  /* Squares of a photo: split where the brightness varies, fill with the average colour. */
  function photoSquares(photo, n, sizes) {
    const [g] = offscreen(n, n);
    g.drawImage(photo, 0, 0, n, n);
    const pixels = g.getImageData(0, 0, n, n).data;
    const light = i => pixels[i * 4] * .3 + pixels[i * 4 + 1] * .59 + pixels[i * 4 + 2] * .11;
    const [red, green, blue] = [0, 1, 2].map(k => averages(n, n, i => pixels[i * 4 + k]));
    const mean = averages(n, n, light), meanSquare = averages(n, n, i => light(i) ** 2);
    const look = (x, y, size) => ({
      edge: meanSquare(x, y, size) - mean(x, y, size) ** 2 > 25,
      color: `rgb(${Math.round(red(x, y, size))} ${Math.round(green(x, y, size))} ${Math.round(blue(x, y, size))})`,
    });
    return sizes.map(smallest => quadtree(look, n, n, sizes[0], smallest));
  }

  /* How well the squares match the true shape: intersection over union. */
  function overlap(squares) {
    let both = 0, either = 0;
    for (const { size, cover } of squares) {
      const area = size * size;
      if (cover >= .5) { both += cover * area; either += area; } else either += cover * area;
    }
    return both / either;
  }

  /* Levels can sit between two whole numbers: 2.3 is level 2 with 30% of level 3 over it. */
  function between(level, draw) {
    const whole = Math.floor(level), part = level - whole;
    draw(whole, 1);
    if (part > 0) draw(whole + 1, part);
  }


  /* ---------- 3. Hero ---------- */

  async function hero() {
    const home = $('.lens-home');
    if (!home) return; // another page, or no photo set
    const stage = $('.hero-stage'), name = $('h1', stage), loupe = $('.loupe', stage);
    const photo = $('img', home), slider = $('#detail'), report = $('#detail-report');
    const SIZES = [64, 32, 16, 8, 4, 2], FINEST = SIZES.length - 1, FACE = 256;

    await Promise.allSettled([fontLoaded(), photo.decode()]);
    const face = photo.naturalWidth ? photoSquares(photo, FACE, SIZES.slice(0, FINEST)) : null;
    await pause();

    let unit, area, letters, seat, detail = FINEST, stop = () => {};

    /* Read each letter from where the browser placed it, then build its squares. The squares scale
       with the type, so a phone and a desktop get the same tree. */
    function measure() {
      const from = stage.getBoundingClientRect(), box = name.getBoundingClientRect();
      const type = parseFloat(getComputedStyle(name).fontSize);
      unit = type * .295 / SIZES[0];
      area = {
        x: box.left - from.left, y: box.top - from.top,
        w: Math.max(1, Math.ceil(box.width / unit)), h: Math.max(1, Math.ceil((box.height + type * .1) / unit)), // 1 if hidden
      };
      const [g] = offscreen(area.w, area.h);
      g.font = `800 ${type / unit}px ${FONT}`;
      for (const line of name.children) {
        const mark = line.appendChild(document.createElement('i')); // an empty inline block sits on the baseline
        mark.style.cssText = 'display:inline-block;width:0;height:0';
        const baseline = (mark.getBoundingClientRect().bottom - box.top) / unit;
        mark.remove();
        const text = line.firstChild, range = document.createRange();
        for (let i = 0; i < text.length; i++) {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          g.fillText(text.data[i], (range.getBoundingClientRect().left - box.left) / unit, baseline);
        }
      }
      letters = shapeSquares(g, area.w, area.h, SIZES);
      seat = { x: home.offsetLeft, y: home.offsetTop, size: home.offsetWidth };
    }

    function drawFace(g, level, alpha) {
      if (!face) return;
      g.globalAlpha = alpha;
      if (level >= FINEST) { g.drawImage(photo, seat.x, seat.y, seat.size, seat.size); return; }
      const scale = seat.size / FACE;
      for (const { x, y, size, color } of face[level]) {
        g.fillStyle = color;
        g.fillRect(seat.x + x * scale, seat.y + y * scale, size * scale - .7, size * scale - .7);
      }
    }

    function drawLetters(g, level, alpha, view, empties) {
      for (const square of letters[level]) {
        const x = area.x + square.x * unit, y = area.y + square.y * unit, size = square.size * unit;
        if (x > view.x + view.size || y > view.y + view.size || x + size < view.x || y + size < view.y) continue;
        if (square.cover >= .5) {
          g.globalAlpha = alpha;
          g.fillStyle = GLASS[square.size];
          const gap = Math.min(1, size * .16);
          g.fillRect(x, y, size - gap, size - gap);
        } else if (empties && square.size >= 8) {
          g.globalAlpha = alpha * empties;
          g.strokeStyle = 'rgb(255 255 255 / .13)';
          g.strokeRect(x + .5, y + .5, size - 1, size - 1);
        }
      }
    }

    /* Everything under a lens whose top left corner is at x, y on the stage. */
    function look(lens, x, y, { face: faceLevel, name: nameLevel, empties }) {
      const [g, size] = fit($('canvas', lens)), view = { x, y, size };
      g.fillStyle = '#000';
      g.fillRect(0, 0, size, size);
      g.translate(-x, -y);
      if (x + size > seat.x && y + size > seat.y) between(faceLevel, (level, alpha) => drawFace(g, level, alpha));
      between(nameLevel, (level, alpha) => drawLetters(g, level, alpha, view, empties));
    }

    const rest = () => look(home, seat.x, seat.y, { face: detail, name: detail, empties: 0 });

    /* Once, on load: the lens crosses the name, stops on the right, and the portrait comes into focus. */
    function arrive() {
      const from = { x: -seat.size, y: area.y + (area.h * unit - seat.size) / 2 };
      stop = animate(1900, t => {
        const across = smooth(clamp(t / .68)), down = smooth(clamp((t - .3) / .38));
        const x = mix(from.x, seat.x, across), y = mix(from.y, seat.y, down);
        home.style.translate = `${x - seat.x}px ${y - seat.y}px`;
        home.style.setProperty('--turn', `${mix(-180, 0, across)}deg`);
        look(home, x, y, { face: clamp((t - .5) / .5) * FINEST, name: FINEST, empties: 1 - across });
      });
    }

    function land() {
      stop();
      home.style.translate = '';
      home.style.setProperty('--turn', '0deg');
    }

    function count() {
      const level = +slider.value, even = area.w * area.h / SIZES[level] ** 2;
      const write = n => Math.round(n).toLocaleString('en');
      report.textContent = `Here it takes ${write(letters[level].length)} squares. An even grid would need ${write(even)}.`;
      slider.setAttribute('aria-valuetext', `Level ${level + 1} of ${SIZES.length}`);
    }

    slider.addEventListener('input', () => {
      land();
      const from = detail, to = +slider.value;
      stop = animate(260, t => { detail = mix(from, to, t); rest(); });
      count();
    });

    /* The loupe opens where the pointer touches the name. For a finger it sits higher and shows what the finger
       hides. It stops at the bar and at the sides of the page, so it is never cut off. */
    const bar = $('.bar');
    let queued = null;
    function inspect(event) {
      const waiting = queued;
      queued = event;
      if (waiting) return;
      requestAnimationFrame(() => {
        const { clientX, clientY, pointerType } = queued, box = stage.getBoundingClientRect(), size = loupe.offsetWidth;
        queued = null;
        const finger = pointerType !== 'mouse', underX = clientX - box.left - size / 2, underY = clientY - box.top - size / 2;
        const x = clamp(underX, -box.left, document.documentElement.clientWidth - size - box.left);
        const y = Math.max(underY - (finger ? size * .6 : 0), bar.getBoundingClientRect().bottom - box.top);
        loupe.style.translate = `${x}px ${y}px`;
        loupe.style.setProperty('--turn', `${x / 5}deg`);
        loupe.classList.add('open');
        look(loupe, finger ? underX : x, finger ? underY : y, { face: detail, name: detail, empties: 1 });
      });
    }
    const leave = () => requestAnimationFrame(() => loupe.classList.remove('open'));
    name.addEventListener('pointerdown', inspect);
    name.addEventListener('pointermove', inspect);
    for (const type of ['pointerleave', 'pointercancel']) name.addEventListener(type, leave);

    let width = stage.offsetWidth;
    measure();
    await pause();
    count();
    await pause();
    stage.classList.add('ready');
    if (performance.now() < 2500) arrive(); else rest(); // on a slow connection the portrait is already showing
    new ResizeObserver(() => {
      if (!stage.offsetWidth || stage.offsetWidth === width) return; // no width: hidden while printing
      width = stage.offsetWidth;
      land();
      measure();
      rest();
    }).observe(stage);
    onZoom(rest);
  }


  /* ---------- 4. Figures ---------- */

  /* Each figure returns draw(g, size, setting, pointer). "setting" goes from 0 to 1 when the reader
     switches the lens. "counts" fills the {words} in the two notes. "moves" is the setting from which
     the figure follows the pointer. */
  const figures = {

    /* DOTA: nine sampling points per letter, on a fixed grid or moved onto the strokes. */
    async sampling() {
      await fontLoaded();
      const N = 480, WORD = 'OPEN', TYPE = 200, CAP = TYPE * .668, RADIUS = 250, SPAN = 1.34, PIVOT = N / 2 + RADIUS + 50;
      const [flat, sheet] = offscreen(TYPE * 4, TYPE);
      flat.font = `800 ${TYPE}px ${FONT}`;
      flat.fillStyle = '#3a474e';
      flat.fillText(WORD, 0, CAP);
      const wide = flat.measureText(WORD).width;

      /* From the straight word to the bent one: u runs along the word, v from its foot to its top. */
      const tall = u => 150 - 190 * (u - .5) ** 2;
      const bend = (u, v) => {
        const turn = (u - .5) * SPAN, reach = RADIUS + v * tall(u);
        return [N / 2 + reach * Math.sin(turn), PIVOT - reach * Math.cos(turn)];
      };
      const [g, bent] = offscreen(N, N);
      for (let x = 0; x < wide; x++) {
        const u = x / wide, high = tall(u);
        g.setTransform(1, 0, 0, 1, ...bend(u, 0));
        g.rotate((u - .5) * SPAN);
        g.drawImage(sheet, x, 0, 2, CAP, 0, -high, 2.6, high);
      }

      const pixels = g.getImageData(0, 0, N, N).data;
      const inked = (x, y) => pixels[(Math.round(y) * N + Math.round(x)) * 4 + 3] > 127;
      /* The closest spot on a letter, staying between the two ends of that letter. */
      const nearestInk = (x, y, from, to) => {
        for (let r = 0; r < 40; r++) {
          for (let a = 0; a < 2 * Math.PI; a += 1 / Math.max(r, 1)) {
            const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
            const u = Math.atan2(px - N / 2, PIVOT - py) / SPAN + .5;
            if (u > from && u < to && inked(px, py) && inked(px + 3 * Math.cos(a), py + 3 * Math.sin(a))) return [px, py];
          }
        }
        return [x, y];
      };

      const grids = [...WORD].map((letter, i) => {
        const left = flat.measureText(WORD.slice(0, i)).width, size = flat.measureText(letter).width;
        const middle = (left + size / 2) / wide, [x, y] = bend(middle, .5);
        return Array.from({ length: 9 }, (_, k) => {
          const across = k % 3 - 1, up = 1 - Math.floor(k / 3);
          return {
            fixed: [x + across * 36, y - up * 36],
            moved: nearestInk(...bend(middle + across * .34 * size / wide, .5 + up * .36), left / wide, (left + size) / wide),
          };
        });
      });
      const all = grids.flat(), on = key => all.filter(point => inked(...point[key])).length;

      return {
        counts: [{ on: on('fixed'), all: all.length }, { on: on('moved'), all: all.length }],
        draw(g, size, setting) {
          g.scale(size / N, size / N);
          g.drawImage(bent, 0, 0);
          for (const grid of grids) {
            const points = grid.map(({ fixed, moved }) => fixed.map((v, i) => mix(v, moved[i], setting)));
            g.strokeStyle = 'rgb(255 255 255 / .34)';
            g.lineWidth = 1.1;
            g.beginPath();
            points.forEach((point, k) => {
              if (k % 3 < 2) { g.moveTo(...point); g.lineTo(...points[k + 1]); }
              if (k < 6) { g.moveTo(...point); g.lineTo(...points[k + 3]); }
            });
            g.stroke();
            points.forEach((point, k) => {
              const hit = inked(...point);
              g.beginPath();
              g.arc(...point, hit ? 5.4 : 4, 0, 7);
              g.fillStyle = hit ? paint([365, 440, 700][Math.floor(k / 3)]) : '#000';
              g.fill();
              if (!hit) { g.strokeStyle = 'rgb(255 255 255 / .6)'; g.lineWidth = 1.4; g.stroke(); }
            });
          }
        },
      };
    },

    /* DABertAttn: the scene in Figure 2 of the paper, as four solids on a table. A solid is a ring of
       narrow strips, each lit on its own. A cube is the same thing with a ring of only four corners. */
    async scene() {
      await fontLoaded();
      const N = 400, STRIPS = 160;
      const EYE = { x: 0, y: -9.9, z: 5.3 }, SIN = .474, COS = .88, ZOOM = 1.62; // the reader's eye, looking down at 28 degrees
      const SOLIDS = [ // from far to near. "shade" and "light" are its colours, in nanometres
        { x: .2, y: 2.15, r: .5, high: .92, metal: true, shade: 780, light: 800 }, // small green cylinder
        { x: -1.72, y: .75, r: .5, high: .92, metal: true, shade: 712, light: 738 }, // small cyan cylinder
        { x: 1.34, y: -1.1, r: .84, high: 1.55, shade: 585, light: 632 }, // large blue cylinder
        { x: -.78, y: -2.75, r: .62, high: .88, sides: 4, turn: .55, shade: 505, light: 488 }, // small red cube
      ];
      /* Where a point lands in the lens. x runs to the right, y away from the reader, z up from the table. */
      const see = (x, y, z) => {
        const far = (y - EYE.y) * COS - (z - EYE.z) * SIN, up = (y - EYE.y) * SIN + (z - EYE.z) * COS;
        return [N * (.5 + ZOOM * x / far), N * (.5 - ZOOM * (up / far + .03))];
      };
      const solids = SOLIDS.map(({ sides = STRIPS, turn = 0, ...solid }) => {
        const { x, y, r, high } = solid, angle = k => turn + k / sides * 2 * Math.PI;
        const edge = i => { // strip i of the way around, along straight sides
          const k = i / STRIPS * sides, a = angle(Math.floor(k)), b = angle(Math.floor(k) + 1);
          return [x + r * mix(Math.cos(a), Math.cos(b), k % 1), y + r * mix(Math.sin(a), Math.sin(b), k % 1)];
        };
        const strips = Array.from({ length: STRIPS }, (_, i) => {
          const a = edge(i), b = edge(i + 1.6), out = angle(Math.floor(i / STRIPS * sides) + .5); // wider than needed, so no gaps show
          return {
            at: a, out, seen: Math.cos(out) * (EYE.x - a[0]) + Math.sin(out) * (EYE.y - a[1]) > 0,
            side: [see(...a, 0), see(...b, 0), see(...b, high), see(...a, high)], top: [see(...a, high), see(...b, high), see(x, y, high)],
          };
        });
        return { ...solid, strips, shadow: r * (sides > 4 ? 2 : 1.5) };
      });

      return {
        moves: 0,
        draw(g, size, setting, pointer) {
          const lamp = pointer ? { x: pointer.x * 6, y: -pointer.y * 6 - 3, z: 5.5 } : { x: -3.4, y: -6.4, z: 5.5 };
          const fill = (style, points) => {
            g.fillStyle = style;
            g.beginPath();
            points.forEach(point => g.lineTo(...point));
            g.fill();
          };
          /* Draw flat on the table, with x, y as the origin and the units of the scene. */
          const onTable = (x, y, print) => {
            const [ox, oy] = see(x, y, 0), [ax, ay] = see(x + 1, y, 0), [bx, by] = see(x, y + 1, 0);
            g.save();
            g.transform(ax - ox, ay - oy, bx - ox, by - oy, ox, oy);
            print();
            g.restore();
          };

          g.scale(size / N, size / N);
          const under = see(lamp.x * .3, lamp.y * .3, 0), pool = g.createRadialGradient(...under, 0, ...under, N * .6);
          [[0, '#3a474e'], [.35, '#242e33'], [.75, '#0c1012'], [1, '#000']].forEach(stop => pool.addColorStop(...stop));
          g.fillStyle = pool;
          g.fillRect(0, 0, N, N);
          for (const { x, y, high, shadow } of solids) {
            onTable(x, y, () => {
              const reach = high / (lamp.z - high) * 1.3, dx = (x - lamp.x) * reach, dy = (y - lamp.y) * reach;
              const fade = g.createLinearGradient(0, 0, dx, dy);
              fade.addColorStop(0, 'rgb(0 0 0 / .85)');
              fade.addColorStop(1, 'rgb(0 0 0 / 0)');
              g.strokeStyle = fade;
              g.lineCap = 'round';
              g.lineWidth = shadow;
              g.beginPath();
              g.moveTo(0, 0);
              g.lineTo(dx, dy);
              g.stroke();
            });
          }
          /* The answer each model gives. */
          for (const [answer, alpha] of [['2', 1 - setting], ['1', setting]]) {
            onTable(.95, -3.2, () => {
              g.scale(.01, -.01);
              g.globalAlpha = alpha;
              g.fillStyle = '#e6f6ff';
              g.font = `800 150px ${FONT}`;
              g.textAlign = 'center';
              g.fillText(answer, 0, 50);
            });
          }

          for (const { x, y, r, high, metal, shade, light, strips } of solids) {
            const lit = metal ? mix(1, .28, setting) : 1;
            const toLamp = Math.atan2(lamp.y - y, lamp.x - x), toEye = Math.atan2(EYE.y - y, EYE.x - x);
            /* Light passes the coloured skin twice, on its way in and on its way out, so the colour is squared. */
            const colour = (bright, shine = 0) => `rgb(${fringe(mix(shade, light, clamp(bright))).map(v =>
              Math.round(mix(Math.min(v * v / 189, 255) * clamp(bright), 255, clamp(shine)) * lit)).join(' ')})`;
            /* How directly the lamp shines on a spot that faces nx, ny, nz. */
            const facing = (px, py, pz, nx, ny, nz) => {
              const to = [lamp.x - px, lamp.y - py, lamp.z - pz];
              return Math.max(0, (nx * to[0] + ny * to[1] + nz * to[2]) / Math.hypot(...to));
            };
            /* Metal is a mirror: a streak halfway between lamp and eye, and two faint ones from the room. */
            const between = toEye + Math.atan2(Math.sin(toLamp - toEye), Math.cos(toLamp - toEye)) / 2;
            for (const { at, out, seen, side } of strips) {
              if (!seen) continue;
              const mirror = (angle, sharp) => Math.max(0, Math.cos(out - angle)) ** sharp;
              fill(metal
                ? colour(.12 + .6 * mirror(between, 8) + .55 * mirror(toEye + 1.1, 40) + .4 * mirror(toEye - 1.2, 60), .95 * mirror(between, 120))
                : colour(.16 + 1.05 * facing(...at, high / 2, Math.cos(out), Math.sin(out), 0)), side);
            }
            if (metal) { // turned on a lathe: two bright rays, toward the lamp and away from it
              for (const { out, top } of strips) {
                const ray = Math.abs(Math.cos(out - toLamp));
                fill(colour(.3 + .7 * ray ** 8, .8 * ray ** 40), top);
              }
            } else {
              const across = k => [x + k * r * Math.cos(toLamp), y + k * r * Math.sin(toLamp), high];
              const top = g.createLinearGradient(...see(...across(1)), ...see(...across(-1)));
              for (const k of [1, 0, -1]) top.addColorStop((1 - k) / 2, colour(.2 + 1.05 * facing(...across(k), 0, 0, 1)));
              fill(top, strips.map(strip => strip.top[0]));
            }
          }
        },
      };
    },

    /* MARS: the outline of a bent hood, as coarse squares or as squares refined along the edge. */
    async quadtree() {
      const N = 512, SIZES = [64, 32, 16, 8, 4], WIDE = N * .98, HIGH = WIDE * 710 / 950;
      const LEFT = N * .5 - WIDE * .523, TOP = (N - HIGH) / 2;
      const OUTLINE = [90, 425, 98, 395, 118, 368, 150, 335, 190, 318, 240, 307, 300, 303, 360, 300, 430, 299, 480, 303,
        545, 315, 610, 332, 680, 347, 750, 362, 830, 380, 900, 392, 955, 402, 950, 420, 900, 440, 850, 455, 800, 470,
        745, 495, 690, 525, 650, 553, 612, 592, 580, 632, 552, 668, 528, 695, 480, 702, 420, 703, 360, 700, 300, 692,
        250, 676, 215, 650, 188, 628, 168, 605, 166, 578, 150, 560, 128, 545, 110, 525, 103, 490, 96, 460];
      const photo = new Image();
      photo.src = this.photo;
      await photo.decode().catch(() => {}); // without the photo, the squares alone still make sense
      const [g] = offscreen(N, N);
      g.beginPath();
      for (let i = 0; i < OUTLINE.length; i += 2) g.lineTo(LEFT + OUTLINE[i] / 1000 * WIDE, TOP + OUTLINE[i + 1] / 1000 * HIGH);
      g.fill();
      const levels = shapeSquares(g, N, N, SIZES), COARSE = 1, FINE = SIZES.length - 1;
      const count = level => ({
        cells: levels[level].filter(square => square.cover >= .5).length.toLocaleString('en'),
        iou: `${(overlap(levels[level]) * 100).toFixed(1)}%`,
      });

      return {
        counts: [count(COARSE), count(FINE)],
        draw(g, size, setting) {
          g.scale(size / N, size / N);
          g.filter = 'saturate(.5) brightness(.95)';
          if (photo.naturalWidth) g.drawImage(photo, LEFT, TOP, WIDE, HIGH);
          g.filter = 'none';
          g.save();
          g.translate(LEFT + WIDE / 2, TOP + HIGH / 2);
          g.scale(WIDE / 2, HIGH / 2);
          const fade = g.createRadialGradient(0, 0, .7, 0, 0, 1);
          fade.addColorStop(0, '#0000');
          fade.addColorStop(1, '#000');
          g.fillStyle = fade;
          g.fillRect(-1.01, -1.01, 2.02, 2.02);
          g.restore();
          between(mix(COARSE, FINE, setting), (level, alpha) => {
            for (const { x, y, size, cover } of levels[level]) {
              if (cover < .5) continue;
              g.globalAlpha = alpha * (size > 8 ? .42 : .95); // see the damage through the big ones
              g.fillStyle = GLASS[Math.min(size, 16)];
              g.fillRect(x, y, size - 1.2, size - 1.2);
            }
          });
        },
      };
    },

    /* Lens inspection: stress in a round lens between crossed polarizers. Stress is a small vector
       (p, q) at every point; its length sets the colour and its direction sets the brightness. */
    polariscope() {
      const N = 400, EVEN = 770, POINT = 640, SPREAD = .2;
      const [g, canvas] = offscreen(N, N), image = g.createImageData(N, N);
      const colours = Array.from({ length: 901 }, (_, nm) => fringe(nm));

      return {
        moves: 1,
        draw(target, size, setting, pointer) {
          const { x: px, y: py } = pointer ?? { x: -.36, y: .3 };
          for (let i = 0, row = 0; row < N; row++) {
            for (let column = 0; column < N; column++, i += 4) {
              const x = column / N * 2 - 1, y = row / N * 2 - 1;
              let p = EVEN * (x * x - y * y), q = EVEN * 2 * x * y;
              const dx = x - px, dy = y - py, far = (dx * dx + dy * dy) / (SPREAD * SPREAD);
              if (setting && far < 14) {
                const push = setting * POINT * Math.exp(1 - far) / (SPREAD * SPREAD);
                p += push * (dx * dx - dy * dy);
                q += push * 2 * dx * dy;
              }
              const square = p * p + q * q, bright = square ? q * q / square : 0;
              const colour = colours[Math.min(900, Math.round(Math.sqrt(square)))];
              image.data[i] = colour[0] * bright;
              image.data[i + 1] = colour[1] * bright;
              image.data[i + 2] = colour[2] * bright;
              image.data[i + 3] = 255;
            }
          }
          g.putImageData(image, 0, 0);
          target.drawImage(canvas, 0, 0, size, size);
        },
      };
    },

    /* GeoFACT: a word cut in two. The halves are shifted by the bias score, and coloured like glass that is
       strained that much: white at rest, then yellow, magenta and blue toward the cut. */
    async halves() {
      await fontLoaded();
      const N = 400, TYPE = 116, HALF = TYPE * .334, CUT = 188, SCORES = [24.5, 8.6]; // Bias-SSC in Table I of the paper
      return {
        draw(g, size, setting) {
          const score = mix(...SCORES, setting), shift = score * 1.1, foot = CUT + HALF, ruler = foot + 32;
          g.scale(size / N, size / N);
          g.textAlign = 'center';
          g.font = `800 ${TYPE}px ${FONT}`;
          const glass = g.createLinearGradient(0, CUT - HALF, 0, foot);
          for (let i = 0; i <= 40; i++) {
            const near = 1 - Math.abs(i / 20 - 1); // 1 at the cut, 0 at the top and the foot of the letters
            glass.addColorStop(i / 40, paint(225 + 17 * score * near ** 1.3));
          }
          g.fillStyle = glass;
          for (const [side, top] of [[-1, CUT - 2 - N], [1, CUT + 2]]) {
            g.save();
            g.beginPath();
            g.rect(0, top, N, N);
            g.clip();
            g.fillText('FAIR', N / 2 + side * shift, foot);
            g.restore();
          }
          /* The shift, measured: one point of bias is 2.2 wide. */
          g.strokeStyle = g.fillStyle = '#e6f6ff';
          g.lineWidth = 1.6;
          g.beginPath();
          for (const x of [N / 2 - shift, N / 2 + shift]) { g.moveTo(x, ruler - 7); g.lineTo(x, ruler + 7); }
          g.moveTo(N / 2 - shift, ruler);
          g.lineTo(N / 2 + shift, ruler);
          g.stroke();
          g.font = `700 26px ${FONT}`;
          g.fillText(score.toFixed(1), N / 2, ruler + 36);
        },
      };
    },

    /* CAREF: 1,000 squares for 100% of the model, of which 6.43% are trained. */
    parameters() {
      const COUNT = 1000, TRAINED = 64, STEP = .0268;
      const squares = [];
      for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) squares.push({ x: x * STEP, y: y * STEP, far: Math.hypot(x, y) });
      squares.sort((a, b) => a.far - b.far).length = COUNT;
      /* The same shuffle every time, so the picture does not change between visits. */
      let seed = 11;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const order = squares.map((_, i) => [random(), i]).sort((a, b) => a[0] - b[0]);
      order.forEach(([, i], place) => { squares[i].leaves = place < TRAINED ? 2 : (place - TRAINED) / (COUNT - TRAINED); });

      return {
        draw(g, size, setting) {
          const side = STEP * size * .74;
          for (const { x, y, far, leaves } of squares) {
            const lit = clamp((leaves - setting) / .08 + 1);
            const left = size * (.5 + x) - side / 2, top = size * (.5 + y) - side / 2;
            g.fillStyle = '#1d2529';
            g.fillRect(left, top, side, side);
            if (!lit) continue;
            g.globalAlpha = lit;
            g.fillStyle = paint(230 + 400 * (far / 18) ** 2);
            g.fillRect(left, top, side, side);
            g.globalAlpha = 1;
          }
        },
      };
    },
  };

  for (const block of $$('.work-lens')) {
    const lens = $('.lens', block), canvas = $('canvas', lens), notes = $$('.note', block);
    const make = figures[lens.dataset.lens];
    if (!make) continue;
    const inputs = $$('input', block);
    let figure, setting = calm.matches ? 1 : 0, pointer = null, stop = () => {};

    const draw = () => {
      const [g, size] = fit(canvas);
      g.fillStyle = '#000';
      g.fillRect(0, 0, size, size);
      figure.draw(g, size, setting, pointer);
    };

    const load = async () => {
      figure = await make.call(lens.dataset);
      figure.counts?.forEach((count, i) => {
        notes[i].textContent = notes[i].textContent.replace(/\{(\w+)\}/g, (_, key) => count[key]);
        delete notes[i].dataset.count;
      });
      draw();
      new ResizeObserver(draw).observe(lens);
      onZoom(draw);
      /* Play the change once, when the lens is in view: the first setting is the problem, the second the answer. */
      new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        change(inputs.findIndex(input => input.checked), 1100);
      }, { threshold: .6 }).observe(lens);
    };
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, { rootMargin: '500px' }).observe(lens);

    function change(choice, ms) {
      notes.forEach((note, i) => note.classList.toggle('off', i !== choice));
      lens.style.setProperty('--turn', `${(1 - choice) * 45}deg`);
      stop();
      const from = setting;
      stop = animate(ms, t => {
        setting = mix(from, choice, smooth(t));
        if (figure) draw();
      });
    }
    inputs.forEach((input, choice) => input.addEventListener('change', () => change(choice, 620)));
    if (!setting) lens.style.setProperty('--turn', '45deg');

    const point = event => {
      if (!(setting >= figure?.moves)) return; // also when the figure never moves
      const box = lens.getBoundingClientRect();
      pointer = { x: (event.clientX - box.left) / box.width * 2 - 1, y: (event.clientY - box.top) / box.height * 2 - 1 };
      draw();
    };
    lens.addEventListener('pointerdown', point);
    lens.addEventListener('pointermove', point);
  }

  /* The days of the Kickstart project. The sheets are in the page: a later day tears off the ones before it. */
  for (const lens of $$('.lens-days')) {
    const block = lens.closest('.work-lens'), sheets = $$('svg', lens), notes = $$('.note', block), inputs = $$('input', block);
    const turn = choice => {
      sheets.forEach((sheet, i) => sheet.classList.toggle('torn', i < choice));
      notes.forEach((note, i) => note.classList.toggle('off', i !== choice));
      lens.style.setProperty('--turn', `${(sheets.length - 1 - choice) * 45}deg`);
    };
    inputs.forEach((input, choice) => input.addEventListener('change', () => turn(choice)));
    new IntersectionObserver(([entry], observer) => { // from the oldest day to the newest, once
      if (!entry.isIntersecting) return;
      observer.disconnect();
      turn(inputs.findIndex(input => input.checked));
    }, { threshold: .6 }).observe(lens);
  }

  hero();


  /* ---------- 5. Page ---------- */

  /* The big name is enough at the top of the page; show the small one once it scrolls away. */
  const title = $('.hero-stage h1');
  if (title) new IntersectionObserver(([entry]) => $('.bar').classList.toggle('at-top', entry.isIntersecting)).observe(title);

  $$('[data-copy]').forEach(button => {
    const label = button.textContent;
    button.hidden = !navigator.clipboard;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Copy failed, select the address instead';
      }
      setTimeout(() => { button.textContent = label; }, 2500);
    });
  });
})();
