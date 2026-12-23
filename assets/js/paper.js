/*
 * Shared by all paper pages. No libraries.
 * Each page's own drawings are in assets/js/papers/<id>.js, which import the helpers below.
 */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Call draw(t) every frame while t goes from 0 to 1. Returns a function that stops it.
   With reduced motion it goes straight to the end. */
export function animate(ms, draw, done = () => {}) {
  if (calm.matches) { draw(1); done(); return () => {}; }
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const t = clamp((now - start) / ms);
    draw(t);
    if (t < 1) frame = requestAnimationFrame(step); else done();
  });
  return () => cancelAnimationFrame(frame);
}

/* Match a canvas to its box on screen. Returns a context that draws in CSS pixels, and the box. */
export function fit(canvas, most = 2) {
  const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, most);
  const pw = Math.max(1, Math.round(w * ratio)), ph = Math.max(1, Math.round(h * ratio));
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const g = canvas.getContext('2d');
  g.setTransform(pw / w, 0, 0, ph / h, 0, 0);
  g.globalAlpha = 1;
  g.clearRect(0, 0, w, h);
  return [g, w, h];
}

/* Run once when the element first comes near the window. */
export function whenNear(element, run, margin = '300px') {
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    run();
  }, { rootMargin: margin }).observe(element);
}

/* Run once when most of the element can be seen. */
export function whenSeen(element, run, threshold = .5) {
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    run();
  }, { threshold }).observe(element);
}

/* Redraw when the box changes size, and when zooming changes how many pixels it needs. */
export function onResize(element, redraw) {
  new ResizeObserver(redraw).observe(element);
  let ratio = devicePixelRatio;
  addEventListener('resize', () => {
    if (devicePixelRatio === ratio) return;
    ratio = devicePixelRatio;
    redraw();
  });
}

/* Compile a WebGL2 program that fills the canvas. Returns null when the browser cannot. */
export function shader(canvas, fragment, options = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, ...options });
  if (!gl) return null;
  const build = (type, source) => {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part));
    return part;
  };
  const vertex = '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }';
  const program = gl.createProgram();
  gl.attachShader(program, build(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, build(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const places = {};
  const at = name => places[name] ??= gl.getUniformLocation(program, name);
  return { gl, program, at };
}


/* ---------- The page ---------- */

/* Mark the section being read in the bar. */
const jumps = new Map($$('.top ul a').map(link => [link.hash.slice(1), link]));
const reading = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) { jumps.get(target.id).removeAttribute('aria-current'); continue; }
    jumps.forEach(link => link.removeAttribute('aria-current'));
    jumps.get(target.id).setAttribute('aria-current', 'true');
  }
}, { rootMargin: '-45% 0px -50% 0px' });
jumps.forEach((_, id) => { const section = document.getElementById(id); if (section) reading.observe(section); });

/* Copy the BibTeX entry. */
$$('[data-copy]').forEach(button => {
  const label = button.textContent;
  button.hidden = !navigator.clipboard;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Copy failed, select the text instead';
    }
    setTimeout(() => { button.textContent = label; }, 2500);
  });
});

/* Open a figure at full size. Without this, the link opens the image itself. */
const zooms = $$('[data-zoom]');
if (zooms.length) {
  const dialog = document.body.appendChild(document.createElement('dialog'));
  dialog.className = 'zoom';
  dialog.innerHTML = '<button class="btn" type="button">Close</button><img alt="">';
  const picture = $('img', dialog);
  const close = () => dialog.close();
  $('button', dialog).addEventListener('click', close);
  picture.addEventListener('click', close);
  dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
  zooms.forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return; // let the browser open a new tab
    event.preventDefault();
    picture.src = link.href;
    picture.alt = $('img', link).alt;
    dialog.setAttribute('aria-label', picture.alt);
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
  }));
}

/* Tips on charts: <i data-tip="Name|value">. The same numbers are always in a table on the page. */
const marks = $$('[data-tip]');
if (marks.length) {
  const tip = document.body.appendChild(document.createElement('div'));
  tip.className = 'tip';
  tip.hidden = true;
  tip.setAttribute('aria-hidden', 'true');
  const hide = () => { tip.hidden = true; $$('.lit').forEach(mark => mark.classList.remove('lit')); };
  const show = event => {
    hide();
    const mark = event.currentTarget, [name, value] = mark.dataset.tip.split('|');
    tip.replaceChildren(Object.assign(document.createElement('strong'), { textContent: name }), value ?? '');
    tip.hidden = false;
    mark.classList.add('lit');
    const box = mark.getBoundingClientRect(), { offsetWidth: w, offsetHeight: h } = tip;
    const x = clamp(box.left + box.width / 2 - w / 2, 8, document.documentElement.clientWidth - w - 8);
    const y = box.top - h - 12 < 64 ? box.bottom + 12 : box.top - h - 12;
    tip.style.translate = `${x}px ${y}px`;
  };
  marks.forEach(mark => {
    mark.addEventListener('pointerenter', show);
    mark.addEventListener('pointerdown', show);
    mark.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') hide(); });
  });
  addEventListener('scroll', hide, { passive: true });
}

/* A group of radio buttons that shows one of several panels: <fieldset data-shows="#id">. */
$$('[data-shows]').forEach(group => {
  const panels = [...$(group.dataset.shows).children], inputs = $$('input', group);
  const update = () => panels.forEach((panel, i) => { panel.hidden = !inputs[i].checked; });
  group.addEventListener('change', update);
  update();
});
