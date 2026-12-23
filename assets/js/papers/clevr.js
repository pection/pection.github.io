/*
 * A small path tracer for CLEVR scenes: cubes, cylinders and spheres in rubber or metal, on a floor that
 * fades into the page. Used on the DABertAttn page.
 *
 * Every frame follows one ray of light per pixel, with its bounces and shadows, and adds it to the average of
 * the frames before. The picture starts grainy, turns clean within a second, and then the work stops.
 */
import { shader, clamp } from 'paper';

const MOST = 10, ENOUGH = 260;

/* Colours and sizes from the CLEVR dataset. */
export const COLOURS = { gray: [87, 87, 87], red: [173, 35, 35], blue: [42, 75, 215], green: [29, 105, 20], brown: [129, 74, 25], purple: [129, 38, 192], cyan: [41, 208, 208], yellow: [255, 238, 51] };
export const SIZES = { small: .35, large: .7 };
const SHAPES = { cube: 0, cylinder: 1, sphere: 2 };
export const linear = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;

const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 result;
`;

const TRACE = `${COMMON}
const int MOST = ${MOST};
const int SKY = -2, FLOOR = -1;
uniform sampler2D past;
uniform float frames;
uniform uint seed;
uniform vec2 size;
uniform int count;
uniform vec4 place[MOST];  // x and y on the floor, size, height above it
uniform vec4 skin[MOST];   // colour, and 1 for metal
uniform vec4 kind[MOST];   // shape, cos and sin of its turn, how much of its colour shows
uniform vec3 eye, right, up, ahead, floorColour;
uniform vec3 view;         // zoom, and where the middle of the scene sits in the picture

uint state;
float rnd() {
  state = state * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return float((word >> 22u) ^ word) / 4294967296.;
}
vec3 onBall() { float z = rnd() * 2. - 1., a = rnd() * 6.2831853, r = sqrt(1. - z * z); return vec3(r * cos(a), r * sin(a), z); }

float high(int i) { float r = place[i].z; return kind[i].x < .5 ? r * .92 : r; } // half the height of a solid

/* Distance to one solid along a ray, or -1. The ray is given in the frame of the solid. */
float meet(int i, vec3 o, vec3 d) {
  float r = place[i].z, h = high(i), shape = kind[i].x;
  if (shape > 1.5) {
    float b = dot(o, d), c = dot(o, o) - r * r, q = b * b - c;
    if (q < 0.) return -1.;
    float t = -b - sqrt(q);
    return t > 1e-3 ? t : -1.;
  }
  if (shape > .5) {
    float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), c = dot(o.xy, o.xy) - r * r, q = b * b - a * c;
    if (q < 0.) return -1.;
    q = sqrt(q);
    float z0 = (-h - o.z) / d.z, z1 = (h - o.z) / d.z;
    float t = max((-b - q) / a, min(z0, z1)), end = min((-b + q) / a, max(z0, z1));
    return t < end && t > 1e-3 ? t : -1.;
  }
  vec3 m = 1. / d, k = abs(m) * h, near = -m * o - k, far = -m * o + k;
  float t = max(max(near.x, near.y), near.z), end = min(min(far.x, far.y), far.z);
  return t < end && t > 1e-3 ? t : -1.;
}
vec3 inside(int i, vec3 v) { float c = kind[i].y, s = kind[i].z; return vec3(c * v.x + s * v.y, c * v.y - s * v.x, v.z); }
vec3 outside(int i, vec3 v) { float c = kind[i].y, s = kind[i].z; return vec3(c * v.x - s * v.y, c * v.y + s * v.x, v.z); }
vec3 centre(int i) { return vec3(place[i].xy, place[i].w + high(i)); }

int first(vec3 o, vec3 d, out float t) {
  int id = SKY;
  t = 1e6;
  if (d.z < -1e-5) { t = -o.z / d.z; id = FLOOR; }
  for (int i = 0; i < count; i++) {
    float hit = meet(i, inside(i, o - centre(i)), inside(i, d));
    if (hit > 0. && hit < t) { t = hit; id = i; }
  }
  return id;
}
bool blocked(vec3 o, vec3 d) {
  for (int i = 0; i < count; i++) if (meet(i, inside(i, o - centre(i)), inside(i, d)) > 0.) return true;
  return false;
}

/* The direction a surface faces. Edges look rounded because the direction bends toward them, as on a bevel.
   "even" is the true direction of the face. */
