// Book on a desk: the works as a printed book under a lamp. Click, drag, swipe, turn the wheel or use the arrow keys to turn a page.
// Point at a picture and it plays. The magnifying glass on the desk can be picked up, and it does magnify.
import * as T from '/templates/lib/three.js';
import { still, clamp, mix, step, damp, works, stage, pointer } from '/templates/lib/kit.js';

const $ = (q) => document.querySelector(q), canvas = $('canvas'), list = works($('#works')), N = list.length, LAST = N + 1;
const W = .26, H = .195, THICK = .019, BOARD = .0028, HINGE = .006, SEG = 40, ROWS = 8;    // metres
const INK = {   // paper and ink of every work, from its own page
  dota: ['#1437a6', '#ffffff'], mars: ['#a93f2a', '#ffffff'], lens: ['#eceeee', '#0c0d0e'], geofact: ['#d7b7fb', '#17101f'], caref: ['#ff9ccd', '#101a3c'], dabert: ['#d9dbdd', '#0c0d0e'],
  cards: ['#dcd3fb', '#1d1238'], radar: ['#04263a', '#eefaff'], monitor: ['#2c1410', '#fff4ec'], harness: ['#1a1440', '#f5f2ff'], learn: ['#0a4156', '#f0fbff'], days: ['#58c17e', '#04311a'],
};
const CLOTH = '#1c3f94', PAPER = '#f4f2ec', BLACK = '#121315';

const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .05, 8), desk = new T.Group(), book = new T.Group(); scene.background = new T.Color('#050302'); scene.add(desk, book);
const mouse = pointer(canvas), loads = new T.LoadingManager(), pics = new T.TextureLoader(loads);
const stills = {};   // the pictures, by id
const picture = (id, file) => { const i = new Image(); loads.itemStart(file); i.onload = () => { stills[id] = i; loads.itemEnd(file); }; i.onerror = () => loads.itemEnd(file); i.src = file; };

