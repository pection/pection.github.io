// Small parts that the four 3D designs share: Summit, Book on a desk, Ribbon and Bubble.
import { WebGLRenderer } from './three.js';

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
// 0 before a, 1 after b, and a soft change in between
export const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// goes towards a value at the same speed on a 60 Hz and on a 120 Hz screen
export const damp = (from, to, speed, dt) => mix(from, to, 1 - Math.exp(-speed * dt));

// The works are written in the page as a list, so they can be read without 3D. The scene takes them from there.
export const works = (list) => [...list.children].map((li, n) => ({
  n, li, id: li.dataset.id, cell: +li.dataset.cell, light: li.dataset.light, url: li.querySelector('a').href,
  name: li.querySelector('h3').textContent, line: li.querySelector('.line').textContent, by: li.querySelector('.by').textContent, result: li.querySelector('.result').textContent,
}));

// Draws again and again while the page can be seen. When a computer is too slow, the picture gets fewer pixels.
export function stage(canvas, { frame, resize, sharp = 1.75, ...options }) {
  let gl;
  try { gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', ...options }); } catch { document.documentElement.classList.add('flat'); return null; }
  const phone = matchMedia('(pointer: coarse)').matches;
  let ratio = Math.min(devicePixelRatio, phone ? Math.min(sharp, 1.5) : sharp), last = 0, slow = 0, seen = 0, size = '';
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, now = `${w} ${h} ${ratio}`;
    if (!w || now === size) return;
    size = now; gl.setPixelRatio(ratio); gl.setSize(w, h, false); resize(w, h, ratio);
  };
  const draw = (time) => {
    requestAnimationFrame(draw);
    if (document.hidden) { last = 0; return; }
    const gap = last ? time - last : 16; last = time; fit();
    frame(Math.min(gap, 50) / 1000, time / 1000);
    if (gap < 200 && ++seen > 30) { slow = damp(slow, gap, .05, 1); if (seen > 110 && slow > 24 && ratio > .8) { ratio = Math.max(.8, ratio * .8); seen = 0; slow = 0; } }
  };
  return { gl, phone, start: () => { fit(); requestAnimationFrame(draw); }, get ratio() { return ratio; } };
}

// Where the mouse or the finger is: x and y in pixels, u and v from -1 to 1
export function pointer(el) {
  const p = { x: innerWidth / 2, y: innerHeight / 2, u: 0, v: 0, on: false, touch: false };
  const move = (e) => { p.x = e.clientX; p.y = e.clientY; p.u = e.clientX / innerWidth * 2 - 1; p.v = 1 - e.clientY / innerHeight * 2; p.touch = e.pointerType === 'touch'; p.on = el.contains(e.target); };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { p.on = false; });
  return p;
}
