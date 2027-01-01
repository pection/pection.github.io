// Summit: a figure on a peak looks at the works, which hang on three rings around it.
// From above the rings lie open like a flower. While the camera falls through them, they close into a wall.
import * as T from '/templates/lib/three.js';
import { still, clamp, mix, step, damp, works, stage, pointer } from '/templates/lib/kit.js';

const $ = (q) => document.querySelector(q), TAU = Math.PI * 2;
const canvas = $('canvas'), fall = $('#fall'), list = works($('#works')), N = list.length;
const RADIUS = 7.2, WIDE = 3.24, TALL = WIDE * .625, ROWS = [2.86, 5.24, .48];   // metres. The middle row comes first.
const OPEN = [7.1, 10.1, 3.1];                                                      // the height of the rows while the rings are open

const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 90);
scene.fog = new T.FogExp2('#07080a', .045);
const light = new T.Color(list[0].light), target = new T.Color(list[0].light);      // the colour of the chosen work
const mouse = pointer(canvas), loads = new T.LoadingManager();

// ---------- the pictures ----------
const wallMaterial = new T.ShaderMaterial({
  uniforms: { map: { value: null }, shut: { value: 0 }, grow: { value: 0 }, radius: { value: RADIUS }, size: { value: new T.Vector2(WIDE, TALL) }, tint: { value: light } },
  side: T.DoubleSide, transparent: true,
  vertexShader: `
    attribute vec3 place;  // angle, height, how far it is closed
    attribute vec2 cell; attribute vec2 glow;  // glow: brightness, and 1 for the one under the pointer
    uniform float radius, grow; uniform vec2 size; varying vec2 at, tex; varying vec2 lit; varying float far;
    void main() {
      at = position.xy; tex = (cell + .5 + vec2(at.x, -at.y) * .984) / 6.; tex.y = 1. - tex.y; lit = glow;
      float tilt = (1. - place.z) * 1.47, big = glow.x > 0. ? 1. + glow.y * .05 : 1.;
      vec2 p = at * size * big * min(1., grow);
      float r = radius + p.y * sin(tilt) - glow.y * .25, angle = place.x + p.x / radius;
      vec4 eye = viewMatrix * vec4(sin(angle) * r, place.y + p.y * cos(tilt), -cos(angle) * r, 1.);
      far = -eye.z; gl_Position = projectionMatrix * eye;
    }`,
  fragmentShader: `
    uniform sampler2D map; uniform vec2 size; uniform vec3 tint; varying vec2 at, tex; varying vec2 lit; varying float far;
    void main() {
      vec2 d = abs(at * size) - size * .5 + .09; float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .09, soft = fwidth(edge);
      vec3 c = texture2D(map, tex).rgb; c *= lit.x * mix(1., .82, smoothstep(.55, 1., max(c.r, max(c.g, c.b))));   // white pages are softened in the dark
      c += tint * lit.y * smoothstep(-.05, -.0, edge) * .9;
      gl_FragColor = vec4(c, smoothstep(soft, -soft, edge) * smoothstep(.6, 2.4, far));
      #include <colorspace_fragment>
    }`,
});
const sheet = new T.PlaneGeometry(1, 1, 18, 1), wall = new T.InstancedBufferGeometry();
wall.index = sheet.index; wall.setAttribute('position', sheet.attributes.position); wall.instanceCount = N * 3;
const place = new T.InstancedBufferAttribute(new Float32Array(N * 9), 3), glow = new T.InstancedBufferAttribute(new Float32Array(N * 6), 2);
const panels = [];
for (let row = 0; row < 3; row++) for (let k = 0; k < N; k++) panels.push({ row, k, work: list[(k + row * 5) % N], bright: 0, up: 0, angle: 0, y: 0, shut: 0 });
const cells = panels.map((p) => { const j = p.work.cell + 12 * p.row; return [j % 6, Math.floor(j / 6)]; });
wall.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(cells.flat()), 2)); wall.setAttribute('place', place); wall.setAttribute('glow', glow);
const pictures = new T.Mesh(wall, wallMaterial); pictures.frustumCulled = false; pictures.renderOrder = 2; scene.add(pictures);