vec3 facing(int i, vec3 p, out vec3 even) {
  float r = place[i].z, h = high(i), soft = .13 * r;
  vec3 q = inside(i, p - centre(i));
  if (kind[i].x > 1.5) return even = normalize(q);
  if (kind[i].x > .5) {
    float away = max(length(q.xy), 1e-4), z = abs(q.z);
    vec3 side = vec3(q.xy / away, 0.), cap = vec3(0., 0., sign(q.z));
    even = outside(i, away / r > z / h ? side : cap);
    return outside(i, normalize(side * smoothstep(r - soft, r - .0005, away) + cap * smoothstep(h - soft, h - .0005, z)));
  }
  vec3 a = abs(q), one = step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
  even = outside(i, sign(q) * one);
  return outside(i, normalize(sign(q) * smoothstep(vec3(h - soft), vec3(h - .0005), a)));
}
/* Keep a direction on the outside of the face it starts from. */
vec3 outward(vec3 d, vec3 face) { float into = dot(d, face); return into < 0. ? d - 2. * into * face : d; }

/* Three lamps and an even sky. Together they give the open floor exactly the colour of the page. */
const vec3 KEY = vec3(.50, -.34, .796), FILL = vec3(-.64, -.42, .643), BACK = vec3(-.18, .62, .764);
const float SKYLIGHT = .34;
float lamp(vec3 p, vec3 n, vec3 to, float share, float wide) {
  vec3 l = normalize(to + onBall() * wide);
  float facing = dot(n, l);
  return facing <= 0. || blocked(p, l) ? 0. : share * facing / to.z;
}
/* What a mirror sees above the floor: a pale room with three soft boxes. */
float box(vec3 d, vec3 to, float w, float h) {
  vec3 side = normalize(cross(to, vec3(0., 0., 1.))), top = cross(side, to);
  float ahead = dot(d, to);
  if (ahead < .1) return 0.;
  vec2 at = abs(vec2(dot(d, side), dot(d, top)) / ahead) - vec2(w, h);
  return 1. - smoothstep(-.03, .03, max(at.x, at.y));
}
vec3 room(vec3 d, bool dim) {
  float wall = mix(.16, .62, smoothstep(-.1, .95, d.z));
  float boxes = 7. * box(d, KEY, .26, .2) + 2.2 * box(d, FILL, .3, .3) + 2.6 * box(d, BACK, .5, .14);
  return vec3(wall + (dim ? min(boxes, .8) : boxes));
}

