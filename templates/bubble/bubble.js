// Bubble: drawings circle around a head in front of rice terraces. The pointer is a soap bubble, and inside it a drawing becomes the finished page.
// Scrolling turns morning into evening and puts the drawings into a row. At the end it is night, and paper lanterns rise.
import * as T from '/templates/lib/three.js';
import { still, clamp, mix, step, damp, works, stage, pointer } from '/templates/lib/kit.js';

const $ = (q) => document.querySelector(q), TAU = Math.PI * 2, canvas = $('canvas'), walk = $('#walk'), list = works($('#works')), N = list.length;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(35, 1, .1, 80), mouse = pointer(canvas), loads = new T.LoadingManager(), pics = new T.TextureLoader(loads), EYE = 1.45; camera.position.set(0, EYE, 6);
const shared = { time: { value: 0 }, hour: { value: 0 }, wide: { value: 1.6 }, shift: { value: new T.Vector2() }, bubble: { value: new T.Vector4(0, 0, 100, 0) }, push: { value: new T.Vector3(0, 9, 0) } };   // hour: 0 morning, 1 evening, 2 night
const NOISE = `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }
  vec3 day(vec3 a, vec3 b, vec3 c, float h) { return h < 1. ? mix(a, b, smoothstep(0., 1., h)) : mix(b, c, smoothstep(1., 2., h)); }
  vec3 low(float h) { return day(vec3(.93, .97, .9), vec3(1., .56, .2), vec3(.05, .12, .2), h); }   // the sky just over the hills
  vec3 sun(float h) { return day(vec3(1., .97, .86), vec3(1., .62, .3), vec3(.2, .32, .5), h); }`;