// Every ring has an angle and a speed. The middle one always comes to rest with a picture straight ahead.
const rings = [{ turn: 0, speed: 0, drift: 0 }, { turn: .2, speed: 0, drift: .022 }, { turn: -.3, speed: 0, drift: -.016 }];
let chosen = 0, over = null, held = null;

// ---------- the peak ----------
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const crag = (x, y) => { let s = 0, size = .55, f = .8; for (let o = 0; o < 5; o++) { s += size * (1 - Math.abs(noise(x * f + o * 17, y * f - o * 9) * 2 - 1)); size *= .5; f *= 2.05; } return s; };
const ground = (x, z) => { const r = Math.hypot(x, z * .9), out = Math.max(0, r - .42); return -.62 * out ** 1.18 + (crag(x + 3.1, z + 7.7) - .55) * Math.min(1.5, out * .85) * .95 + (crag(x * 3, z * 3) - .5) * .05 * Math.min(1, out * 3); };
const rock = new T.PlaneGeometry(1, 1, 220, 220), spot = rock.attributes.position, uv = rock.attributes.uv;
for (let i = 0; i < spot.count; i++) {   // the points are close together in the middle and far apart outside
  const u = spot.getX(i) * 2, v = spot.getY(i) * 2, x = Math.sign(u) * Math.abs(u) ** 1.9 * 11, z = Math.sign(v) * Math.abs(v) ** 1.9 * 11, y = ground(x, z);
  spot.setXYZ(i, x, y, z); uv.setXY(i, x * .42 + y * .16, z * .42 - y * .2);
}
for (let i = 0; i < rock.index.count; i += 3) { const a = rock.index.getX(i); rock.index.setX(i, rock.index.getX(i + 1)); rock.index.setX(i + 1, a); }
rock.computeVertexNormals();
const pics = new T.TextureLoader(loads), stone = new T.MeshStandardMaterial({ color: '#9b9ea6', roughness: .82, metalness: .05 });
for (const [key, file] of [['map', 'rock-diff'], ['normalMap', 'rock-nor']]) pics.load(`/templates/summit/${file}.webp`, (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (key === 'map') t.colorSpace = T.SRGBColorSpace; stone[key] = t; stone.needsUpdate = true; });
stone.normalScale.set(1.5, 1.5);
const peak = new T.Mesh(rock, stone); peak.receiveShadow = true; scene.add(peak);

// ---------- the light ----------
const front = new T.SpotLight(light, 260, 24, .62, .7, 1.7); front.position.set(0, 3.1, -6.4); front.target.position.set(0, .7, .4); front.castShadow = true; front.shadow.mapSize.set(1024, 1024); front.shadow.camera.near = 2; front.shadow.camera.far = 16; front.shadow.bias = -.0012; front.shadow.radius = 5;
const left = new T.PointLight(light, 40, 12, 1.8), right = new T.PointLight(light, 40, 12, 1.8); left.position.set(-3.1, 2.6, -1.7); right.position.set(3.1, 2.1, -1.5);
const sky = new T.HemisphereLight('#aab6cc', '#0b0c10', .34), face = new T.DirectionalLight('#dfe8ff', 0); face.position.set(1.5, 2.6, 5);
scene.add(front, front.target, left, right, sky, face);

const soft = (fragment, blending = T.AdditiveBlending) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { tint: { value: light }, power: { value: 1 }, time: { value: 0 } },
  vertexShader: 'varying vec2 at; varying vec3 world; void main() { at = uv * 2. - 1.; vec4 w = modelMatrix * vec4(position, 1.); world = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 tint; uniform float power, time; varying vec2 at; varying vec3 world;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() { ${fragment} gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 180.; }` });