vec3 follow(vec3 o, vec3 d) {
  vec3 light = vec3(0.), left = vec3(1.);
  bool mirror = true, spread = false;
  for (int bounce = 0; bounce < 5; bounce++) {
    float t;
    int id = first(o, d, t);
    if (id == SKY) { light += left * (bounce == 0 ? floorColour : mirror ? room(d, spread) : vec3(SKYLIGHT)); break; }
    vec3 p = o + d * t, n = vec3(0., 0., 1.), face = n, colour = floorColour;
    if (id >= 0) { n = facing(id, p, face); colour = skin[id].rgb; }
    p += face * 1e-3;
    if (id >= 0) {
      if (rnd() < skin[id].a) { // metal
        vec3 bent = outward(normalize(reflect(d, n) + onBall() * .085), face);
        left *= mix(colour, vec3(1.), .06 + .7 * pow(1. - max(dot(bent, n), 0.), 5.));
        o = p; d = bent; mirror = true;
        continue;
      }
      if (rnd() < .025 + .12 * pow(1. - max(dot(-d, face), 0.), 5.)) { // the faint sheen of rubber
        d = outward(normalize(reflect(d, n) + onBall() * .4), face);
        o = p; mirror = true; spread = true;
        continue;
      }
    }
    left *= colour;
    light += left * (lamp(p, n, KEY, .4625, .13) + lamp(p, n, FILL, .1031, .3) + lamp(p, n, BACK, .1021, .25));
    o = p; d = outward(normalize(n + onBall() * .9995), face); mirror = false; spread = true;
    if (bounce == 4) light += left * SKYLIGHT;
  }
  return light;
}

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  state = uint(at.x) * 1973u + uint(at.y) * 9277u + seed * 26699u + 7u;
  rnd();
  vec2 spot = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) / size.x - vec2(.5, .5 * size.y / size.x) - view.yz;
  vec3 light = min(follow(eye, normalize(ahead * view.x + right * spot.x + up * spot.y)), 6.);
  vec4 before = texelFetch(past, at, 0);
  result = vec4(mix(before.rgb, light, 1. / (frames + 1.)), 1.);
}`;

const SHOW = `${COMMON}
uniform sampler2D past;
void main() {
  vec3 c = texelFetch(past, ivec2(gl_FragCoord.xy), 0).rgb;
  c = mix(c, 1. - .2 * exp(-(c - .8) / .2), step(.8, c)); // let highlights roll off
  result = vec4(mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
}`;

/* Set up a canvas. "page" is the colour of the page around it, and of the floor.
   Returns null when the browser has no WebGL 2 or cannot store fine enough colours. */
export function studio(canvas, page) {
  const trace = shader(canvas, TRACE, { powerPreference: 'high-performance' });
  if (!trace) return null;
  const { gl, program, at } = trace;
  /* Half floats round every new average a little, and that adds up. So with those, stop early. */
  const fine = gl.getExtension('EXT_color_buffer_float');
  if (!fine && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const enough = fine ? ENOUGH : 48;

  const show = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, gl.getShaderSource(gl.getAttachedShaders(program).find(s => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER))], [gl.FRAGMENT_SHADER, SHOW]]) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(show, part);
  }
  gl.linkProgram(show);

  let sheets = [], w = 0, h = 0, scale = 1, frames = 0, seed = 1, camera, solids = [], running = false, seen = true, slow = 0, last = 0;
  const self = { onframe: null };

  function sheet() {
    const texture = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.RGBA32F : gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer };
  }
  function measure() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (cw * ch))) * scale;
    const nw = Math.max(2, Math.round(cw * ratio)), nh = Math.max(2, Math.round(ch * ratio));
    if (nw === w && nh === h) return true;
    [w, h] = [nw, nh];
    canvas.width = w; canvas.height = h;
    sheets.forEach(s => { gl.deleteTexture(s.texture); gl.deleteFramebuffer(s.buffer); });
    sheets = [sheet(), sheet()];
    frames = 0;
    return true;
  }

  function sample() {
    const [from, to] = sheets;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.buffer);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.uniform1f(at('frames'), frames);
    gl.uniform1ui(at('seed'), seed++);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    sheets.reverse();
    frames++;
  }
  function load() {
    gl.useProgram(program);
    gl.uniform2f(at('size'), w, h);
    gl.uniform1i(at('count'), solids.length);
    gl.uniform3fv(at('floorColour'), page.map(linear));
    /* Metal mirrors the floor. When that is dark, a part of the metal is satin instead, so that its colour can be seen. */
    const night = linear(page[1]) < .1, mirror = night ? .55 : 1;
    const place = [], skin = [], kind = [];
    for (const s of solids) {
      const grow = s.grow ?? 1, vivid = s.vivid ?? 1, colour = COLOURS[s.colour].map(linear), plaster = page.map(c => linear(c) * (night ? 3 : .82));
      place.push(s.x, s.y, SIZES[s.size] * grow, (s.lift ?? 0));
      skin.push(...colour.map((c, k) => plaster[k] + (c - plaster[k]) * vivid), s.metal ? vivid * mirror : 0);
      kind.push(SHAPES[s.shape], Math.cos(s.turn ?? 0), Math.sin(s.turn ?? 0), vivid);
    }
    if (solids.length) { gl.uniform4fv(at('place'), place); gl.uniform4fv(at('skin'), skin); gl.uniform4fv(at('kind'), kind); }
    const { eye, right, up, ahead, zoom, shift } = camera;
    gl.uniform3fv(at('eye'), eye); gl.uniform3fv(at('right'), right); gl.uniform3fv(at('up'), up); gl.uniform3fv(at('ahead'), ahead);
    gl.uniform3f(at('view'), zoom, ...shift);
  }
  function step(now) {
    running = false;
    if (!seen || !camera || !measure()) return;
    /* On a slow graphics chip, trade sharpness for speed. */
    if (last && now - last < 400) slow = slow * .8 + (now - last) * .2;
    last = now;
    if (slow > 45 && scale > .4 && frames > 6) { scale *= .75; slow = 0; last = 0; measure(); }
    load();
    const passes = frames < 8 ? 3 : frames < 60 ? 2 : 1;
    for (let i = 0; i < passes; i++) sample();
    gl.useProgram(show);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, sheets[0].texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    self.onframe?.(frames);
    if (frames < enough) wake(); else last = 0;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(step); } }

  /* Look at the middle of the floor from an angle around it and a height, both in radians. */
  self.look = ({ around, above, far, zoom, shift, aim = .35 }) => {
    const ca = Math.cos(around), sa = Math.sin(around), ce = Math.cos(above), se = Math.sin(above);
    camera = { eye: [far * ce * sa, -far * ce * ca, far * se + aim], ahead: [-ce * sa, ce * ca, -se], right: [ca, sa, 0], up: [-se * sa, se * ca, ce], zoom, shift };
    frames = 0;
    wake();
  };
  self.set = next => { solids = next; frames = 0; wake(); };
  self.floor = next => { page = next; frames = 0; wake(); };

  /* Which solid is at this spot of the canvas, in CSS pixels from its top left corner. */
  self.pick = (x, y) => {
    if (!camera) return null;
    const cw = canvas.clientWidth, ch = canvas.clientHeight, { eye, right, up, ahead, zoom, shift } = camera;
    const u = x / cw - .5 - shift[0], v = (ch - y) / cw - .5 * ch / cw - shift[1];
    const d = [0, 1, 2].map(k => ahead[k] * zoom + right[k] * u + up[k] * v), n = Math.hypot(...d);
    let best = null, near = Infinity;
    for (const s of solids) {
      const r = SIZES[s.size], o = [eye[0] - s.x, eye[1] - s.y, eye[2] - r * (s.shape === 'cube' ? .92 : 1)];
      const b = (o[0] * d[0] + o[1] * d[1] + o[2] * d[2]) / n, c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - (r * 1.08) ** 2, q = b * b - c;
      if (q > 0 && -b < near) { near = -b; best = s; }
    }
    return best;
  };
  /* Where a point of the scene lands on the canvas, in CSS pixels. */
  self.spot = (x, y, z) => {
    const { eye, right, up, ahead, zoom, shift } = camera, d = [x - eye[0], y - eye[1], z - eye[2]], cw = canvas.clientWidth, ch = canvas.clientHeight;
    const dot = v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], far = dot(ahead);
    return [(.5 + shift[0] + zoom * dot(right) / far) * cw, ch / 2 - (shift[1] + zoom * dot(up) / far) * cw];
  };

  new ResizeObserver(() => { frames = 0; wake(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; last = 0; if (seen && frames < enough) wake(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', event => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  return self;
}

/* The three scenes in Figure 2 of the paper. Positions were read off the figure. */
const thing = (size, colour, material, shape, x, y, turn = 0) => ({ size, colour, metal: material === 'metal', shape, x, y, turn });
export const SCENES = [
  [
    thing('small', 'cyan', 'metal', 'cylinder', -2.15, 1.15),
    thing('small', 'green', 'metal', 'cylinder', 1, 3.1),
    thing('large', 'blue', 'rubber', 'cylinder', 1.97, -1.8),
    thing('small', 'red', 'rubber', 'cube', -.54, -3.75, .12),
  ],
  [
    thing('large', 'yellow', 'rubber', 'cube', -2.5, .05, .1),
    thing('large', 'yellow', 'rubber', 'cube', -1.62, -2.35, .42),
    thing('large', 'green', 'rubber', 'cylinder', -.58, 1.93),
    thing('large', 'green', 'metal', 'cylinder', .5, 3.72),
    thing('large', 'cyan', 'metal', 'sphere', 2.8, -.1),
    thing('large', 'brown', 'rubber', 'cylinder', .8, -3.2),
  ],
  [
    thing('large', 'gray', 'metal', 'cylinder', -3.2, .95),
    thing('large', 'green', 'rubber', 'cube', -1.75, 2.3, .16),
    thing('large', 'gray', 'rubber', 'cylinder', -1.2, -1.05),
    thing('large', 'brown', 'metal', 'sphere', 0, 2.2),
    thing('small', 'green', 'rubber', 'cylinder', 1.1, 3),
    thing('small', 'yellow', 'rubber', 'cylinder', -.55, .55),
    thing('large', 'brown', 'metal', 'cube', .62, -.35, .14),
    thing('large', 'brown', 'metal', 'cube', 1.98, -1.5, .62),
    thing('large', 'brown', 'rubber', 'cylinder', 3.2, .1),
    thing('large', 'yellow', 'metal', 'sphere', -.35, -3.5),
  ],
];