// ---------- the pages are drawn here ----------
let gl, big = 1536;
const P = (n) => n / 1536 * big;   // all sizes below are for a page of 1536 by 1152
function wrap(c, text, x, y, width, high) { let line = ''; for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (c.measureText(t).width > P(width) && line) { c.fillText(line, P(x), P(y)); y += high; line = word; } else line = t; } c.fillText(line, P(x), P(y)); return y + high; }
const serif = (weight, size) => `${weight} ${P(size)}px Literata, Georgia, serif`, slab = (weight, size) => `${weight} ${P(size)}px Besley, Georgia, serif`;
function paint(side, n) {   // side 'left' or 'right' of spread n. Spread 0 is the contents, spread LAST the contact.
  const el = document.createElement('canvas'); el.width = big; el.height = big * .75; const c = el.getContext('2d'), hot = [], w = list[n - 1];
  let [paper, ink] = w ? INK[w.id] : n === 0 ? (side === 'left' ? [PAPER, BLACK] : ['#000000', '#ffffff']) : side === 'left' ? [PAPER, BLACK] : [CLOTH, '#ffffff'];
  c.fillStyle = paper; c.fillRect(0, 0, el.width, el.height); c.fillStyle = ink; c.textBaseline = 'alphabetic';
  const number = (p, x) => { c.font = serif(400, 34); c.textAlign = x > 700 ? 'right' : 'left'; c.fillText(p, P(x), P(1092)); c.textAlign = 'left'; };
  const link = (text, x, y, go, size = 44) => { c.font = serif(500, size); c.fillText(text, P(x), P(y)); const wide = c.measureText(text).width; c.fillRect(P(x), P(y + 12), wide, P(3)); hot.push({ x, y: y - size - 10, w: wide / P(1), h: size + 40, go }); };
  if (w && side === 'left') {
    c.font = slab(700, w.name.length > 13 ? 138 : 158); c.letterSpacing = P(-3) + 'px'; c.fillText(w.name, P(112), P(262)); c.letterSpacing = '0px';
    c.font = serif(400, 62); wrap(c, w.line, 118, 372, 1180, 78);
    c.font = serif(600, 52); const lines = Math.ceil(c.measureText(w.result).width / P(1160)); wrap(c, w.result, 118, 880 - (lines - 1) * 66, 1180, 66);
    c.font = serif(400, 40); c.fillText(w.by, P(118), P(946)); link('Open its page', 1120, 1092, w.url, 38); number(String(n * 2), 118);
  } else if (w) {
    if (stills[w.id]) c.drawImage(stills[w.id], 0, 0, big, big * .625); c.font = serif(400, 34); c.fillText(mouse.touch ? 'A recording of the page' : 'Point at the picture and it plays', P(60), P(1092)); number(String(n * 2 + 1), 1452);
  } else if (n === 0 && side === 'left') {
    c.font = slab(700, 108); c.fillText('Contents', P(112), P(196));
    list.forEach((k, i) => { const y = 308 + i * 65; c.font = slab(600, 43); c.fillText(k.name, P(116), P(y)); c.textAlign = 'right'; c.font = serif(400, 40); c.fillText(i * 2 + 2, P(1420), P(y)); c.textAlign = 'left'; c.globalAlpha = .22; c.fillRect(P(116), P(y + 16), P(1304), P(2)); c.globalAlpha = 1; hot.push({ x: 100, y: y - 48, w: 1340, h: 65, turn: i + 1 }); });
  } else if (n === 0) {
    const i = stills.me; if (i) { const s = P(1152) / i.height * 1.06; c.drawImage(i, P(560), P(0), i.width * s, i.height * s); } const g = c.createLinearGradient(P(560), 0, P(820), 0); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(P(555), 0, P(270), el.height);
    c.fillStyle = ink; c.font = slab(700, 84); c.fillText('Naphat', P(96), P(560)); c.fillText('Nithisopa', P(96), P(652)); c.font = serif(400, 43); wrap(c, 'Machine learning engineer in Bangkok. I build computer vision systems that go from research paper to production.', 100, 742, 640, 58);
  } else if (side === 'left') {
    c.font = slab(700, 128); c.fillText('Write to me', P(112), P(262)); c.font = serif(400, 52); wrap(c, 'Open to Machine Learning, Computer Vision and AI Engineer roles. Bangkok, Thailand.', 118, 362, 1120, 68);
    link('naphat.nithisopa@gmail.com', 118, 610, 'mailto:naphat.nithisopa@gmail.com', 66); let y = 740; for (const [t, u] of [['CV as PDF', '/assets/Naphat_Nithisopa_CV.pdf'], ['LinkedIn', 'https://www.linkedin.com/in/naphat-nithisopa/'], ['GitHub', 'https://github.com/pection'], ['Google Scholar', 'https://scholar.google.com/citations?user=Lund2YgAAAAJ']]) { link(t, 118, y, u, 46); y += 92; }
  } else { c.font = serif(400, 38); c.globalAlpha = .85; wrap(c, 'Set in Besley and Literata. The wood and the things on the desk come from Poly Haven, the 3D from three.js. Every picture in this book shows a page that you can open.', 860, 820, 560, 54); c.globalAlpha = 1; }
  // the paper: fibres, and the shade near the spine
  const grain = c.getImageData(0, 0, 1, 1) && c; grain.globalAlpha = .05; grain.fillStyle = fibre; grain.fillRect(0, 0, el.width, el.height); grain.globalAlpha = 1;
  const g = c.createLinearGradient(side === 'left' ? big : 0, 0, side === 'left' ? big * .86 : big * .14, 0); g.addColorStop(0, '#0000008a'); g.addColorStop(.25, '#00000038'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, el.width, el.height);
  const map = new T.CanvasTexture(el); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return { map, hot };
}
const fibre = (() => { const e = document.createElement('canvas'); e.width = e.height = 256; const c = e.getContext('2d'); c.fillStyle = '#888'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { c.strokeStyle = Math.random() > .5 ? '#fff' : '#000'; c.globalAlpha = .28; c.beginPath(); const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 7; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); c.stroke(); } return document.createElement('canvas').getContext('2d').createPattern(e, 'repeat'); })();
const ready = new Map();   // painted pages. Only those near the open spread are kept.
function page(side, n) { const key = side + n; if (!ready.has(key)) ready.set(key, paint(side, n)); return ready.get(key); }