// ---------- the sky with clouds, stars and three rows of hills ----------
const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: shared, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
  fragmentShader: `uniform float time, hour, wide; uniform vec2 shift; varying vec2 at; ${NOISE}
    void main() {
      vec2 p = vec2((at.x - .5) * wide, at.y) + shift * .02; float y = clamp((p.y - .44) / .56, 0., 1.);
      vec3 top = day(vec3(.13, .47, .78), vec3(.07, .17, .3), vec3(.004, .012, .035), hour), mid = day(vec3(.5, .8, .93), vec3(.78, .3, .24), vec3(.012, .04, .085), hour), c = mix(mix(low(hour), mid, smoothstep(0., .42, y)), top, smoothstep(.25, 1., y));
      vec2 s = vec2(mix(.52, 0., smoothstep(0., 1., hour)), mix(.9, .53, smoothstep(0., 1., hour)) - .3 * smoothstep(1., 1.6, hour)); float d = distance(p, s);
      c += sun(hour) * (exp(-d * d * 38.) * .7 + exp(-d * 3.6) * .3) * smoothstep(1.9, 1., hour) + vec3(1., .93, .7) * smoothstep(.058, .052, d) * smoothstep(.5, 1., hour) * smoothstep(1.7, 1.1, hour);
      vec2 q = vec2(p.x * 1.5 + time * .006, p.y * 3.4); float n = fbm(q * 1.7 + fbm(q * 2.6) * .7), puff = smoothstep(.5, .78, n) * smoothstep(0., .2, y) * smoothstep(1.1, .45, y), lit = smoothstep(.45, .85, fbm(q * 1.7 + vec2(.1, -.16)));
      c = mix(c, day(vec3(1.), vec3(1., .66, .42), vec3(.03, .07, .13), hour) * mix(1., .78, lit), puff * mix(.9, .5, clamp(hour - 1., 0., 1.)));
      vec2 g = floor(p * 240.), o = fract(p * 240.) - .5; float star = step(.9965, hash(g)) * smoothstep(.35, .0, length(o)); c += star * smoothstep(1.35, 2., hour) * (.5 + .5 * sin(time * 2. + hash(g + 3.) * 40.)) * (1. - puff);
      for (int i = 0; i < 3; i++) {   // steep round hills, pale far away and darker near
        float k = float(i), x = p.x * (1.9 - k * .25) + k * 7.3 + shift.x * k * .02, h = .485 - k * .017 + .115 * pow(noise(vec2(x * 2.3, k)), 1.7) + .035 * noise(vec2(x * 7., k + 4.)) + .008 * noise(vec2(x * 32., k));
        float in_ = smoothstep(.0015, -.0015, p.y - h); vec3 hill = mix(low(hour), day(vec3(.2, .46, .42), vec3(.36, .17, .17), vec3(.01, .03, .05), hour), .3 + k * .2); hill = mix(low(hour) * .98, hill, clamp((p.y - .4) * 8. + .25 + k * .1, 0., 1.)); c = mix(c, hill, in_);
      }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }));
sky.frustumCulled = false; sky.renderOrder = 0; scene.add(sky);

// ---------- the rice terraces ----------
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const STEP = .36, slope = (x, z) => { const a = Math.abs(x - Math.sin(z * .16) * 1.6), far = Math.max(0, -z - 2); return -.35 + .034 * Math.max(0, a - 1.5) ** 1.75 + far * .028 + (noise(x * .2 + 5, z * .2) - .5) * 2.6 * step(1, 9, a + far * .25) + (noise(x * .6, z * .6) - .5) * .5 * step(1, 7, a); };
const land = new T.PlaneGeometry(64, 46, 300, 230); land.rotateX(-Math.PI / 2); land.translate(0, 0, -19);
{ const p = land.attributes.position, smooth = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const h = slope(p.getX(i), p.getZ(i)), s = h / STEP, f = s - Math.floor(s); smooth[i] = h; p.setY(i, mix(h, (Math.floor(s) + step(.5, 1, f)) * STEP, .22)); } land.setAttribute('smooth_', new T.BufferAttribute(smooth, 1)); }
const fields = new T.Mesh(land, new T.ShaderMaterial({ uniforms: shared, vertexShader: 'attribute float smooth_; varying float h; varying vec3 world; void main() { h = smooth_; world = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float time, hour; varying float h; varying vec3 world; ${NOISE}
    void main() {
      float s = h / ${STEP}, k = floor(s), f = fract(s), w = fwidth(s), kind = hash(vec2(k, floor(world.x * .11 + k * .7)));
      vec3 rice = mix(vec3(.24, .5, .07), vec3(.46, .68, .1), hash(vec2(k, 3.))); rice = mix(rice, vec3(.72, .62, .12), step(.84, kind)); rice *= .82 + .3 * noise(world.xz * vec2(7., 9.)) + .1 * sin(world.x * 16. + noise(world.xz) * 5.);
      vec3 water = mix(low(hour), day(vec3(.45, .74, .88), vec3(.75, .33, .25), vec3(.02, .06, .12), hour), .45) * (.86 + .14 * noise(world.xz * vec2(1.4, 7.) + time * .25));
      vec3 top = mix(rice * sun(hour) * day(vec3(1.), vec3(.62), vec3(.16), hour), water, step(kind, .3) * .9);
      vec3 wall = vec3(.16, .25, .06) * mix(.7, 1.1, noise(vec2(world.x * 5., h * 30.))) * day(vec3(1.), vec3(.6, .42, .3), vec3(.12, .17, .25), hour), lip = mix(vec3(.5, .66, .2), vec3(.34, .3, .14), .25) * sun(hour) * day(vec3(1.), vec3(.66), vec3(.15), hour);
      float flat_ = smoothstep(.74 + w, .74 - w, f); vec3 c = mix(wall, top, flat_); c = mix(c, lip, smoothstep(.62 - w, .66, f) * flat_);
      float far = length(world - cameraPosition); c = mix(c, low(hour), 1. - exp(-pow(far / 42., 1.5))); c *= mix(1., .84, smoothstep(9., 3., far));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }));
fields.renderOrder = 1; fields.frustumCulled = false; scene.add(fields);

// ---------- rice and flowers in front, moved by the wind and by the bubble ----------
const floor_ = (x, z) => -.16 + (noise(x * .9 + 9, z * .9) - .5) * .12;
function plants(count, grow) {
  const blade = new T.BufferGeometry(), SEG = 4, pos = [], index = []; for (let i = 0; i <= SEG; i++) { pos.push(-.5, i / SEG, 0, .5, i / SEG, 0); if (i < SEG) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(index); const root = new Float32Array(count * 4), look = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { const z = -1.1 + rnd() ** .8 * 4.9, x = (rnd() - .5) * (11.5 - z * 1.3), side = Math.abs(x), high = (.3 + rnd() * .34) * (1 + .95 * Math.exp(-((side - 1.55) ** 2) / .16) * step(1.6, .2, z) + .5 * step(1.6, 4, side)); root.set([x, floor_(x, z), z, high * grow], i * 4); look.set([rnd() * TAU, .012 + rnd() * .014, rnd(), rnd()], i * 4); }
  g.setAttribute('root', new T.InstancedBufferAttribute(root, 4)); g.setAttribute('look', new T.InstancedBufferAttribute(look, 4)); g.instanceCount = count;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: shared, side: T.DoubleSide, vertexShader: `attribute vec4 root, look; uniform float time; uniform vec3 push; varying float tall; varying vec4 mood; varying vec3 world; ${NOISE}
      void main() { tall = position.y; mood = look; float t = tall * tall, gust = noise(vec2(root.x * .55 - time * .9, root.z * .55 + time * .25)); vec3 v = vec3(root.x + cos(look.x) * position.x * look.y * (1. - tall * .88) * 1.5, root.y + tall * root.w, root.z + sin(look.x) * position.x * look.y);
        vec2 bend = vec2(.1 + gust * .34, .05) * t * root.w + vec2(cos(look.x), sin(look.x)) * t * root.w * (.2 + look.z * .3) + vec2(sin(time * 2.6 + root.x * 4. + look.w * 6.)) * .012 * t; vec3 away = v - push; float near = exp(-dot(away, away) * 5.); bend += normalize(away.xz + .001) * near * .42 * t; v.xz += bend; v.y -= dot(bend, bend) * .5 / max(root.w, .1) + near * t * .1;
        world = v; gl_Position = projectionMatrix * viewMatrix * vec4(v, 1.); }`,
    fragmentShader: `uniform float hour; varying float tall; varying vec4 mood; varying vec3 world; ${NOISE}
      void main() { vec3 c = mix(vec3(.05, .17, .03), mix(vec3(.34, .6, .08), vec3(.62, .74, .16), mood.w), pow(tall, 1.25)); c = mix(c, vec3(.82, .68, .2), step(.86, mood.z) * smoothstep(.62, .9, tall)); c *= sun(hour) * day(vec3(1.05), vec3(.62, .5, .42), vec3(.09, .14, .2), hour); c += sun(hour) * pow(tall, 3.) * .12 * smoothstep(2., 1., hour); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m;
}
function blossoms(count) {
  const e = document.createElement('canvas'); e.width = 384; e.height = 128; const c = e.getContext('2d');
  [['#ffffff', '#ffc933', 6], ['#ff8fb4', '#ffe27a', 5], ['#ffd23c', '#c4661b', 8]].forEach(([leaf, mid, n], k) => { c.save(); c.translate(64 + k * 128, 64); for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU); const g = c.createLinearGradient(0, -10, 0, -58); g.addColorStop(0, mid); g.addColorStop(.35, leaf); c.fillStyle = g; c.beginPath(); c.ellipse(0, -34, n > 6 ? 13 : 18, 26, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = mid; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.restore(); });
  const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace; const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const root = new Float32Array(count * 4), look = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const z = -.5 + rnd() ** .7 * 3.9, x = (rnd() - .5) * (8.4 - z); root.set([x, floor_(x, z) + .26 + rnd() * .26 + .34 * Math.exp(-((Math.abs(x) - 1.55) ** 2) / .16) * step(1.6, .2, z), z, .05 + rnd() * .055], i * 4); look.set([Math.floor(rnd() * 3), rnd()], i * 2); }
  g.setAttribute('root', new T.InstancedBufferAttribute(root, 4)); g.setAttribute('look', new T.InstancedBufferAttribute(look, 2)); g.instanceCount = count;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...shared, map: { value: map } }, vertexShader: `attribute vec4 root; attribute vec2 look; uniform float time; uniform vec3 push; varying vec2 at; ${NOISE} void main() { at = vec2((uv.x + look.x) / 3., uv.y); vec3 v = root.xyz; float gust = noise(vec2(v.x * .55 - time * .9, v.z * .55 + time * .25)); v.x += gust * .13 + .02 * sin(time * 2. + look.y * 9.); vec3 away = v - push; v.xz += normalize(away.xz + .001) * exp(-dot(away, away) * 5.) * .2; vec4 e = viewMatrix * vec4(v, 1.); float a = look.y * 6.; e.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * root.w * vec2(1., .82); gl_Position = projectionMatrix * e; }`,
    fragmentShader: `uniform sampler2D map; uniform float hour; varying vec2 at; ${NOISE} void main() { vec4 c = texture2D(map, at); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * sun(hour) * day(vec3(1.), vec3(.72, .6, .5), vec3(.13, .2, .28), hour), 1.);\n#include <colorspace_fragment>\n}` }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
}
// petals in the morning, lanterns at night
const petals = (() => { const count = 46, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1, 2, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * .9); g.index = q.index; g.setAttribute('position', p); g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: count * 4 }, rnd)), 4)); g.instanceCount = count;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: shared, side: T.DoubleSide, transparent: true, vertexShader: `attribute vec4 seed; uniform float time, hour; varying vec2 at; varying float k; void main() { at = position.xy * 2.; k = seed.w; float t = time * (.035 + seed.y * .03) + seed.x, f = fract(t); vec3 v = vec3(mix(-5.5, 5.5, fract(seed.z + t * .55)), mix(3.9, -.2, f) + sin(time + seed.w * 20.) * .12, mix(-2.5, 3.6, seed.w)); float a = time * (1. + seed.y) + seed.x * 20., b = time * 1.4 + seed.z * 20.; vec3 o = vec3(position.x * .075, position.y * .05, position.z * .05); o.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * o.yz; o.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * o.xz; gl_Position = projectionMatrix * viewMatrix * vec4(v + o * smoothstep(1.7, 1.2, hour), 1.); }`,
    fragmentShader: `uniform float hour; varying vec2 at; varying float k; ${NOISE} void main() { float d = length(at * vec2(1., 1. + at.x * .3)); if (d > .98) discard; gl_FragColor = vec4(mix(vec3(1., .78, .84), vec3(1., .97, .9), step(.5, k)) * sun(hour) * day(vec3(1.), vec3(.9), vec3(.2), hour), 1.);\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m; })();
const lanterns = (() => { const count = innerWidth < 700 ? 54 : 88, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: count * 4 }, rnd)), 4)); g.instanceCount = count;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, vertexShader: `attribute vec4 seed; uniform float time, hour, wide; varying vec2 at; varying float far, on; void main() { at = position.xy * 2.; float deep = mix(1.5, -24., pow(seed.w, .7)), f = fract(seed.x + time * (.008 + seed.y * .007)); far = deep; on = smoothstep(1.1 + seed.y * .5, 1.6 + seed.y * .4, hour) * smoothstep(0., .06, f) * smoothstep(1., .9, f); float half_ = (6. - deep) * .3153; vec3 v = vec3((seed.z * 2. - 1.) * half_ * (wide * 1.1 + .15) + sin(time * .3 + seed.x * 30.) * .1, ${EYE} + mix(-.55, 1.35, f) * half_, deep); vec4 e = viewMatrix * vec4(v, 1.); float a = sin(time * .7 + seed.z * 20.) * .07; e.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * 1.25; gl_Position = projectionMatrix * e; vec2 q = (projectionMatrix * viewMatrix * vec4(v, 1.)).xy / (projectionMatrix * viewMatrix * vec4(v, 1.)).w; on *= mix(.1, 1., smoothstep(.8, 1.2, length(q / vec2(wide < 1. ? 1.5 : .62, .5)))); }`,
    fragmentShader: `varying vec2 at; varying float far, on; void main() { vec2 p = at * vec2(3.1, 2.55); float w = .62 + .2 * smoothstep(-.9, .5, p.y) - .16 * smoothstep(.5, 1., p.y), body = smoothstep(.02, -.02, max(abs(p.x) - w, max(p.y - .96, -.86 - p.y))); vec3 paper = mix(vec3(1., .86, .5), vec3(.95, .34, .08), smoothstep(-.8, .95, p.y)) * (1.05 - .35 * abs(p.x / w)) * (.93 + .07 * step(.04, abs(fract(p.x * 1.6 + .5) - .5))); float flame = exp(-dot(p - vec2(0., -.66), p - vec2(0., -.66)) * 5.); float glow = exp(-dot(at, at) * 5.5) * .34 * smoothstep(1., .6, length(at)); gl_FragColor = vec4(mix(vec3(1., .5, .16), paper + flame * .8, body), (body * .97 + (1. - body) * glow) * on);\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = 2.5; scene.add(m); return m; })();