// a wide glow behind the picture that is straight ahead
const halo = new T.Mesh(new T.PlaneGeometry(17, 13), soft('float d = length(at * vec2(1., 1.05)); float g = exp(-d * d * 5.5) * .95 + exp(-d * 3.2) * .28; gl_FragColor = vec4(tint * g * power * smoothstep(1., .55, d), 1.);'));
halo.position.set(0, ROWS[0], -RADIUS - .9); scene.add(halo);
// mist around the peak
const mists = [];
for (let i = 0; i < 9; i++) {
  const m = new T.Mesh(new T.PlaneGeometry(15, 5), soft('float n = noise(at * vec2(2.2, 1.4) + vec2(time * .05 + world.z, world.z * 3.)) * .6 + noise(at * vec2(5., 3.) - vec2(time * .07, 0.)) * .4; float e = smoothstep(1., .1, length(at)); gl_FragColor = vec4((tint * .5 + vec3(.035, .04, .05)) * n * e * power, 1.);'));
  m.position.set((hash(i, 2) - .5) * 9, -1.9 - hash(i, 5) * 1.6, -6.2 + i * 1.05); m.material.uniforms.power.value = .2; m.renderOrder = 3; mists.push(m); scene.add(m);
}
// dust in the light
const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const d = dot.getContext('2d'), g = d.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); d.fillStyle = g; d.fillRect(0, 0, 32, 32); }
const dust = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ size: .034, map: new T.CanvasTexture(dot), transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, color: light })), COUNT = 260, flakes = new Float32Array(COUNT * 3);
for (let i = 0; i < COUNT; i++) { flakes[i * 3] = (hash(i, 1) - .5) * 11; flakes[i * 3 + 1] = hash(i, 2) * 7 - 1; flakes[i * 3 + 2] = (hash(i, 3) - .5) * 9 - .5; }
dust.geometry.setAttribute('position', new T.BufferAttribute(flakes, 3)); scene.add(dust);

// ---------- the figure ----------
let figure = null, mixer = null, acts = {}, bones = {}, look = { yaw: 0, pitch: 0, body: Math.PI };
const glb = new T.GLTFLoader(loads); glb.setMeshoptDecoder(T.MeshoptDecoder);
glb.load('/templates/summit/figure.glb', ({ scene: model, animations }) => {
  const box = new T.Box3().setFromObject(model), high = box.max.y - box.min.y; model.scale.multiplyScalar(1.82 / high); figure = new T.Group(); figure.add(model); figure.rotation.y = look.body; scene.add(figure);
  model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material.map) o.material.map.anisotropy = 4; } if (o.isBone) bones[o.name.replace(/^Bip01_?/, '')] = o; });
  mixer = new T.AnimationMixer(model); for (const a of animations) acts[a.name] = mixer.clipAction(a);
  acts.idle_breathe.play(); acts.wave.setLoop(T.LoopOnce);
});
const q = new T.Quaternion(), up = new T.Quaternion(), turned = new T.Quaternion(), axis = new T.Vector3();
// turns a bone around the axes of the world, on top of the movement that plays
function turn(bone, yaw, pitch) {
  if (!bone) return;
  bone.parent.getWorldQuaternion(up); axis.set(Math.cos(figure.rotation.y), 0, -Math.sin(figure.rotation.y));
  turned.setFromAxisAngle(T.Object3D.DEFAULT_UP, yaw).multiply(q.setFromAxisAngle(axis, pitch));
  bone.quaternion.premultiply(up).premultiply(turned).premultiply(up.invert()); bone.updateMatrixWorld(true);
}

// ---------- the way of the camera: part of the way, height, distance, pitch in degrees, angle of view ----------
const WAY = [[0, 18.2, .01, -90, 60], [.4, 11, .02, -90, 60], [.66, 5.2, 1.5, -76, 54], [.86, 2.9, 4.5, -29, 46], [1, 1.98, 5.5, -7.5, 44]];
const along = (t, k) => {
  let i = 0; while (i < WAY.length - 2 && t > WAY[i + 1][0]) i++;
  const [a, b] = [WAY[i], WAY[i + 1]], [p, n] = [WAY[i - 1] || a, WAY[i + 2] || b], w = b[0] - a[0], x = clamp((t - a[0]) / w);
  const ma = (b[k] - p[k]) / ((b[0] - p[0]) || 1) * w, mb = (n[k] - a[k]) / ((n[0] - a[0]) || 1) * w, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * a[k] + (x3 - 2 * x2 + x) * ma + (3 * x2 - 2 * x3) * b[k] + (x3 - x2) * mb;
};