// ---------- the book ----------
const blank = new T.DataTexture(new Uint8Array([20, 20, 22, 255]), 1, 1); blank.needsUpdate = true;
const film = { value: null }, play = { value: 0 }; film.value = blank;
const LINEAR = 'vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }';   // a film comes with screen colours
function paperMaterial(back) {
  const m = new T.MeshLambertMaterial({ side: back ? T.BackSide : T.FrontSide, shadowSide: T.DoubleSide });
  m.map = blank; m.userData.on = { value: 0 };
  m.onBeforeCompile = (s) => {   // the film lies on the picture, in the upper five sixths of the page
    s.uniforms.film = film; s.uniforms.play = play; s.uniforms.on = m.userData.on;
    s.fragmentShader = `uniform sampler2D film; uniform float play, on;\n${LINEAR}\n` + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec2 f = vec2(vMapUv.x, (vMapUv.y - .16667) / .83333); if (on > .5 && f.y > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, linear(texture2D(film, f).rgb) * smoothstep(-.02, .14, f.x), play);');
  };
  return m;
}
const rest = (x, top) => top - (top - .0035) * Math.exp(-Math.max(0, x) / .011);   // the height of a page that lies still
class Leaf {
  constructor(i) {
    this.i = i; this.t = 0; this.goal = 0; this.move = null;
    const g = this.shape = new T.BufferGeometry(), count = (SEG + 1) * (ROWS + 1), uv = new Float32Array(count * 2), back = new Float32Array(count * 2), index = [];
    for (let r = 0, k = 0; r <= ROWS; r++) for (let s = 0; s <= SEG; s++, k++) { uv[k * 2] = s / SEG; uv[k * 2 + 1] = 1 - r / ROWS; back[k * 2] = 1 - s / SEG; back[k * 2 + 1] = 1 - r / ROWS; if (r < ROWS && s < SEG) index.push(k, k + SEG + 1, k + 1, k + 1, k + SEG + 1, k + SEG + 2); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(index);
    const b = new T.BufferGeometry(); b.setAttribute('position', g.attributes.position); b.setAttribute('uv', new T.BufferAttribute(back, 2)); b.setIndex(index); this.behind = b;
    this.front = new T.Mesh(g, paperMaterial(false)); this.back = new T.Mesh(b, paperMaterial(true));
    for (const m of [this.front, this.back]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; book.add(m); }
  }
  bend(right, left, hinge) {   // the outer edge leads, the part at the spine follows. The length of the paper stays the same.
    const p = this.shape.attributes.position, t = this.t, lag = .46, ds = W / SEG;
    for (let r = 0, k = 0; r <= ROWS; r++) {
      const corner = (r / ROWS - .35) * .13 * Math.sin(Math.PI * t); let x = hinge, y = .0035;
      for (let s = 0; s <= SEG; s++, k++) {
        const u = s / SEG, a = Math.PI * step(0, 1, clamp((t + corner - lag * (1 - u) * .8) / (1 - lag * .8)));
        if (s) { x += Math.cos(a) * ds; y += Math.sin(a) * ds; }
        const low = x > hinge ? rest(x - hinge, right) : rest(hinge - x, left); p.setXYZ(k, x, Math.max(y, low), (r / ROWS - .5) * H);
      }
    }
    p.needsUpdate = true; this.shape.computeVertexNormals(); this.behind.setAttribute('normal', this.shape.attributes.normal);
  }
}
const leaves = Array.from({ length: N + 1 }, (_, k) => new Leaf(k + 1));   // leaf k carries the right page of spread k-1 and the left page of spread k

// the boards: cloth with silver letters, and a round window with the lens from the research
const plate = (w, h, r) => { const s = new T.Shape(); s.moveTo(r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(r, h); s.quadraticCurveTo(0, h, 0, h - r); s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0); const g = new T.ExtrudeGeometry(s, { depth: BOARD, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, 0, h / 2); return g; };
const BW = W + .009, BH = H + .01;
const weave = (() => { const e = document.createElement('canvas'); e.width = e.height = 128; const c = e.getContext('2d'); c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = (x + y) % 2 ? 165 : 92, j = v + (Math.random() - .5) * 46; c.fillStyle = `rgb(${j},${j},${j})`; c.fillRect(x * 4, y * 4, 3.4, 3.4); } const t = new T.CanvasTexture(e); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
const cloth = new T.MeshStandardMaterial({ color: CLOTH, roughness: .88, bumpMap: weave, bumpScale: .9 }), edges = new T.MeshStandardMaterial({ color: '#e7e2d6', roughness: .9 });
const clothUV = (g, k) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * k, p.getZ(i) * k); return g; };
const under = new T.Mesh(clothUV(plate(BW, BH, .003), 26), cloth), cover = new T.Group(), board = new T.Mesh(clothUV(plate(BW, BH, .003), 26), cloth), spine = new T.Mesh(new T.BoxGeometry(1, BOARD, BH), cloth);
under.position.set(HINGE, 0, 0); cover.add(board); for (const m of [under, board, spine]) { m.castShadow = m.receiveShadow = true; } book.add(under, cover, spine);
const faceShape = new T.PlaneGeometry(BW, BH); faceShape.rotateX(-Math.PI / 2); faceShape.translate(BW / 2, BOARD + .0002, 0);
const face = new T.Mesh(faceShape, new T.MeshStandardMaterial({ color: '#fff', roughness: 1, metalness: 1, transparent: true })); face.receiveShadow = true; cover.add(face);
const inside = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial()); inside.geometry.rotateZ(Math.PI); inside.geometry.rotateX(Math.PI / 2); inside.geometry.translate(W / 2 + .001, -.0002, 0); inside.receiveShadow = true; cover.add(inside);
const endpaper = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial()); endpaper.geometry.rotateX(-Math.PI / 2); endpaper.geometry.translate(W / 2 + .001, BOARD + .0002, 0); endpaper.position.x = HINGE; endpaper.receiveShadow = true; book.add(endpaper);
function paintCover(lens) {
  const w = 1536, h = Math.round(w * BH / BW), make = () => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e.getContext('2d'); }, col = make(), arm = make(), R = 352, X = w - 452, Y = h / 2 - 92;
  col.fillStyle = '#dfe5ee'; arm.fillStyle = 'rgb(0,66,255)';   // silver: green holds the roughness, blue the metal
  for (const c of [col, arm]) { c.font = '700 122px Besley, Georgia, serif'; c.letterSpacing = '-3px'; c.fillText('From', 92, h - 420); c.fillText('paper to', 92, h - 300); c.fillText('production', 92, h - 180); c.font = '500 46px Literata, Georgia, serif'; c.letterSpacing = '0px'; c.fillText('Naphat Nithisopa', 98, h - 92); c.beginPath(); c.arc(X, Y, R + 22, 0, 7); c.lineWidth = 9; c.strokeStyle = c.fillStyle; c.stroke(); }
  for (const c of [col, arm]) { c.save(); c.beginPath(); c.arc(X, Y, R, 0, 7); c.clip(); if (c === col) { if (lens) c.drawImage(lens, X - R, Y - R, R * 2, R * 2); const g = c.createRadialGradient(X + 20, Y + 26, R * .8, X, Y, R); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000000b0'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); } else { c.fillStyle = 'rgb(0,70,0)'; c.fillRect(X - R, Y - R, R * 2, R * 2); } c.restore(); }
  const a = new T.CanvasTexture(col.canvas), b = new T.CanvasTexture(arm.canvas); a.colorSpace = T.SRGBColorSpace; a.anisotropy = b.anisotropy = 8; Object.assign(face.material, { map: a, roughnessMap: b, metalnessMap: b }); face.material.needsUpdate = true;
}
// the blocks of pages on both sides, with the edges of the paper
const lines = (() => { const e = document.createElement('canvas'); e.width = 4; e.height = 64; const c = e.getContext('2d'); for (let y = 0; y < 64; y++) { const v = 205 + Math.random() * 45 | 0; c.fillStyle = `rgb(${v},${v - 5},${v - 16})`; c.fillRect(0, y, 4, 1); } const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; return t; })();
const blocks = [1, -1].map((side) => { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ map: lines, roughness: .9, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData = { side, was: -1 }; book.add(m); return m; });
function fill(block, top, hinge) {
  if (Math.abs(block.userData.was - top - hinge) < 1e-6) return; block.userData.was = top + hinge; const s = block.userData.side, pos = [], uv = [], K = 16, z = H / 2;
  const quad = (a, b, c, d, va, vb) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, va, 1, va, 1, vb, 0, va, 1, vb, 0, vb); };
  for (let i = 0; i < K; i++) { const x0 = (i / K) ** 1.8 * W, x1 = ((i + 1) / K) ** 1.8 * W, y0 = rest(x0, top) - .0006, y1 = rest(x1, top) - .0006; for (const e of [z, -z]) quad([hinge + s * x0, BOARD, e], [hinge + s * x1, BOARD, e], [hinge + s * x1, y1, e], [hinge + s * x0, y0, e], 0, 1); }
  quad([hinge + s * W, BOARD, z], [hinge + s * W, BOARD, -z], [hinge + s * W, top - .0006, -z], [hinge + s * W, top - .0006, z], 0, 1);
  block.geometry.dispose(); const g = block.geometry = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); block.visible = top > BOARD + .0012;
}