// ---------- the portrait, with light from behind. On the way to the evening a bubble closes around it and takes it to the corner ----------
const TALL = 3.16, FACE = new T.Vector2(-.08, .54), HOLD = 1.02, me = new T.Mesh(new T.PlaneGeometry(4.9, 4.9), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, map: { value: null }, show: { value: 1 }, hold: { value: 9 }, away: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D map; uniform float hour, show, hold, away, time; varying vec2 at; ${NOISE}
    void main() {
      vec2 f = at / vec2(${(TALL * .85).toFixed(4)}, ${TALL}) + .5, d = (at - vec2(${FACE.x}, ${FACE.y})) / hold; float l = length(d), edge = smoothstep(1., 1. - fwidth(l) * 1.6, l); if (edge <= 0.) discard;
      vec4 c = texture2D(map, clamp(f, 0., 1.)) * step(0., f.x) * step(f.x, 1.) * step(0., f.y) * step(f.y, 1.); float rim = 0.; for (int i = 1; i <= 4; i++) { float k = float(i) * .0014; rim += 1. - texture2D(map, f + vec2(k * .5, k)).a; rim += 1. - texture2D(map, f + vec2(-k, k * .55)).a; } rim /= 8.;
      vec3 light = mix(c.rgb * day(vec3(1.06, 1.07, 1.06), vec3(.95, .62, .44), vec3(.2, .25, .35), hour) + sun(hour) * rim * mix(.2, .8, clamp(hour, 0., 1.)) * smoothstep(.04, .2, f.y) + low(hour) * .035, c.rgb, away);
      float skin = smoothstep(2.35, 1.5, hold), z = sqrt(max(0., 1. - l * l)), round_ = pow(1. - z, 2.2), thick = d.y * 1.15 + noise(d * 2.4 + vec2(time * .16, -time * .11)) * 1.5 + round_ * 1.6; vec3 oil = .5 + .5 * cos(6.2831 * (thick * vec3(1., 1.18, 1.42) + vec3(0., .34, .68)));
      float shine = smoothstep(.06, .0, abs(l - .8)) * smoothstep(.5, .15, abs(atan(d.y, d.x) - 2.3)) * .8, film = clamp(round_ * .9 + .05 + shine, 0., 1.) * skin, a = film + c.a * (1. - film);
      gl_FragColor = vec4((mix(oil, vec3(1.), clamp(shine + .15, 0., 1.)) * film + light * c.a * (1. - film)) / max(a, .001), a * edge * show);
      #include <colorspace_fragment>
    }` }));
me.renderOrder = 3; scene.add(me); const home = $('#home');

// ---------- the cards: a drawing outside of the bubble, the finished page inside ----------
const leaf = new T.PlaneGeometry(1, 1, 24, 1), atlas = { value: null }, ink = { value: null };
const cards = list.map((w, i) => {
  const m = new T.Mesh(leaf, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { ...shared, map: atlas, ink, cell: { value: new T.Vector2(i % 5, Math.floor(i / 5)) }, tint: { value: new T.Color(w.light) }, open: { value: 0 }, lit: { value: 0 }, curve: { value: .5 }, show: { value: 0 }, deep: { value: 0 } },
    vertexShader: 'uniform float curve; varying vec2 at; void main() { at = uv; vec3 p = position; float a = p.x * curve; if (curve > .01) { p.x = sin(a) / curve; p.z = (1. - cos(a)) / curve; } gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `uniform sampler2D map, ink; uniform vec2 cell; uniform vec3 tint; uniform vec4 bubble; uniform float open, lit, show, hour, deep, time; varying vec2 at; ${NOISE}
      void main() {
        vec2 f = .5 + vec2(at.x - .5, .5 - at.y) * .986; vec3 page = texture2D(map, vec2((cell.x + f.x) / 5., 1. - (cell.y + f.y) / 5.)).rgb; float line = texture2D(ink, vec2((cell.x + f.x) / 5., 1. - (cell.y + f.y) / 3.)).r;
        vec2 size = vec2(1., .625), d = abs((at - .5) * size) - size * .5 + .03; float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .03, soft = fwidth(edge), frame = smoothstep(.012, .008, abs(edge + .006));
        vec3 paper = day(vec3(.97, .99, .97), vec3(1., .86, .7), vec3(.07, .13, .2), hour), pen = day(vec3(.02, .2, .16), vec3(.3, .05, .03), vec3(.75, .9, 1.), hour); vec3 draw = mix(paper, pen, max(line, frame * .8)); float veil = mix(.9, .98, max(line, frame));
        float in_ = smoothstep(1.5, -1.5, distance(gl_FragCoord.xy, bubble.xy) - bubble.z * .985) * bubble.w;
        float r = distance((at - .5) * size, vec2(0.)) + (noise(at * 9. + time * .2) - .5) * .05, full = open * .68, wipe = smoothstep(full, full - .012, r) * step(.001, open), ring = exp(-pow((r - full) * 26., 2.)) * step(.001, open) * step(open, .999);
        float k = max(in_, wipe); vec3 c = mix(draw, page, k) + tint * ring * 1.5 * (1. - in_); c = mix(c, low(hour), deep * .7);
        gl_FragColor = vec4(c, smoothstep(soft, -soft, edge) * mix(veil, 1., max(k, ring)) * show);
        #include <colorspace_fragment>
      }` }));
  scene.add(m); return { m, u: m.material.uniforms, w, i, over: 0, turn: 0, pos: new T.Vector3(), size: 1, yaw: 0 };
});

// ---------- the bubble is put over the finished picture ----------
const film = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), lens = { film: { value: film.texture }, size: { value: new T.Vector2() }, time: shared.time, bubble: shared.bubble, pull: { value: new T.Vector2() }, burst: { value: 0 } };
const over = new T.Scene(), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), skin = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: lens, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D film; uniform vec2 size, pull; uniform vec4 bubble; uniform float time, burst; ${NOISE}
    void main() {
      vec2 px = gl_FragCoord.xy, uv = px / size, d = px - bubble.xy; float long_ = length(pull); if (long_ > .001) { vec2 a = pull / long_; float u = dot(d, a); d += a * u * (1. / (1. + long_) - 1.) + vec2(-a.y, a.x) * dot(d, vec2(-a.y, a.x)) * (1. / (1. - long_ * .45) - 1.); }
      float a = atan(d.y, d.x), r = bubble.z * (1. + .012 * sin(a * 3. + time * 2.2) + .008 * sin(a * 5. - time * 1.7)), l = length(d) / r, on = bubble.w * smoothstep(1., 1. - 2.2 / r, l) * (1. - burst); vec3 c = texture2D(film, uv).rgb;
      if (on > 0.) {
        float z = sqrt(max(0., 1. - l * l)), rim = pow(1. - z, 2.2); vec3 n = vec3(d / r, z); vec2 b = -n.xy * (pow(l, 6.) * .34 + .03) * r / size; vec3 in_ = vec3(texture2D(film, uv + b * 1.05).r, texture2D(film, uv + b).g, texture2D(film, uv + b * .95).b);
        float thick = n.y * 1.15 + noise(n.xy * 2.4 + vec2(time * .16, -time * .11)) * 1.5 + rim * 1.6; vec3 oil = .5 + .5 * cos(6.2831 * (thick * vec3(1., 1.18, 1.42) + vec3(0., .34, .68)));
        in_ = mix(in_, in_ * .72 + oil * .72, rim * .9) + oil * .035; vec2 q = n.xy; float w1 = smoothstep(.055, .0, abs(length(q) - .77)) * smoothstep(.5, .15, abs(atan(q.y, q.x) - 2.3)), w2 = smoothstep(.04, .0, abs(length(q) - .84)) * smoothstep(.32, .05, abs(atan(q.y, q.x) + .85)); in_ += w1 * .62 + w2 * .32 + smoothstep(.06, .03, length(q - vec2(-.38, .66))) * .7;
        c = mix(c, in_, on);
      }
      if (burst > 0. && burst < 1.) for (int i = 0; i < 14; i++) { float k = float(i), g = k / 14. * 6.2831 + hash(vec2(k, 1.)), t = burst; vec2 o = vec2(cos(g), sin(g)) * bubble.z * (1. + t * (.5 + hash(vec2(k, 2.)))) - vec2(0., t * t * 60.); c += vec3(.9) * smoothstep(5., 2., distance(d, o)) * (1. - t) * bubble.w; }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` })); skin.frustumCulled = false; over.add(skin);

