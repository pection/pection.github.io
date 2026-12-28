/*
 * The name on the home page: clear plastic under stress, between two polarizing filters.
 *
 * The stress was worked out beforehand with finite elements, for letters that cooled unevenly and are squeezed
 * between two points. stress.webp holds it as a small vector for each pixel: its length is the strength, and it
 * points at twice the angle of the direction. outline.webp holds the distance to the edge of the letters.
 * Here the graphics chip turns both into colour, with the same optics as the page of the lens inspection.
 *
 * In dark mode the filters are crossed: no light passes, except where stress turns it. In light mode they are
 * parallel, and every colour becomes its opposite. The black sheet with the portrait is always crossed.
 */
(() => {
  'use strict';

  const name = document.querySelector('.name');
  const film = document.querySelector('.film');
  if (!name) return;
  const giveUp = () => name.classList.add('still'); // the style sheet then shows the picture

  /* ---------- Colour: what white light becomes when one half of it falls behind the other ---------- */

  /* How the eye takes in each wavelength: the fits to the CIE 1931 curves by Wyman, Sloan and Shirley (2013). */
  const bell = (x, middle, left, right) => Math.exp(-.5 * ((x - middle) / (x < middle ? left : right)) ** 2);
  const seen = nm => [
    1.056 * bell(nm, 599.8, 37.9, 31) + .362 * bell(nm, 442, 16, 26.7) - .065 * bell(nm, 501.1, 20.4, 26.2),
    .821 * bell(nm, 568.8, 46.9, 40.5) + .286 * bell(nm, 530.9, 16.3, 31.1),
    1.217 * bell(nm, 437, 11.8, 36) + .681 * bell(nm, 459, 26, 13.8),
  ];
  const screen = ([x, y, z]) => [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z];
  const STEP = 8, COUNT = 256; // one colour for every 8 nm that one half is behind
  function tints() {
    const lamp = Array.from({ length: 65 }, (_, i) => 390 + i * 5).map(nm => [nm, screen(seen(nm))]);
    const white = [0, 1, 2].map(c => lamp.reduce((sum, [, rgb]) => sum + rgb[c], 0));
    const out = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      const t = [0, 0, 0];
      for (const [nm, rgb] of lamp) for (let c = 0; c < 3; c++) t[c] += rgb[c] / white[c] * Math.sin(Math.PI * i * STEP / nm) ** 2;
      const gray = .2126 * t[0] + .7152 * t[1] + .0722 * t[2];
      t.forEach((v, c) => { out[i * 4 + c] = v * .94 + gray * .06; });
    }
    return out;
  }

  /* ---------- The drawing ---------- */

  const BASE = 650; // nm. The plastic was drawn out sideways, so all of it is a little stressed.
  const SPAN = 900; // nm. The strongest stress that fits in stress.webp.
  const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`;
  const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D stress, outline, tints;
uniform vec2 size;         // of the canvas, in pixels
uniform vec4 sheet, press; // the black sheet: left, top, right, bottom. The finger: x, y, strength, reach
uniform float load, turn;  // how much of the stress is on, and the angle between the filters
out vec4 color;

vec3 tint(float behind) {
  float i = min(behind / ${STEP}., ${COUNT - 2}.);
  return mix(texelFetch(tints, ivec2(int(i), 0), 0).rgb, texelFetch(tints, ivec2(int(i) + 1, 0), 0).rgb, fract(i));
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), uv = at / size;
  float deep = (texture(outline, uv).r * 255. - 128.) / 10. * size.x / 1600.; // pixels to the edge, positive inside
  float cover = clamp(deep + .5, 0., 1.);
  if (cover <= 0.) { color = vec4(0.); return; }

  vec2 s = (texture(stress, uv).rg * 255. - 128.) / 127. * ${SPAN}. + vec2(${BASE}., 0.);
  vec2 d = (at - press.xy) / press.w;
  float far = 1. + dot(d, d);
  s = s * load - press.z * 4. * vec2(d.x * d.x - d.y * d.y, 2. * d.x * d.y) / (far * far);

  bvec4 inside = bvec4(at.x > sheet.x, at.y > sheet.y, at.x < sheet.z, at.y < sheet.w);
  float angle = all(inside) ? 1.5707963 : turn, field = mix(.002, .92, cos(angle) * cos(angle));
  float behind = length(s);
  vec2 way = s / max(behind, 1e-4);
  float a = 1.5707963, b = a + 2. * angle; // the first filter stands at 45 degrees
  float through = (way.y * cos(a) - way.x * sin(a)) * (way.y * cos(b) - way.x * sin(b));
  vec3 c = vec3(field) - through * tint(behind) * .92;

  /* The edge bends light away: a bright line on black, a dark one on white. */
  float rim = 1. - smoothstep(0., 2.6 * size.x / 1600. + .8, deep);
  c = mix(c, vec3(mix(.55, .05, field)), rim * mix(.35, .6, field));
  c = clamp(c, 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  color = vec4(c * cover, cover);
}`;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) return giveUp();

  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const part = gl.createShader(kind);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return giveUp();
  gl.useProgram(program);
  const at = Object.fromEntries(['stress', 'outline', 'tints', 'size', 'sheet', 'press', 'load', 'turn'].map(id => [id, gl.getUniformLocation(program, id)]));

  function texture(unit, filter, fill) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    fill();
    for (const [side, value] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, side, value);
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const CROSSED = Math.PI / 2;
  const goal = { load: 1, turn: isDark() ? CROSSED : 0, x: 0, y: 0, press: 0 };
  const now = { load: 0, turn: goal.turn, x: 0, y: 0, press: 0 };
  let sheet = [0, 0, 0, 0], ready = false, frame = 0, last = 0, started = 0;

  function measure() {
    const box = name.getBoundingClientRect(), dark = film.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(box.width * scale), h = Math.round(box.height * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    sheet = [dark.left - box.left, dark.top - box.top, dark.right - box.left, dark.bottom - box.top].map(v => v * scale);
    wake();
  }

  function draw() {
    const { width: w, height: h } = canvas;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(at.size, w, h);
    gl.uniform4f(at.sheet, ...sheet);
    gl.uniform4f(at.press, now.x * w, now.y * h, now.press, w * .06);
    gl.uniform1f(at.load, now.load);
    gl.uniform1f(at.turn, now.turn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* Draws only while something still moves. */
  function step(time) {
    const dt = Math.min(time - last, 50);
    last = time;
    let moving = false;
    if (now.load < 1) { // the stress comes on once, when the page opens, and the colours run through their order
      started ||= time;
      const t = Math.min((time - started) / 2200, 1);
      now.load = 1 - (1 - t) ** 3;
      moving = true;
    }
    for (const [key, pace] of [['turn', 130], ['x', 70], ['y', 70], ['press', goal.press > now.press ? 110 : 320]]) {
      const gap = goal[key] - now[key];
      if (Math.abs(gap) < (key === 'press' ? 1 : .0008)) now[key] = goal[key];
      else { now[key] += gap * (1 - Math.exp(-dt / pace)); moving = true; }
    }
    draw();
    frame = moving ? requestAnimationFrame(step) : 0;
  }
  function wake() {
    if (!ready || frame) return;
    if (calm.matches) { Object.assign(now, goal); draw(); return; }
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  /* A pointer over the letters leans on them, and pressing leans harder. */
  const HOVER = 260, PUSH = 760;
  function lean(event, strength) {
    const box = name.getBoundingClientRect();
    goal.x = (event.clientX - box.left) / box.width;
    goal.y = (event.clientY - box.top) / box.height;
    if (now.press < 2) { now.x = goal.x; now.y = goal.y; }
    goal.press = strength;
    wake();
  }
  const rest = () => { goal.press = 0; wake(); };
  name.addEventListener('pointermove', event => { if (event.pointerType === 'mouse' || event.buttons) lean(event, event.buttons ? PUSH : HOVER); });
  name.addEventListener('pointerdown', event => lean(event, PUSH));
  name.addEventListener('pointerup', event => { if (event.pointerType === 'mouse') lean(event, HOVER); else setTimeout(rest, 500); });
  name.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') rest(); });
  name.addEventListener('pointercancel', () => setTimeout(rest, 500)); // the finger started to scroll

  addEventListener('themechange', () => { goal.turn = isDark() ? CROSSED : 0; wake(); });
  canvas.addEventListener('webglcontextlost', () => { ready = false; canvas.remove(); name.classList.remove('drawn'); giveUp(); });

  const load = async src => { const image = new Image(); image.src = src; await image.decode(); return image; };
  Promise.all([load(name.dataset.stress), load(name.dataset.outline)]).then(([stress, outline]) => {
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // these are numbers, not colours
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture(0, gl.LINEAR, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, stress));
    texture(1, gl.LINEAR, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, outline));
    texture(2, gl.NEAREST, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, COUNT, 1, 0, gl.RGBA, gl.FLOAT, tints()));
    gl.uniform1i(at.stress, 0);
    gl.uniform1i(at.outline, 1);
    gl.uniform1i(at.tints, 2);
    name.append(canvas);
    name.classList.add('drawn');
    ready = true;
    new ResizeObserver(measure).observe(name);
    new ResizeObserver(measure).observe(film);
    addEventListener('resize', measure); // zooming the page changes how many pixels are needed
    measure();
  }).catch(giveUp);
})();