// ---------- the desk ----------
const wood = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, color: '#a98e7c' }), top = new T.Mesh(new T.PlaneGeometry(3.4, 2.4), wood); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; desk.add(top);
for (const [key, file] of [['map', 'diff'], ['normalMap', 'nor'], ['roughnessMap', 'arm']]) pics.load(`/templates/deskbook/wood-${file}.webp`, (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6.8, 4.8); t.anisotropy = 8; if (key === 'map') t.colorSpace = T.SRGBColorSpace; wood[key] = t; wood.needsUpdate = true; });
const lamp = new T.SpotLight('#fff0df', 7, 6, .43, 1, 1.6); lamp.position.set(-.5, 1.34, -.42); lamp.target.position.set(.06, 0, .03); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.camera.near = .5; lamp.shadow.camera.far = 3; lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .0006; lamp.shadow.radius = 4;
scene.add(lamp, lamp.target, new T.HemisphereLight('#9fb4d8', '#3a2414', .22));
const glass = new T.Group(); let lensGlass = null;   // the magnifying glass
const PLACES = { cup: [.372, 0, -.232, .7], saucer: [.372, 0, -.232, 0], plant: [-.47, 0, -.29, .4], pencil_new_a: [-.235, .0042, .168, .1], pencil_used: [-.19, .0042, .186, -.16], eraser: [-.075, .005, .172, .5], pen_fancy: [-.37, .006, .03, 1.45], round_spectacles: [.085, .004, -.215, .32] };
const load = new T.GLTFLoader(loads); load.setMeshoptDecoder(T.MeshoptDecoder);
load.load('/templates/deskbook/desk.glb', ({ scene: all }) => {
  const at = (o, [x, y, z, turn]) => { const g = new T.Group(), box = new T.Box3().setFromObject(o), m = box.getCenter(new T.Vector3()); o.position.sub(new T.Vector3(m.x, box.min.y, m.z)); g.add(o); g.position.set(x, y, z); g.rotation.y = turn; desk.add(g); return g; };
  const plant = new T.Group();
  for (const o of [...all.children]) {
    o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (/lense|glass/.test(m.material.name) && !/glass_01$/.test(m.material.name)) { m.castShadow = false; if (/lense/.test(m.material.name)) lensGlass = m; else m.material = new T.MeshStandardMaterial({ color: '#dfe9f2', transparent: true, opacity: .16, roughness: .05 }); } } });
    if (/plant_04/.test(o.name)) { plant.add(o); continue; }
    if (/magnifying/.test(o.name)) { const s = new T.Group(); o.rotation.x = -Math.PI / 2; s.add(o); s.updateMatrixWorld(true); const box = new T.Box3().setFromObject(lensGlass), m = box.getCenter(new T.Vector3()), R = glass.userData.r = (box.max.x - box.min.x) / 2; o.position.sub(m); lensGlass.visible = false; const disc = new T.Mesh(new T.CircleGeometry(R * 1.01, 64), lensMaterial); disc.rotation.x = -Math.PI / 2; disc.renderOrder = 4; glass.add(s, disc); scene.add(glass); continue; }
    const key = Object.keys(PLACES).find((k) => o.name.includes(k === 'cup' ? 'cup_small' : k === 'plant' ? '-' : k)); if (key) at(o, PLACES[key]);
  }
  at(plant, PLACES.plant); const cup = desk.children.find((g) => g.children[0]?.name.includes('cup_small')); if (cup) { cup.position.y = .009; }
  const coffee = new T.Mesh(new T.CircleGeometry(.0385, 40), new T.MeshStandardMaterial({ color: '#1b0c05', roughness: .12 })); coffee.rotation.x = -Math.PI / 2; coffee.position.set(.372, .06, -.232); coffee.receiveShadow = true; desk.add(coffee);
});
// what the glass shows: the two open pages, twice as large, bent and split into colours at the rim
const eye = { left: { value: blank }, right: { value: blank } };
const lensMaterial = new T.ShaderMaterial({
  transparent: true, uniforms: { left: eye.left, right: eye.right, film, play, on: { value: 0 }, held: { value: 0 }, mid: { value: new T.Vector3() }, r: { value: .05 }, size: { value: new T.Vector2(W, H) }, level: { value: .01 } },
  vertexShader: 'varying vec3 world; void main() { vec4 w = modelMatrix * vec4(position, 1.); world = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${LINEAR} uniform sampler2D left, right, film; uniform float play, on, held, r, level; uniform vec3 mid; uniform vec2 size; varying vec3 world;
    vec3 look(vec2 p) { float s = step(0., p.x); vec2 uv = vec2(mix(1. + p.x / size.x, p.x / size.x, s), .5 - p.y / size.y); vec3 wood = vec3(.03, .015, .008);
      if (uv.y < 0. || uv.y > 1. || uv.x < 0. || uv.x > 1.) return wood; vec3 c = mix(texture2D(left, uv).rgb, texture2D(right, uv).rgb, s); float fy = (uv.y - .16667) / .83333; if (s > .5 && on > .5 && fy > 0.) c = mix(c, linear(texture2D(film, vec2(uv.x, fy)).rgb), play); return c; }
    void main() {
      vec2 d = (world.xz - mid.xz) / r; float l = min(1., length(d)); vec3 ray = normalize(world - cameraPosition); vec2 foot = (world + ray * ((level - world.y) / ray.y)).xz, c0 = (mid + normalize(mid - cameraPosition) * ((level - mid.y) / normalize(mid - cameraPosition).y)).xz;
      float zoom = mix(.46, .8, pow(l, 3.)); vec2 o = foot - c0; vec3 c = vec3(look(c0 + o * (zoom + .018 * l)).r, look(c0 + o * zoom).g, look(c0 + o * (zoom - .018 * l)).b);
      c *= vec3(1.02, .93, .8) * mix(1., .5, smoothstep(.8, 1., l)); c += vec3(1., .86, .66) * (smoothstep(.34, .0, length(d - vec2(-.5, -.52))) * .16 + smoothstep(.92, .98, l) * .1);
      gl_FragColor = vec4(mix(vec3(.5, .55, .6) * .2, c, held), mix(.25, 1., held));
      #include <colorspace_fragment>
    }`,
});
// steam over the cup
const steam = new T.Mesh(new T.PlaneGeometry(.085, .17), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float time; varying vec2 at; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main() { vec2 p = at; p.x += (n(vec2(at.y * 3. - time * .5, 1.)) - .5) * .5 * at.y; float s = n(vec2(p.x * 5., p.y * 2.6 - time * .42)); s = smoothstep(.48, .95, s) * smoothstep(.5, .1, abs(p.x - .5)) * smoothstep(0., .2, at.y) * smoothstep(1., .35, at.y); gl_FragColor = vec4(1., .9, .78, s * .3); }' }));
steam.position.set(.372, .145, -.232); steam.renderOrder = 5; desk.add(steam);

// ---------- turning ----------
let spread = -1, opening = 0, held = null, lens = { on: false, amount: 0, x: .245, z: .186 }, now = 0, lit = null, film_id = null, lastWheel = 0;
const clock = () => now;
function send(leaf, goal, wait = 0, time = 1.15) { leaf.goal = goal; leaf.move = { from: leaf.t, to: goal, start: clock() + wait, time: time * (.35 + .65 * Math.abs(goal - leaf.t)) }; if (still) { leaf.t = goal; leaf.move = null; } }
function turnTo(n) {
  n = clamp(n, -1, LAST); if (n === spread) return; const was = spread; spread = n; let wait = was === -1 ? .55 : 0; const many = Math.abs(n - Math.max(0, was));
  const order = n > was ? leaves : [...leaves].reverse(); for (const l of order) { const goal = l.i <= n ? 1 : 0; if (l.goal !== goal) { send(l, goal, wait, many > 2 ? .9 : 1.15); wait += many > 2 ? .07 : 0; } }
  say();
}
function say() {
  const w = list[spread - 1], box = $('#now'); document.documentElement.classList.toggle('open', spread >= 0); $('#hero').inert = spread >= 0; $('#bar').inert = spread < 0;
  $('#where').textContent = spread < 0 ? '' : w ? `${spread} of ${N}` : spread ? 'Contact' : 'Contents'; $('#back').disabled = spread < 0; $('#next').disabled = spread >= LAST;
  box.querySelector('h2').textContent = w ? w.name : spread === 0 ? 'Contents' : 'Write to me'; box.querySelector('p').textContent = w ? `${w.line}. ${w.result}` : spread === 0 ? 'Twelve works. Choose one on the page.' : 'naphat.nithisopa@gmail.com';
  const a = $('#go'); a.hidden = !w && spread !== LAST; if (w) { a.href = w.url; a.innerHTML = 'Open <span></span>'; a.lastChild.textContent = w.name; } else { a.href = 'mailto:naphat.nithisopa@gmail.com'; a.innerHTML = 'Write <span>an email</span>'; }
  history.replaceState(null, '', spread < 0 ? location.pathname : '#' + (w ? w.id : spread ? 'contact' : 'contents'));
}
const ray = new T.Raycaster(), at2 = new T.Vector2(), flat = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
const spot = (level) => { ray.setFromCamera(at2.set(mouse.u, mouse.v), camera); flat.constant = -level; return ray.ray.intersectPlane(flat, hit) ? book.worldToLocal(hit.clone()) : null; };
function under_pointer() {
  const p = spot(THICK * .55); if (!p) return null; const q = glass.userData.r && !lens.on ? Math.hypot(p.x - glass.position.x, p.z - glass.position.z) : 9; if (q < .066 || (q < .2 && lens.near)) return { lens: true };
  if (spread < 0) return p.x > -.01 && p.x < W + .03 && Math.abs(p.z) < H / 2 + .01 ? { cover: true } : null;
  if (Math.abs(p.x) > W + .012 || Math.abs(p.z) > H / 2 + .008) return null; const side = p.x < 0 ? 'left' : 'right', x = (side === 'left' ? 1 + p.x / W : p.x / W) * 1536, y = (p.z / H + .5) * 1152;
  const h = ready.get(side + spread)?.hot.find((k) => x > k.x && x < k.x + k.w && y > k.y && y < k.y + k.h); return { side, hot: h, film: side === 'right' && !!list[spread - 1] && y < 970 && x > 20, x: p.x };
}
const take = (on) => { lens.on = on; $('#lens').setAttribute('aria-pressed', on); $('#lens').textContent = on ? 'Put the lens down' : 'Pick up the lens'; };
$('#lens').onclick = () => { if (spread < 0) turnTo(0); take(!lens.on); }; $('#start').onclick = () => turnTo(0); $('#next').onclick = () => turnTo(spread + 1); $('#back').onclick = () => turnTo(spread - 1);
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; mouse.on = true; const u = under_pointer(); held = { u, x: e.clientX, y: e.clientY, from: u?.x, leaf: null, far: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { /* a test without a real finger */ } });
canvas.addEventListener('pointermove', (e) => {
  if (!held || !held.u?.side) return; const dx = e.clientX - held.x; held.far = Math.max(held.far, Math.hypot(dx, e.clientY - held.y));
  if (!held.leaf && Math.abs(dx) > 9) { const next = dx < 0; if ((next && spread >= LAST) || (!next && spread < 1)) return; held.leaf = leaves[next ? spread : spread - 1]; held.next = next; if (held.leaf) held.leaf.move = null; }
  if (held.leaf) { const p = spot(THICK); if (p) { const go = clamp((held.from - p.x) / (W * 1.55), -1, 1); held.t = clamp(held.next ? go : 1 + go, .002, .998); } }
});
const drop = (e) => {
  if (!held) return; const h = held; held = null; if (h.leaf) { const done = h.next ? h.t > .3 : h.t < .7; if (done) { spread += h.next ? 1 : -1; say(); } send(h.leaf, h.next === done ? 1 : 0); return; }
  if (e.type !== 'pointerup' || h.far > 9 || !h.u) { if (lens.on && !h.u && h.far < 9) take(false); return; }
  if (h.u.lens) { if (spread < 0) turnTo(0); take(true); } else if (h.u.cover) turnTo(0); else if (h.u.hot) { if (h.u.hot.go) location.href = h.u.hot.go; else turnTo(h.u.hot.turn); } else turnTo(spread + (h.u.side === 'right' ? 1 : -1));
};
canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) < 12 || performance.now() - lastWheel < 750) { if (Math.abs(d) > 4 && performance.now() - lastWheel > 500) lastWheel = performance.now() - 560; return; } lastWheel = performance.now(); turnTo(spread + Math.sign(d)); }, { passive: true });
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') turnTo(spread + 1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') turnTo(spread - 1); else if (e.key === 'Home') turnTo(0); else if (e.key === 'End') turnTo(LAST); else if (e.key === 'Escape') take(false); });

// the film of the open page starts when the pointer is over the picture
const video = document.createElement('video'); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none' }); const moving = new T.VideoTexture(video);
function roll(id, on) { if (still || !id) on = false; if (on && film_id !== id) { film_id = id; play.value = 0; video.src = `/templates/lib/films/${id}.mp4`; film.value = moving; } if (on && video.paused) video.play().catch(() => {}); if (!on && !video.paused && play.value < .02) video.pause(); return on && video.readyState > 2; }

// ---------- every picture of the film ----------
let wide = 1, view = { x: .13, y: .7, z: .56, ax: .13, az: 0 }, lean = { x: 0, y: 0 };
function frame(dt, time) {
  now = time; const on = mouse.on || held ? under_pointer() : null; lit = on; lens.near = !!on?.lens; canvas.style.cursor = lens.on ? 'none' : on ? (on.side && !on.hot ? (on.side === 'left' ? 'w-resize' : 'e-resize') : 'pointer') : 'default';
  if (held?.leaf) { held.leaf.t = damp(held.leaf.t, held.t, 18, dt); }
  let moved = false; for (const l of leaves) if (l.move) { const k = clamp((time - l.move.start) / l.move.time); l.t = mix(l.move.from, l.move.to, k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2); moved = true; if (k >= 1) { l.t = l.move.to; l.move = null; } }
  opening = damp(opening, spread >= 0 ? 1 : on?.cover ? .035 : 0, spread >= 0 ? 2.5 : 3.2, dt); if (still) opening = spread >= 0 ? 1 : 0; if (spread >= 0 && opening > .9995) opening = 1;
  // the book: how much paper lies on each side
  const done = leaves.reduce((s, l) => s + l.t, 0) / leaves.length, open = step(0, 1, opening), hinge = mix(HINGE, 0, open), inner = THICK - BOARD * 2, right = BOARD + inner * (1 - done * .92), left = BOARD + inner * (.02 + done * .94);
  fill(blocks[0], right, hinge); fill(blocks[1], left, hinge); blocks[1].visible = open > .96 && done > .04;
  const a = Math.PI / 2 * (1 + open), px = HINGE + Math.cos(a) * mix(THICK, HINGE * 2, open), py = Math.sin(a) * mix(THICK, HINGE * 2, open);   // the spine falls to the left, and the front board turns around its edge
  cover.position.set(px, Math.max(py, 0) - BOARD * (1 - open), 0); cover.rotation.z = Math.PI * open; if (open > .5) cover.position.y += BOARD * open; spine.scale.x = Math.max(.001, Math.hypot(px - HINGE, py)); spine.position.set((px + HINGE) / 2 - BOARD * .4 * (1 - open), py / 2 + BOARD / 2 * open, 0); spine.rotation.z = a;
  for (const l of leaves) {
    const near = Math.abs(l.i - .5 - done * leaves.length) < 2.6 || l.move || held?.leaf === l || l.i === spread || l.i === spread + 1; l.front.visible = l.back.visible = near && opening > .001; if (!l.front.visible) continue;
    const up = .00042, r = right - Math.max(0, l.i - 1 - spread) * up + .0002, le = left - Math.max(0, spread - l.i) * up + .0002; l.bend(r, le, hinge);
    const A = page('right', l.i - 1), B = page('left', l.i); if (l.front.material.map !== A.map) { l.front.material.map = A.map; } if (l.back.material.map !== B.map) { l.back.material.map = B.map; }
  }
  if (!inside.material.map) { inside.material.map = page('left', 0).map; inside.material.needsUpdate = true; endpaper.material.map = page('right', LAST).map; endpaper.material.needsUpdate = true; }
  // the film
  const w = list[spread - 1], quiet = w && !held?.leaf && leaves[spread].t < .01 && leaves[spread - 1].t > .99, want = quiet && (mouse.touch || on?.film || lens.on), rolling = roll(w?.id, want); play.value = damp(play.value, rolling && film_id === w?.id ? 1 : 0, 7, dt);
  for (const l of leaves) l.front.material.userData.on.value = l.i === spread + 1 && film_id === w?.id ? 1 : 0; lensMaterial.uniforms.on.value = film_id === w?.id ? 1 : 0;
  // the magnifying glass
  if (glass.userData.r) {
    lens.amount = damp(lens.amount, lens.on ? 1 : 0, 5, dt); const p = spot(.06); if (lens.on && p && mouse.on) { lens.x = damp(lens.x, clamp(p.x, -.42, .42), 12, dt); lens.z = damp(lens.z, clamp(p.z, -.2, .24), 12, dt); } else if (!lens.on) { lens.x = damp(lens.x, .245, 5, dt); lens.z = damp(lens.z, .186, 5, dt); }
    const k = lens.amount; glass.position.set(lens.x, mix(.0135, .062, k) + Math.sin(Math.PI * k) * .02, lens.z); glass.rotation.set(0, mix(1.28, .8, k), 0); glass.updateMatrixWorld();
    const u = lensMaterial.uniforms; u.mid.value.copy(glass.position); u.r.value = glass.userData.r; u.held.value = step(.35, .9, k); u.level.value = Math.max(left, right) * .8; eye.left.value = spread > 0 ? page('left', spread).map : spread === 0 ? page('left', 0).map : blank; eye.right.value = spread >= 0 ? page('right', spread).map : blank;
  }
  // pages far away are forgotten, so that a phone does not run out of memory
  if (!moved && ready.size > 12) for (const [key, v] of ready) { const n = +key.replace(/\D/g, ''); if (Math.abs(n - spread) > 2 && n && key !== 'right' + LAST) { v.map.dispose(); ready.delete(key); } }
  // the camera
  const tall = wide < 1.05, focus = tall && spread >= 0 ? (spread === 0 || spread === LAST ? -W / 2 : W / 2) : mix(HINGE + W / 2, 0, open), far = Math.max(1, 1.5 / wide), steep = mix(.86, 1.1, open);
  const goal = { ax: focus + (tall ? 0 : mix(-.015, 0, open)), az: tall ? mix(-.03, .085, open) : mix(0, .012, open), d: tall ? mix(.345, .315, open) / .536 / wide : mix(.98, .82, open) * far };
  for (const k of ['ax', 'az', 'd']) view[k] = still ? goal[k] : damp(view[k] ?? goal[k], goal[k], 3, dt); view.s = damp(view.s ?? steep, steep, 3, dt);
  lean.x = damp(lean.x, mouse.on && !mouse.touch ? mouse.u : 0, 3, dt); lean.y = damp(lean.y, mouse.on && !mouse.touch ? mouse.v : 0, 3, dt); const s = view.s + lean.y * .03, t = lean.x * .05;
  camera.position.set(view.ax + Math.sin(t) * view.d * .8, Math.sin(s) * view.d, view.az + Math.cos(s) * view.d); camera.lookAt(view.ax, 0, view.az);
  steam.material.uniforms.time.value = still ? 3 : time; steam.quaternion.copy(camera.quaternion); lamp.intensity = mix(6.6, 7.6, open);
  gl.render(scene, camera);
}
const show = stage(canvas, { frame, resize: (w, h) => { wide = w / h; camera.aspect = wide; camera.updateProjectionMatrix(); } });
if (show) {
  gl = show.gl; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1; if (show.phone) { big = 1024; mouse.touch = true; }
  const room = new T.Scene(), box = new T.Mesh(new T.BoxGeometry(4, 4, 4), new T.MeshBasicMaterial({ color: '#120b07', side: T.BackSide })), bulb = new T.Mesh(new T.PlaneGeometry(1.5, 1.1), new T.MeshBasicMaterial({ color: new T.Color('#ffd9ae').multiplyScalar(9), side: T.DoubleSide })), window_ = new T.Mesh(new T.PlaneGeometry(.9, 1.6), new T.MeshBasicMaterial({ color: new T.Color('#8fb0e6').multiplyScalar(1.6), side: T.DoubleSide }));
  bulb.position.set(-.9, 1.7, -.8); bulb.lookAt(0, 0, 0); window_.position.set(1.8, .6, .4); window_.lookAt(0, 0, 0); room.add(box, bulb, window_); scene.environment = new T.PMREMGenerator(gl).fromScene(room, .03).texture; scene.environmentIntensity = .34;
  const bar = $('#load'); loads.onProgress = (_, a, b) => { bar.style.transform = `scaleX(${a / b})`; }; loads.onLoad = () => {
    paintCover(stills.ring); document.documentElement.classList.add('ready'); show.start(); const id = location.hash.slice(1), k = id === 'contact' ? LAST : id === 'contents' ? 0 : list.findIndex((w) => w.id === id) + 1 || -1; if (k >= 0) turnTo(k);
  };
  loads.itemStart('words'); Promise.all(['700 40px Besley', '600 40px Besley', '400 40px Literata', '500 40px Literata', '600 40px Literata'].map((f) => document.fonts.load(f))).finally(() => loads.itemEnd('words'));
  for (const w of list) picture(w.id, `/templates/lib/works/${w.id}.webp`); picture('me', '/assets/img/portrait.webp'); picture('ring', '/templates/lib/works/ring.webp');
  window.deskbook = { leaves, turnTo, take, lens, get spread() { return spread; }, glass, camera, scene, play };
}