// ---------- what the visitor does ----------
let ratio = 1, W = 1, H = 1, under = 0, born = 0, ready = false, at = { x: 0, y: 0, vx: 0, vy: 0, r: 0 }, hit = null, held = null, spin = 0, whirl = 0, now_ = -1, burst = -1, goal = null, idle = 0, roam = { n: 0, t: 0 }, tapped = null, place = 0;
const FIRST = 1.15, EACH = .6, tag = $('#tag'), caption = $('#caption'), hero = $('#hero'), last = $('#contact'), all = $('#all');
const go = (n) => scrollTo({ top: walk.offsetTop + innerHeight * (FIRST + EACH * clamp(n, 0, N - 1)) + 1, behavior: still ? 'instant' : 'smooth' });
$('#next').onclick = () => go(Math.max(0, now_) + 1); $('#back').onclick = () => go(now_ - 1); $('#start').onclick = (e) => { e.preventDefault(); go(0); }; home.onclick = (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' }); };
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || now_ < 0 || caption.inert) return; if (e.key === 'ArrowRight') go(now_ + 1); else if (e.key === 'ArrowLeft') go(now_ - 1); });
const ray = new T.Raycaster(), v2 = new T.Vector2(), inv = new T.Matrix4(), line = new T.Ray(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), v3 = new T.Vector3();
function find(x, y) { ray.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / H * 2), camera); let best = null; for (const c of cards) { if (c.u.show.value < .5) continue; line.copy(ray.ray).applyMatrix4(inv.copy(c.m.matrixWorld).invert()); if (line.intersectPlane(plane, v3) && Math.abs(v3.x) < .5 && Math.abs(v3.y) < .5 && (!best || c.pos.z > best.pos.z)) best = c; } return best; }
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, y: e.clientY, last: e.clientX, far: 0, card: find(e.clientX, e.clientY) }; });
addEventListener('pointermove', (e) => { idle = 0; if (!held) return; held.far = Math.max(held.far, Math.hypot(e.clientX - held.x, e.clientY - held.y)); const d = (e.clientX - held.last) / W; held.last = e.clientX; if (held.far > 6) { whirl = damp(whirl, d * 130, .4, 1); spin += d * 2.4; } });
const drop = (e) => { if (!held) return; const h = held; held = null; if (e.type !== 'pointerup' || h.far > 8 || !h.card) { if (h.far > 50 && now_ >= 0 && !caption.inert) go(now_ + (e.clientX < h.x ? 1 : -1)); return; }
  const c = h.card; if (now_ >= 0 && !caption.inert && c.i !== now_) { go(c.i); return; } if (e.pointerType !== 'mouse' && tapped !== c && now_ < 0) { tapped = c; return; } if (still) { location.href = c.w.url; return; } burst = 0; goal = c.w.url; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('pageshow', () => { burst = -1; goal = null; });

// ---------- every picture of the film ----------
function frame(dt, time) {
  shared.time.value = still ? 4 : time; if (ready) born = still ? 9 : born + dt; const y = scrollY - walk.offsetTop, screens = y / H, top = last.getBoundingClientRect().top;
  place = still ? screens : damp(place, screens, 7, dt); const evening = step(.1, FIRST * .85, place), night = step(.9, .15, top / H), hour = evening + night; shared.hour.value = hour;
  const raw = clamp((place - FIRST) / EACH, 0, N - 1), whole = Math.floor(raw), part = raw - whole, index = whole + step(.22, .78, part), row = step(.25, FIRST * .95, place);
  // the camera breathes with the pointer
  const narrow = clamp((1.25 - W / H) / .8), px = mouse.on && !mouse.touch ? mouse.u : 0, py = mouse.on && !mouse.touch ? mouse.v : 0; camera.position.x = damp(camera.position.x, px * .22, 2.5, dt); camera.position.y = damp(camera.position.y, EYE + py * .08, 2.5, dt); camera.position.z = 6 + narrow * 1.5; camera.lookAt(camera.position.x * .3, EYE + (camera.position.y - EYE) * .3, 0); shared.shift.value.set(camera.position.x, 0);
  // the portrait
  const shut = step(.06, .5, place), away = step(.3, .95, place), u = me.material.uniforms, dot_ = narrow > .5 ? 25 : 30, left = home.offsetLeft + dot_, high = home.offsetTop + dot_; u.show.value = step(.2, 1.1, born); u.hold.value = mix(2.75, HOLD, shut); u.away.value = away; me.renderOrder = away > .02 ? 5.95 : 3;
  camera.updateMatrixWorld(); v3.set(left / W * 2 - 1, 1 - high / H * 2, .5).unproject(camera).sub(camera.position); v3.multiplyScalar(-camera.position.z / v3.z).add(camera.position);   // the corner of the window, at the distance of the portrait
  const small = mix(1, dot_ / HOLD / (H / (2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360))), away), mx = .16 - narrow * .06, my = Math.min(EYE + .16 - narrow * .24, EYE + (.5 - under / H) * 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360) - 1.4); me.scale.setScalar(small);
  me.position.set(mix(mx + FACE.x, v3.x, away) - FACE.x * small, mix(my + FACE.y, v3.y, away) - FACE.y * small, 0); const list_ = all.getBoundingClientRect(); home.inert = away < .98 || (list_.top < 80 && list_.bottom > 0);
  // the cards: around the head in the morning, in a row in the evening
  if (!held) { spin += whirl * dt; whirl = damp(whirl, 0, 2.2, dt); } if (!still) spin += dt * .085 * (hit || tapped ? .15 : 1); hit = null;
  const big = Math.min(3.2, (6 + narrow * 1.5) * .63 * (W / H) * .84);
  for (const c of cards) {
    const a = c.i / N * TAU + spin, s = Math.sin(a), k = Math.cos(a), wide = mix(2.95, 1.42, narrow), ox = s * wide, oz = k * mix(1.9, 1.5, narrow), oy = EYE + mix(.34, .36, narrow) - k * mix(.8, .9, narrow) + .07 * Math.sin(time * .8 + c.i * 2) * (still ? 0 : 1), osize = mix(1.06, .74, narrow);
    const d = c.i - index, f = Math.min(1, Math.abs(d)), g = Math.sign(d) * (f * (big * .5 + .62) + Math.max(0, Math.abs(d) - 1) * 1.12), rsize = mix(big, .95, step(0, 1, f)), m = clamp(row * 1.35 - (c.i % 6) * .06), e = m * m * (3 - 2 * m);
    c.pos.set(mix(ox, g, e), mix(oy, EYE + mix(.55, .66, narrow) + Math.sin(Math.PI * e) * .7, e), mix(oz, -Math.min(2.5, Math.abs(d)) * .55, e)); c.yaw = mix(-s * .62, -clamp(d, -1, 1) * .62, e); c.size = mix(osize, rsize, e);
    c.over = damp(c.over, c === c_over ? 1 : 0, 8, dt); const grown = step(.5 + c.i * .06, 1.2 + c.i * .06, born), sz = c.size * (1 + c.over * .07) * mix(.6, 1, grown);
    c.m.position.copy(c.pos); c.m.rotation.set(0, c.yaw, Math.sin(time * .6 + c.i) * .025 * (still ? 0 : 1) * (1 - e)); c.m.scale.set(sz, sz * .625, sz); c.m.updateMatrixWorld(); c.u.curve.value = mix(.55, .3, e);
    const near = e * step(.5, .08, Math.abs(d)); c.u.open.value = e > .8 ? (Math.abs(d) < .5 ? step(.42, .02, Math.abs(d)) : 0) : 0; c.u.show.value = grown * (1 - night) * mix(1, step(4.2, 3, Math.abs(d)), e); c.u.deep.value = mix(clamp(-c.pos.z / 2.4), clamp(Math.abs(d) / 3.5), e) * .8; c.m.visible = c.u.show.value > .01; c.m.renderOrder = mix(0, 1, 0) + (c.pos.z < 0 && e < .5 ? 2.6 + c.pos.z * .01 : 5 + c.pos.z * .1 + near * .2);
  }
  // the bubble: follows the pointer like something light, and drifts from drawing to drawing when nobody moves it
  idle += dt; const r0 = Math.min(W, H) * (W < 700 ? .2 : .145), free = !mouse.on || mouse.touch; let tx = mouse.x, ty = mouse.y, want = r0;
  if (tapped && now_ < 0) { v3.copy(tapped.pos).project(camera); tx = (v3.x + 1) / 2 * W; ty = (1 - v3.y) / 2 * H; want = r0 * 1.2; }
  else if (free && !held) { roam.t -= dt; if (roam.t < 0 || Math.abs(v3.copy(cards[roam.n].pos).project(camera).x) > .85) { roam.t = 3.4; const front = cards.filter((c) => c.pos.z > -.4 && Math.abs(v2.copy(v3.copy(c.pos).project(camera)).x) < .72); roam.n = (front[Math.floor(rnd() * front.length)] || cards[0]).i; } const c = cards[roam.n]; v3.copy(c.pos).project(camera); tx = (v3.x + 1) / 2 * W + Math.sin(time * .9) * 14; ty = (1 - v3.y) / 2 * H + Math.cos(time * .7) * 12; }
  const card = ready && night < .2 && !free ? find(mouse.x, mouse.y) : null; c_over = card || tapped; if (card) want = r0 * 1.28; if (now_ >= 0) want *= .72; if (night > .5) want = r0 * .8; hit = card; if (place > .5) tapped = null;
  const stiff = still ? 60 : free ? 2.6 : 11, ox = at.x, oy = at.y; at.x = damp(at.x, tx, stiff, dt); at.y = damp(at.y, ty, stiff, dt); at.vx = damp(at.vx, (at.x - ox) / Math.max(dt, .004), 9, dt); at.vy = damp(at.vy, (at.y - oy) / Math.max(dt, .004), 9, dt); at.r = damp(at.r, want, 6, dt);
  const speed = Math.hypot(at.vx, at.vy), pull = still ? 0 : Math.min(.3, speed / 5200); lens.pull.value.set(at.vx, -at.vy).multiplyScalar(speed > 1 ? pull / speed : 0);
  if (burst >= 0) { burst += dt / .42; if (burst >= 1 && goal) { const u = goal; goal = null; location.href = u; } } lens.burst.value = clamp(burst); shared.bubble.value.set(at.x * ratio, (H - at.y) * ratio, at.r * ratio * (burst > 0 ? 1 + clamp(burst) * .5 : 1), step(.9, 1.7, born));
  ray.setFromCamera(v2.set(at.x / W * 2 - 1, 1 - at.y / H * 2), camera); const reach = (1.1 - ray.ray.origin.z) / ray.ray.direction.z; ray.ray.at(reach, shared.push.value);
  // words
  hero.style.opacity = step(.9, 1.6, born) * (1 - step(.08, .4, place)); hero.inert = place > .3; const end = clamp(1 - top / H), shown = step(FIRST * .82, FIRST, place) * (1 - step(.05, .3, end)); caption.style.opacity = shown; caption.inert = shown < .4;
  const n = place > FIRST * .7 ? Math.round(raw) : -1; if (n !== now_) { now_ = n; if (n >= 0) { const w = list[n]; caption.querySelector('h2').textContent = w.name; caption.querySelector('p').textContent = `${w.line}. ${w.result}`; const a = caption.querySelector('a'); a.href = w.url; a.textContent = `Open ${w.name}`; $('#back').disabled = n === 0; $('#next').disabled = n === N - 1; $('#where').textContent = `${n + 1} of ${N}`; } }
  const named = (hit && (now_ < 0 || hit.i !== now_) ? hit : null) || (now_ < 0 ? tapped : null); tag.classList.toggle('on', !!named && burst < 0); tag.classList.toggle('tap', !!named && named === tapped); if (named) { if (tag.dataset.id !== named.w.id) { tag.dataset.id = named.w.id; tag.href = named.w.url; tag.textContent = (named === tapped || now_ < 0 ? 'Open ' : '') + named.w.name; } tag.style.transform = `translate(${clamp(at.x, 90, W - 90)}px, ${Math.min(at.y + at.r + 10, H - 130)}px) translateX(-50%)`; }
  document.documentElement.classList.toggle('dusk', hour > .55); canvas.style.cursor = free ? '' : 'none';
  const gl = show.gl; gl.setRenderTarget(film); gl.render(scene, camera); gl.setRenderTarget(null); gl.render(over, flat);
}
let c_over = null;
const show = stage(canvas, { antialias: false, frame, sharp: 1.5, resize: (w, h, r) => { W = w; H = h; ratio = r; const name = $('h1'); under = w <= 860 ? name.offsetTop + name.offsetHeight + 4 : 0;   // on a narrow screen the head stays under the name
   camera.aspect = w / h; camera.updateProjectionMatrix(); film.setSize(Math.round(w * r), Math.round(h * r)); lens.size.value.set(Math.round(w * r), Math.round(h * r)); shared.wide.value = w / h; } });
if (show) {
  const s = show.phone ? '-s' : ''; plants(show.phone ? 9000 : 24000, 1); blossoms(show.phone ? 130 : 300);
  const load = (file, set, color = true) => pics.load(file, (t) => { if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, show.gl.capabilities.getMaxAnisotropy()); set(t); });
  load(`/templates/lib/works/sheets${s}.webp`, (t) => { atlas.value = t; }); load(`/templates/bubble/drawings${s}.webp`, (t) => { ink.value = t; }, false); load('/templates/bubble/me.webp', (t) => { me.material.uniforms.map.value = t; });
  const ball = $('#load'); loads.onProgress = (_, a, b) => { ball.style.setProperty('--done', a / b); }; loads.onLoad = () => { ready = true; at.x = W / 2; at.y = H / 2; document.documentElement.classList.add('ready'); };
  show.start(); window.bubble = { cards, shared, camera, scene, show };
}
