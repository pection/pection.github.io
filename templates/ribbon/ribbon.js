// Ribbon: the works are sheets of cloth on a train that flies behind and in front of the headline.
// Then they fall into a grid, and at the end they form an eye that looks at the pointer.
import * as T from '/templates/lib/three.js';
import { still, clamp, mix, step, damp, works, stage, pointer } from '/templates/lib/kit.js';

const $ = (q) => document.querySelector(q), TAU = Math.PI * 2, canvas = $('canvas'), fly = $('#fly'), list = works($('#works')), N = list.length;
const WIDE = 2.5, TALL = WIDE * .625, GAP = 2.64, CARS = 18, NAMES = [1, 0, 7, 4, 9, 3];   // the train is twelve first views and six others
const LIGHT = new T.Color('#e6e9ec'), DARK = new T.Color('#0d0f12'), FAR = 10;              // the camera stands 10 in front of the headline
const scene = new T.Scene(), camera = new T.PerspectiveCamera(35, 1, .2, 60), mouse = pointer(document.body), loads = new T.LoadingManager(), back = LIGHT.clone(); scene.background = back; camera.position.z = FAR;

// ---------- the way of the train ----------
const WAY = new T.CatmullRomCurve3([[-17, -5.2, -9], [-9, -3.5, -6], [-2, -2, -4.6], [4.4, -.9, -3.2], [7, .25, 0], [4.4, .75, 3.3], [0, .1, 5], [-4.2, -.7, 3.4], [-6.6, -.1, 0], [-3.8, 1.55, -3.6], [1.6, 3, -6], [8.4, 5.4, -9], [17, 8.4, -13]].map((p) => new T.Vector3(...p)), false, 'centripetal');
WAY.arcLengthDivisions = 2000; const LONG = WAY.getLength(), STEPS = 512, way = new Float32Array(STEPS * 2 * 4), at = new T.Vector3(), dir = new T.Vector3(), side = new T.Vector3(), turnA = new T.Vector3(), turnB = new T.Vector3();
for (let i = 0; i < STEPS; i++) {   // the place and the upward side of the cloth, leaning into the curves like a race track
  const u = i / (STEPS - 1); WAY.getPointAt(u, at); WAY.getTangentAt(u, dir); WAY.getTangentAt(Math.max(0, u - .02), turnA); WAY.getTangentAt(Math.min(1, u + .02), turnB);
  const lean = clamp((turnA.x * turnB.z - turnA.z * turnB.x) * 1.3, -.55, .55); side.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize().applyAxisAngle(dir, lean);
  way.set([at.x, at.y, at.z, 0], i * 4); way.set([side.x, side.y, side.z, 0], (STEPS + i) * 4);
}
const wayMap = new T.DataTexture(way, STEPS, 2, T.RGBAFormat, T.FloatType); wayMap.needsUpdate = true;