// ---------- what the visitor does ----------
const caption = $('#now'), tag = $('#tag');
function choose(n, move = true) {
  n = (n + N) % N; if (move) { const way = -n * TAU / N - rings[0].turn; rings[0].goal = rings[0].turn + way - TAU * Math.round(way / TAU); rings[0].speed = 0; }
  if (n === chosen && caption.dataset.id) return; chosen = n;
  const w = list[n]; caption.dataset.id = w.id; caption.querySelector('h2').textContent = w.name; caption.querySelector('p').textContent = `${w.line}. ${w.result}`; const a = caption.querySelector('a'); a.href = w.url; a.textContent = `Open ${w.name}`;
}
const ray = new T.Raycaster(), at2 = new T.Vector2(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), nrm = new T.Vector3(), plane = new T.Plane(), hit = new T.Vector3();
function find() {   // the picture under the pointer
  ray.setFromCamera(at2.set(mouse.u, mouse.v), camera); let best = null, near = 1e9;
  for (const p of panels) {
    const tilt = (1 - p.shut) * 1.47, s = Math.sin(p.angle), k = Math.cos(p.angle);
    c.set(s * RADIUS, p.y, -k * RADIUS); e1.set(k, 0, s); e2.set(s * Math.sin(tilt), Math.cos(tilt), -k * Math.sin(tilt)); nrm.crossVectors(e1, e2); plane.setFromNormalAndCoplanarPoint(nrm, c);
    if (!ray.ray.intersectPlane(plane, hit)) continue; const far = hit.distanceTo(ray.ray.origin); hit.sub(c);
    if (Math.abs(hit.dot(e1)) < WIDE / 2 && Math.abs(hit.dot(e2)) < TALL / 2 && far < near && far > 2.4) { near = far; best = p; }
  }
  return best;
}
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; mouse.on = true; held = { x: e.clientX, y: e.clientY, far: 0, ring: rings[(find() || { row: 0 }).row], panel: find(), last: e.clientX, angle: Math.atan2(mouse.v, mouse.u) }; rings[0].goal = null; });
addEventListener('pointermove', (e) => {
  if (!held) return; held.far = Math.max(held.far, Math.hypot(e.clientX - held.x, e.clientY - held.y)); if (held.far < 5) return;
  const angle = Math.atan2(mouse.v, mouse.u); let round = held.angle - angle; round -= TAU * Math.round(round / TAU); held.angle = angle;
  const d = mix(round, (e.clientX - held.last) / innerWidth * 1.15, step(.7, .95, way)); held.last = e.clientX;
  for (const r of rings) { const part = r === held.ring ? 1 : .3; r.turn += d * part; r.speed = damp(r.speed, d * part * 60, .35, 1); }
  canvas.classList.add('drag');
});
const let_go = (e) => {
  if (!held) return; canvas.classList.remove('drag'); const h = held; held = null;
  if (e.type === 'pointerup' && h.far < 6 && h.panel) { if (e.pointerType === 'mouse') location.href = h.panel.work.url; else { over = h.panel; if (h.panel.row === 0) choose(h.panel.k); else choose(list.indexOf(h.panel.work)); } }
};
addEventListener('pointerup', let_go); addEventListener('pointercancel', let_go);
$('#next').onclick = () => choose(chosen + 1); $('#back').onclick = () => choose(chosen - 1);
addEventListener('keydown', (e) => { if (e.target.closest?.('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || way < .6) return; if (e.key === 'ArrowRight') choose(chosen + 1); else if (e.key === 'ArrowLeft') choose(chosen - 1); });
$('#start').onclick = (e) => { e.preventDefault(); scrollTo({ top: fall.offsetTop + fall.offsetHeight - innerHeight, behavior: still ? 'instant' : 'smooth' }); };

// ---------- every picture of the film ----------
let way = 0, born = 0, yaw = 0, pitch = 0, greet = 0, ready = false, wide = 1;
const hello = $('#contact'), hero = $('#hero'), hint = $('#hint'), all = $('#all');
function frame(dt, now) {
  const long = fall.offsetHeight - innerHeight, go = still ? 1 : clamp(scrollY / long); way = damp(way, go, 5, dt); if (Math.abs(way - go) < 1e-4) way = go;
  if (ready) born = still ? 9 : born + dt;
  const meet = step(.35, .9, 1 - clamp(hello.getBoundingClientRect().top / innerHeight)), shut = step(.3, .86, way);
  // the rings
  const wallTime = step(.75, .95, way);
  for (const [i, r] of rings.entries()) {
    if (!held) { r.speed = damp(r.speed, 0, i ? 1.6 : 2.6, dt); r.turn += r.speed * dt; }
    if (!held && !still) r.turn += (i ? r.drift : mix(.03, 0, wallTime)) * dt * (over && over.row === i ? .1 : 1) * mix(2.2, 1, wallTime);
    if (!i && !held && (wallTime > .5 || r.goal != null)) { const rest = r.goal ?? Math.round(r.turn / TAU * N) * TAU / N; if (Math.abs(r.speed) < .25 || r.goal != null) r.turn = damp(r.turn, rest, 4.5, dt); if (r.goal != null && Math.abs(r.turn - r.goal) < .002) r.goal = null; }
  }
  if (rings[0].goal == null) { const n = ((-Math.round(rings[0].turn / TAU * N)) % N + N) % N; if (n !== chosen) choose(n, false); }
  over = mouse.on && !held && !mouse.touch && meet < .1 && way > -1 ? find() : mouse.touch && way > .6 ? over : null;
  const shown = over ? over.work : list[chosen];
  target.set(shown.light); light.lerp(target, 1 - Math.exp(-3.2 * dt)); for (const l of [front, left, right, dust.material]) l.color.copy(light);
  for (const [i, p] of panels.entries()) {
    const wait = p.row === 2 ? 0 : p.row === 0 ? .25 : .5, grown = step(wait + p.k * .05, wait + p.k * .05 + .9, born);
    p.shut = clamp(shut * 1.25 - (p.row === 1 ? .25 : p.row === 0 ? .12 : 0)); p.shut = p.shut * p.shut * (3 - 2 * p.shut);
    p.angle = (p.k / N) * TAU + rings[p.row].turn + (1 - grown) * .5; p.y = mix(OPEN[p.row], ROWS[p.row], step(.24, .84, way)) - (1 - grown) * 2.5;
    const ahead = p.row === 0 && p.k === chosen, lit = over ? (p === over ? 1.12 : .3) : mix(.78, ahead ? 1.1 : .46, wallTime);
    p.bright = damp(p.bright, lit * grown * (1 - meet * .8), 6, dt); p.up = damp(p.up, p === over || (ahead && !over && wallTime > .8) ? 1 : 0, 7, dt);
    place.setXYZ(i, p.angle, p.y, p.shut); glow.setXY(i, p.bright, p.up);
  }
  place.needsUpdate = glow.needsUpdate = true; wallMaterial.uniforms.grow.value = 1;
  // the camera, a little to the side of where the pointer is
  yaw = damp(yaw, mouse.on ? -mouse.u * .07 : 0, 3, dt); pitch = damp(pitch, mouse.on ? mouse.v * .035 : 0, 3, dt);
  const high = along(way, 1), narrow = clamp((1.35 - wide) / .9);
  camera.position.set(yaw * 3.2 * wallTime - meet * (1 - narrow) * 1.15, high + (1 - step(0, .4, way)) * narrow * 4, along(way, 2) + wallTime * narrow * 1.2); camera.rotation.set(along(way, 3) * Math.PI / 180 + pitch - meet * narrow * .27, yaw * mix(.3, 1, wallTime), 0, 'YXZ'); camera.fov = along(way, 4) + narrow * 11 * wallTime; camera.updateProjectionMatrix();
  // the light
  const shine = mix(.35, 1, step(.35, .9, way)); front.intensity = 300 * shine; left.intensity = right.intensity = 46 * shine * (1 - meet * .4); face.intensity = meet * 1.5; sky.intensity = mix(.5, .34, way) + meet * .5;
  halo.material.uniforms.power.value = step(.5, .95, way) * (over ? .55 : .8); const aim = over && way > .7 ? Math.sin(over.angle) * RADIUS : 0; halo.position.x = damp(halo.position.x, aim, 4, dt);
  for (const m of mists) m.material.uniforms.time.value = still ? 0 : now;
  if (!still) { dust.rotation.y = now * .012; dust.position.y = Math.sin(now * .2) * .15; }
  // the figure breathes, looks at the picture under the pointer, and waves at the end
  if (figure) {
    const see = over && over.angle !== undefined ? Math.atan2(Math.sin(over.angle), Math.cos(over.angle)) : mouse.on ? mouse.u * .5 : 0, level = over ? clamp((over.y - 1.7) / RADIUS, -.5, .5) : mouse.on ? mouse.v * .2 : 0;
    const body = meet > .5 ? 0 : Math.PI - clamp(see, -1, 1) * .55 * wallTime; look.body = damp(look.body, body, meet > .5 ? 2.6 : 2.2, dt); figure.rotation.y = look.body;
    const rest = meet > .5 ? 0 : -(clamp(see, -1.5, 1.5) - (Math.PI - look.body)); look.yaw = damp(look.yaw, clamp(rest, -.95, .95) * wallTime, 4, dt); look.pitch = damp(look.pitch, meet > .5 ? 0 : level * wallTime, 4, dt);
    mixer.update(still ? 0 : dt); figure.updateMatrixWorld(true);
    turn(bones.Spine1, look.yaw * .25, 0); turn(bones.Neck, look.yaw * .3, look.pitch * .4); turn(bones.Head, look.yaw * .45, look.pitch * .6);
    if (meet > .8 && look.body < .25 && now - greet > 8 && !still) { greet = now; acts.wave.reset().fadeIn(.25).play(); acts.idle_breathe.crossFadeTo(acts.wave, .25); setTimeout(() => { acts.idle_breathe.reset().play(); acts.wave.crossFadeTo(acts.idle_breathe, .4); }, 2400); }
  }
  // the words over the picture
  hero.style.opacity = 1 - step(.04, .2, way); hero.inert = way > .15; hint.style.opacity = step(.3, .42, way) * (1 - step(.62, .74, way));
  const end = clamp(1 - all.getBoundingClientRect().top / innerHeight), show = step(.9, .99, way) * (1 - step(.05, .3, end)); caption.parentNode.style.opacity = show; caption.parentNode.inert = show < .4;
  const named = over && !mouse.touch; tag.classList.toggle('on', !!named); if (named) { const flip = mouse.x > innerWidth - 330; tag.style.transform = `translate(${mouse.x}px, ${mouse.y}px)${flip ? ' translateX(-100%)' : ''}`; tag.classList.toggle('flip', flip); if (tag.dataset.id !== over.work.id) { tag.dataset.id = over.work.id; tag.firstElementChild.textContent = over.work.name; tag.lastElementChild.textContent = over.work.line; } }
  canvas.classList.toggle('over', !!over);
  const hidden = end >= 1 && hello.getBoundingClientRect().top > innerHeight; if (!hidden) show_it.gl.render(scene, camera);
}
const show_it = stage(canvas, { frame, resize: (w, h) => { wide = w / h; camera.aspect = wide; camera.updateProjectionMatrix(); } });
if (show_it) {
  const { gl } = show_it; gl.setClearColor('#07080a'); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NoToneMapping;
  pics.load(`/templates/lib/works/atlas${show_it.phone ? '-s' : ''}.webp`, (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); wallMaterial.uniforms.map.value = t; });
  const bar = $('#load'); loads.onProgress = (_, done, total) => { bar.style.transform = `scaleX(${done / total})`; }; loads.onLoad = () => { ready = true; document.documentElement.classList.add('ready'); };
  choose(0, false); show_it.start(); window.summit = { rings, panels, get way() { return way; }, set way(v) { way = v; }, camera, scene, choose };
}