// ---------- the cloth ----------
const shared = { map: { value: null }, way: { value: wayMap }, time: { value: 0 }, head: { value: 0 }, sky: { value: 5 }, back: { value: back }, drops: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, -99, 0)) }, spin: { value: new T.Matrix3() }, eye: { value: new T.Vector4(0, 0, 0, 2.4) }, ratio: { value: TALL / WIDE } };
function cloth(MODE, count, cells) {   // MODE 0: on the train, 1: in the grid, 2: on the eye
  const plane = new T.PlaneGeometry(1, 1, 30, 18), g = new T.InstancedBufferGeometry(); g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.instanceCount = count;
  g.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(cells.flatMap((c) => [c % 5, Math.floor(c / 5)])), 2));
  const box = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), mood = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4); box.setUsage(T.DynamicDrawUsage); mood.setUsage(T.DynamicDrawUsage); g.setAttribute('box', box); g.setAttribute('mood', mood);
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    defines: { MODE }, uniforms: shared, side: T.DoubleSide, alphaToCoverage: true,
    vertexShader: `
      attribute vec2 cell; attribute vec4 box;   // box: the place in the grid, or the angles on the eye
      attribute vec4 mood;                       // how far it has come, a number of its own, 1 under the pointer, brightness
      uniform sampler2D way; uniform float time, head, sky; uniform vec4 drops[10], eye; uniform mat3 spin;
      varying vec2 tex, flat2; varying vec3 normal2, place2; varying float shine, size2;
      vec3 read(float s, int row) { float f = clamp(s / ${LONG.toFixed(4)}, 0., 1.) * ${(STEPS - 1).toFixed(1)}; int i = int(f); return mix(texelFetch(way, ivec2(i, row), 0).xyz, texelFetch(way, ivec2(min(i + 1, ${STEPS - 1}), row), 0).xyz, f - float(i)); }
      vec3 put(vec2 p) {
        #if MODE == 0
          float s = head - mood.x + p.x * ${WIDE.toFixed(2)}; vec3 a = read(s, 0), b = read(s, 1), t = normalize(read(s + .05, 0) - read(s - .05, 0)), n = cross(t, b);
          return a + b * p.y * ${TALL.toFixed(4)} + n * (sin(s * 1.15 - time * 1.7 + p.y * 1.4) * .11 + sin(s * 2.7 + time * 2.3) * .035);
        #elif MODE == 1
          float late = clamp(mood.x * 1.3 - (.5 + p.y) * .16 - mood.y * .14, 0., 1.), e = late * late * (3. - 2. * late), air = (1. - e);
          vec3 v = vec3(box.xy + p * box.zw, 0.); v.y = mix(v.y, sky + p.y * box.w + mood.y * 2., air); v.x += air * sin(mood.y * 40.) * 1.6; v.z += air * 2.5;
          v.z += sin(p.x * 5. + p.y * 3. + time * 5. + mood.y * 9.) * .3 * sin(late * 3.1416) + mood.z * (.22 + .05 * sin(p.x * 4. + time * 3.));
          for (int i = 0; i < 10; i++) { float age = time - drops[i].z; if (age < 0. || age > 2.6) continue; float d = distance(v.xy, drops[i].xy) - age * 2.1; v.z += sin(d * 9.) * exp(-abs(d) * 2.6) * exp(-age * 1.9) * drops[i].w; }
          return v;
        #else
          float a = box.x + p.x * box.z, b = box.y + p.y * box.w, far = eye.w * (1. + (1. - mood.x) * (3. + mood.y * 3.)); a += (1. - mood.x) * (1.6 + mood.y);
          return eye.xyz + spin * (vec3(sin(b) * cos(a), sin(b) * sin(a), cos(b)) * (far + .03 * sin(a * 6. + time * 2.) + mood.z * .16));
        #endif
      }
      void main() {
        vec2 p = position.xy; vec3 v = put(p), x = put(p + vec2(.02, 0.)) - v, y = put(p + vec2(0., .03)) - v; normal2 = normalize(cross(x, y)); place2 = v; flat2 = p; shine = mood.w; size2 = mood.z;
        tex = (cell + .5 + vec2(p.x, -p.y) * .986) / 5.; gl_Position = projectionMatrix * viewMatrix * vec4(v, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 back; uniform float ratio; varying vec2 tex, flat2; varying vec3 normal2, place2; varying float shine, size2;
      void main() {
        vec2 uv = tex; vec3 n = normalize(normal2);
        #if MODE == 0
          if (!gl_FrontFacing) { uv.x = (floor(tex.x * 5.) + 1. - fract(tex.x * 5.)) / 5.; n = -n; }   // the picture is never seen in a mirror
        #endif
        vec3 c = texture2D(map, vec2(uv.x, 1. - uv.y)).rgb; float lamp = dot(n, normalize(vec3(-.35, .55, .75)));
        #if MODE == 2
          lamp = lamp * .5 + .45;
        #endif
        c = c * (.5 + .62 * max(0., lamp)) + pow(max(0., dot(n, normalize(vec3(-.3, .5, 1.4)))), 30.) * .05;
        #if MODE == 0
          c = mix(c, back, smoothstep(9.5, 17., distance(place2, cameraPosition)) * .74);
        #endif
        vec2 size = vec2(1., ratio), d = abs(flat2 * size) - size * .5 + .022; float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .022, soft = fwidth(edge);
        gl_FragColor = vec4(c * shine, smoothstep(soft, -soft, edge));
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false; scene.add(mesh); return { mesh, box, mood, count };
}
const train = cloth(0, CARS, [...list.keys(), ...Array.from({ length: CARS - N }, (_, i) => N + i)]), grid = cloth(1, N, [...list.keys()]), COUNT = 24, ball = cloth(2, COUNT, [...Array(COUNT).keys()]);
const nameOf = (i) => i < N ? list[i] : list[NAMES[i - N]];
train.mesh.renderOrder = 1; grid.mesh.renderOrder = ball.mesh.renderOrder = 2;
for (let i = 0; i < CARS; i++) train.mood.setXYZW(i, i * GAP, 0, 0, 1);
// shadows under the sheets of the grid
const shade = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float dark; varying vec2 at; varying float d; void main() { at = uv; d = dark; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 at; varying float d; void main() { vec2 e = smoothstep(vec2(0.), vec2(.13, .2), at) * smoothstep(vec2(0.), vec2(.13, .2), 1. - at); gl_FragColor = vec4(.05, .07, .1, e.x * e.y * d); }' }), N);
const dark = new T.InstancedBufferAttribute(new Float32Array(N), 1); shade.geometry.setAttribute('dark', dark); shade.frustumCulled = false; scene.add(shade);

// the iris is the picture of a lens between two polarizing filters, from the lens research
const iris = new T.Mesh(new T.CircleGeometry(1, 64), new T.ShaderMaterial({ transparent: true, uniforms: { map: { value: null }, wide: { value: .3 }, show: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, -dot(position.xy, position.xy) * .2, 1.); }',
  fragmentShader: 'uniform sampler2D map; uniform float wide, show; varying vec2 at; void main() { float r = length(at); float a = atan(at.y, at.x), k = mix(.5, 1., smoothstep(wide, 1., r)); vec3 c = texture2D(map, at / max(r, .001) * k * .49 * r / max(r, .001) + .5).rgb; c *= .92 + .16 * sin(a * 60.) * smoothstep(wide, .9, r); c = mix(vec3(.004), c, smoothstep(wide, wide + .05, r)); c *= 1. - smoothstep(.86, 1., r) * .85; c += smoothstep(.16, .1, length(at - vec2(-.3, .34))) * .9; gl_FragColor = vec4(c, smoothstep(1., .985, r) * show);\n#include <colorspace_fragment>\n}' }));
iris.renderOrder = 3; scene.add(iris);

// ---------- the headline, drawn as flat pictures that stand between the near and the far part of the train ----------
const lines = [];
function write(w, h, ratio) {
  for (const l of lines) { scene.remove(l); l.material.uniforms.map.value.dispose(); l.material.dispose(); } lines.length = 0;
  const tall = w / h < .9, words = tall ? ['I teach', 'machines', 'to see.'] : ['I teach machines', 'to see.'], font = (s) => `850 ${s}px "Sofia Condensed", "Arial Narrow", sans-serif`, c = document.createElement('canvas').getContext('2d'), side = clamp(w * .034, 20, 64);
  c.font = font(100); const wide = Math.max(...words.map((t) => c.measureText(t).width)), low = tall ? $('.say').offsetTop - 10 : h, high = tall ? 70 : 0, size = Math.min((w - side * 2) / wide * 100, h * (tall ? .2 : .36), (low - high) / words.length / .84), r = Math.min(ratio, 2048 / Math.max(w, 1) * 1.6);
  words.forEach((text, i) => {
    const e = document.createElement('canvas'), p = e.getContext('2d'); p.font = font(size * r); const tw = p.measureText(text).width + size * r * .06; e.width = Math.ceil(tw); e.height = Math.ceil(size * r * 1.06); p.font = font(size * r); p.fillStyle = '#101317'; p.textBaseline = 'alphabetic'; p.fillText(text, 0, size * r * .8);
    const map = new T.CanvasTexture(e); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
    const lw = tw / r, lh = e.height / r, block = words.length * size * .82, x = i === words.length - 1 ? (tall ? w - side - lw : w - side - lw) : side, y = high + (low - high - block) * (tall ? .6 : .5) + i * size * .82 - size * .12;
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: map }, box: { value: new T.Vector4((x + lw / 2) / w * 2 - 1, 1 - (y + lh / 2) / h * 2, lw / w * 2, lh / h * 2) }, move: { value: 0 }, deep: { value: 0 } },
      vertexShader: 'uniform vec4 box; uniform float move, deep; varying vec2 at; void main() { at = uv; gl_Position = vec4(box.x + position.x * box.z + move, box.y + position.y * box.w, deep, 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 at; void main() { gl_FragColor = texture2D(map, at);\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 1.5; m.userData.side = i % 2 ? 1 : -1; lines.push(m); scene.add(m);
  });
}

// ---------- the boxes that find the works ----------
const layer = $('#boxes'), pool = Array.from({ length: 5 }, () => { const a = document.createElement('a'); a.tabIndex = -1; a.append(document.createElement('b')); a.hidden = true; layer.append(a); return { a, car: -1, x: 0, y: 0, w: 0, h: 0, seen: 0 }; });
const spot = new T.Vector3(), up = new T.Vector3(), q = new T.Vector3(); let ticked = 0;
const read = (s, row, v) => { const f = clamp(s / LONG) * (STEPS - 1), i = Math.floor(f), j = Math.min(i + 1, STEPS - 1), k = f - i, o = row * STEPS; return v.set(mix(way[(o + i) * 4], way[(o + j) * 4], k), mix(way[(o + i) * 4 + 1], way[(o + j) * 4 + 1], k), mix(way[(o + i) * 4 + 2], way[(o + j) * 4 + 2], k)); };
function detect(now, on) {   // looks eight times a second, like a detector that works on a film
  if (now - ticked < .12) return; ticked = now; const found = [], seen = [];
  if (on) for (let i = 0; i < CARS; i++) {
    const s = head - i * GAP; if (s < WIDE || s > LONG - WIDE) continue; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, near = 99;
    for (const dx of [-.5, -.25, 0, .25, .5]) { read(s + dx * WIDE, 0, spot); read(s + dx * WIDE, 1, up); for (const dy of [-.5, .5]) { q.copy(spot).addScaledVector(up, dy * TALL); near = Math.min(near, FAR - q.z); q.project(camera); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } }
    const w = x1 - x0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; seen.push({ i, x0, x1, y0, y1, near }); if (w < .17 || w > 1.5 || Math.abs(mx) > .86 || Math.abs(my) > .84 || x0 < -1.02 || x1 > 1.02) continue; found.push({ i, x: (x0 + 1) / 2 * innerWidth, y: (1 - y1) / 2 * innerHeight, w: w / 2 * innerWidth, h: (y1 - y0) / 2 * innerHeight, near, mx, my });
  }
  const keep = found.filter((f) => !seen.some((s) => s.near < f.near - .05 && s.i !== f.i && f.mx > s.x0 && f.mx < s.x1 && f.my > s.y0 && f.my < s.y1)).sort((a, b) => a.near - b.near).slice(0, innerWidth < 760 ? 2 : 4);   // nobody finds what stands behind another sheet
  for (const b of pool) if (b.car >= 0 && !keep.some((f) => f.i === b.car)) { b.car = -1; b.a.hidden = true; }
  for (const f of keep) {
    let b = pool.find((k) => k.car === f.i), fresh = false; if (!b) { b = pool.find((k) => k.car < 0); if (!b) continue; b.car = f.i; fresh = true; const w = nameOf(f.i); b.a.href = w.url; b.a.firstChild.textContent = w.name; b.a.hidden = false; }
    const shake = () => (Math.random() - .5) * 4, pad = fresh ? 14 : 3; Object.assign(b, { x: f.x - pad + shake(), y: f.y - pad + shake(), w: f.w + pad * 2, h: f.h + pad * 2 }); b.a.style.transform = `translate(${b.x}px, ${b.y}px)`; b.a.style.width = `${b.w}px`; b.a.style.height = `${b.h}px`;
  }
}

// ---------- what the visitor does ----------
let head = 0, born = 0, go = 0, ready = false, wide = 1, unit = 1, gaze = { x: 0, y: 0, wait: 0, tx: 0, ty: 0 }, nextDrop = 0, lastDrop = { x: 0, y: 0 }, pupil = .3;
const holes = list.map((w) => w.li.querySelector('.hole')), last = $('#contact'), ask = $('#contact h2'), hover = list.map(() => 0); let over = -1;
list.forEach((w, i) => { const a = w.li.querySelector('a'); for (const t of ['pointerenter', 'focus']) a.addEventListener(t, () => { over = i; }); for (const t of ['pointerleave', 'blur']) a.addEventListener(t, () => { if (over === i) over = -1; }); });
const world = (x, y) => [(x / innerWidth * 2 - 1) * unit * wide, (1 - y / innerHeight * 2) * unit];   // pixels to the plane of the headline
addEventListener('pointermove', (e) => { const [x, y] = world(e.clientX, e.clientY), far = Math.hypot(x - lastDrop.x, y - lastDrop.y); if (far < .34 || still) return; lastDrop = { x, y }; shared.drops.value[nextDrop++ % 10].set(x, y, shared.time.value, Math.min(.16, .05 + far * .07)); }, { passive: true });

// ---------- every picture of the film ----------
const euler = new T.Euler(), m4 = new T.Matrix4(), v1 = new T.Vector3(), v2 = new T.Vector3(), q0 = new T.Quaternion();
function frame(dt, now) {
  shared.time.value = still ? 1 : now; if (ready) born = still ? 9 : born + dt; const H = innerHeight, room = fly.offsetHeight - H, want = clamp(scrollY / room, 0, 1.3); go = still ? want : damp(go, want, 7, dt);
  const come = step(0, 1, clamp(born / 2.1)) ** .8, top = last.getBoundingClientRect().top, night = step(.5, .12, top / H); back.copy(LIGHT).lerp(DARK, night); document.documentElement.classList.toggle('night', night > .5);
  // the train
  const start = wide < 1 ? 25.5 : 24.6; head = come * start + go * (LONG + CARS * GAP - start) + (still ? 0 : Math.sin(now * .5) * .25); shared.head.value = head; const flying = go < 1.01; train.mesh.visible = flying; detect(now, flying && born > 1.7);
  const nx = mouse.on ? mouse.u : 0, ny = mouse.on ? mouse.v : 0, loose = still ? 0 : step(.8, .3, go); camera.position.x = damp(camera.position.x, nx * .32 * loose, 3, dt); camera.position.y = damp(camera.position.y, ny * .2 * loose, 3, dt); camera.lookAt(camera.position.x * .4, camera.position.y * .4, 0);
  const deep = v1.set(0, 0, .2).project(camera).z; for (const [i, l] of lines.entries()) { const u = l.material.uniforms; u.deep.value = deep; u.move.value = l.userData.side * ((1 - step(0, 1, clamp((born - .1 - i * .12) / 1.3))) * 2.4 + step(.12, .52, go) * 2.5); l.visible = go < .6; }
  // the grid: every sheet falls onto the empty place of its work in the page
  let any = false; for (let i = 0; i < N; i++) {
    const r = holes[i].getBoundingClientRect(), seen = r.top < H * 1.25 && r.bottom > -H * .3, [x, y] = world(r.left + r.width / 2, r.top + r.height / 2), w = r.width / H * 2 * unit, h = r.height / H * 2 * unit, column = Math.round(r.left / Math.max(1, r.width)); any ||= seen;
    const was = grid.mood.getX(i), down = still || r.bottom < 0 ? 1 : r.top > H * 1.2 ? 0 : was > 0 || r.top + column * 40 < H * .97 ? Math.min(1, was + dt / 1.1) : 0; hover[i] = damp(hover[i], over === i ? 1 : 0, 7, dt);
    grid.box.setXYZW(i, x, y, w, h); grid.mood.setXYZW(i, down, (i * .618) % 1, hover[i], 1); const e = step(.75, 1, down), o = .05 + hover[i] * .22; m4.compose(v1.set(x + o * .6, y - o - .05, -.06), q0, v2.set(w * 1.13, h * 1.19, 1)); shade.setMatrixAt(i, m4); dark.setX(i, e * (.3 - hover[i] * .08));
  }
  grid.mesh.visible = shade.visible = any; grid.box.needsUpdate = grid.mood.needsUpdate = dark.needsUpdate = shade.instanceMatrix.needsUpdate = true;
  // the eye
  const see = clamp((H * 1.05 - top) / (H * .95)); ball.mesh.visible = iris.visible = see > .01;
  if (ball.mesh.visible) {
    const narrow = wide < .95, room = ask.offsetTop - 76, R = narrow ? Math.min(unit * wide * .84, room / H * unit * .93) : Math.min(unit * .84, unit * wide * .5), cx = narrow ? 0 : unit * wide - R * 1.06 - unit * .05, cy = (narrow ? (1 - (72 + room / 2) / H * 2) * unit : .0) + (top > 0 ? -top / H * 1.2 * unit : 0); shared.eye.value.set(cx, cy, -R * .35, R);
    if (!mouse.on || mouse.touch) { gaze.wait -= dt; if (gaze.wait < 0) { gaze.wait = .9 + Math.random() * 2.2; gaze.tx = (Math.random() - .5) * 1.1; gaze.ty = (Math.random() - .5) * .8; } } else { const [x, y] = world(mouse.x, mouse.y); gaze.tx = clamp((x - cx) / R / 1.7, -.62, .62); gaze.ty = clamp((y - cy) / R / 1.7, -.55, .55); }
    gaze.x = damp(gaze.x, gaze.tx, 9, dt); gaze.y = damp(gaze.y, gaze.ty, 9, dt); euler.set(-gaze.y, gaze.x, 0); m4.makeRotationFromEuler(euler); shared.spin.value.setFromMatrix4(m4);
    for (let i = 0; i < COUNT; i++) { const ring = i < 9 ? 0 : 1, k = ring ? i - 9 : i, per = ring ? 15 : 9, a = k / per * TAU + (still ? 0 : now * (ring ? -.05 : .07)) + ring * .2, grown = clamp(see * 1.5 - (i * .618 % 1) * .45); ball.box.setXYZW(i, a, ring ? 1.38 : .84, -TAU / per * .93, ring ? .44 : .52); ball.mood.setXYZW(i, grown * grown * (3 - 2 * grown), i * .618 % 1, 0, .95); }
    ball.box.needsUpdate = ball.mood.needsUpdate = true; const hot = last.matches(':has(a:hover)'); pupil = damp(pupil, hot ? .5 : .3, 5, dt);
    iris.position.set(0, 0, R * .855).applyMatrix4(m4).add(v1.set(cx, cy, -R * .35)); iris.quaternion.setFromRotationMatrix(m4); iris.scale.setScalar(R * .535); iris.material.uniforms.wide.value = pupil; iris.material.uniforms.show.value = step(.45, .8, see);
  }
  show.gl.render(scene, camera);
}
const show = stage(canvas, { frame, resize: (w, h, ratio) => { wide = w / h; camera.aspect = wide; camera.updateProjectionMatrix(); unit = Math.tan(camera.fov / 2 * Math.PI / 180) * FAR; shared.sky.value = unit + 2.4; if (ready) write(w, h, ratio); } });
if (show) {
  const loader = new T.TextureLoader(loads), logo = $('#logo');
  loader.load(`/templates/lib/works/sheets${show.phone ? '-s' : ''}.webp`, (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, show.gl.capabilities.getMaxAnisotropy()); t.flipY = true; shared.map.value = t; });
  loader.load('/templates/lib/works/ring.webp', (t) => { t.colorSpace = T.SRGBColorSpace; iris.material.uniforms.map.value = t; });
  loads.itemStart('words'); document.fonts.load('850 100px "Sofia Condensed"').finally(() => loads.itemEnd('words'));
  loads.onProgress = (_, a, b) => { logo.style.setProperty('--left', 1 - a / b); };   // the box closes around the name while the files arrive
  loads.onLoad = () => { ready = true; write(canvas.clientWidth, canvas.clientHeight, show.ratio); document.documentElement.classList.add('ready'); };
  show.start(); window.ribbon = { camera, scene, train, WAY, get head() { return head; } };
}
