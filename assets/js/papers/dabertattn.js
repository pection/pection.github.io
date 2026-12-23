/*
 * The scene at the top of the DABertAttn page: three scenes from Figure 2 of the paper, one for each question.
 * The path tracer is in clevr.js. This file sets the camera, listens to the reader and fades the solids that a
 * step does not talk about.
 */
import { $, $$, animate, calm, clamp, mix, smooth } from 'paper';
import { SCENES, studio } from 'clevr';

const hero = $('#hero'), canvas = $('#scene'), label = $('#label'), articles = $$('#questions article');
const floor = () => (isDark() ? [28, 30, 33] : [217, 219, 221]); // --page in light and dark mode
const stage = studio(canvas, floor());

if (stage) {
  hero.classList.add('live-scene');
  let turn = 0, tilt = .4636, solids = [], stop = () => {}, drag = null;

  /* The scene sits right of the text, or under it on a phone. The widest of the three spans 77% of `wide`. */
  let text = 0;
  function look() {
    const w = canvas.clientWidth, h = canvas.clientHeight, beside = matchMedia('(min-width: 860px)').matches;
    const wide = beside ? Math.min(clamp(w * .62, 620, 980), (w - text - 32) / .772) : w * 1.16;
    const middle = beside ? Math.max(Math.min(w * .715, w / 2 + 345), text + 20 + wide * .374) : w / 2;
    stage.look({ around: turn, above: tilt, far: 11.22, zoom: 1.0945 * wide / w, shift: [middle / w - .5, (beside ? -.015 : .01) * h / w] });
  }
  function measure() {
    const words = document.createRange(), left = canvas.getBoundingClientRect().left;
    text = Math.max(...$$('.intro h1, .intro .lead').map(part => { words.selectNodeContents(part); return words.getBoundingClientRect().right - left; }));
    look();
  }
  const paint = () => stage.set(solids);

  function open(n) {
    stop();
    canvas.setAttribute('aria-label', articles[n].dataset.scene);
    label.hidden = true;
    solids = SCENES[n].map(solid => ({ ...solid, grow: 1, vivid: 1 }));
    const from = turn - .55;
    stop = animate(1100, t => {
      turn = mix(from, 0, smooth(t));
      solids.forEach((solid, i) => { solid.grow = Math.max(.02, smooth(clamp(t * 1.9 - i / solids.length * .9))); });
      look();
      paint();
    });
    choose(n);
  }

  /* Keep the colour of the solids a step is about, and turn the rest to plaster. */
  function choose(n) {
    const inputs = $$('input', articles[n]), at = inputs.findIndex(input => input.checked), show = inputs[at].value;
    $$('.step-notes p', articles[n]).forEach((note, i) => note.classList.toggle('off', i !== at));
    const keep = show ? show.split(',').map(Number) : solids.map((_, i) => i);
    return keep;
  }
  function step(n) {
    const keep = choose(n), from = solids.map(solid => solid.vivid);
    stop();
    solids.forEach(solid => { solid.grow = 1; });
    stop = animate(450, t => { solids.forEach((solid, i) => { solid.vivid = mix(from[i], +keep.includes(i), smooth(t)); }); paint(); });
  }

  const questions = $$('[name="question"]');
  questions.forEach((input, n) => input.addEventListener('change', () => {
    $('input', articles[n]).checked = true;
    open(n);
  }));
  articles.forEach((article, n) => article.addEventListener('change', () => step(n)));

  /* Drag to look around. A finger can still scroll the page up and down. */
  const spot = event => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
  function name(event) {
    const solid = stage.pick(...spot(event));
    canvas.style.cursor = solid ? 'help' : '';
    label.hidden = !solid;
    if (!solid) return;
    label.textContent = `${solid.size[0].toUpperCase()}${solid.size.slice(1)} ${solid.colour} ${solid.metal ? 'metal' : 'rubber'} ${solid.shape}`;
    const tall = { small: .7, large: 1.4 }[solid.size], [x, y] = stage.spot(solid.x, solid.y, tall);
    const left = clamp(x - label.offsetWidth / 2, 8, canvas.clientWidth - label.offsetWidth - 8);
    label.style.translate = `${left}px ${canvas.offsetTop + Math.max(4, y - label.offsetHeight - 8)}px`;
  }
  canvas.addEventListener('pointerdown', event => { drag = { x: event.clientX, y: event.clientY, turn, tilt }; canvas.setPointerCapture(event.pointerId); name(event); });
  canvas.addEventListener('pointermove', event => {
    if (!drag) { name(event); return; }
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 4) return;
    stop();
    solids.forEach(solid => { solid.grow = 1; });
    label.hidden = true;
    turn = drag.turn - dx * .006;
    if (event.pointerType === 'mouse') tilt = clamp(drag.tilt + dy * .004, .16, 1.2);
    look();
    paint();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { if (!drag) label.hidden = true; });

  addEventListener('themechange', () => stage.floor(floor())); // from _includes/theme.js, like isDark
  new ResizeObserver(measure).observe(canvas);
  document.fonts.ready.then(measure);
  measure();
  open(Math.max(0, questions.findIndex(input => input.checked)));
} else {
  canvas.remove();
  /* Without the live scene, the steps still show their notes. */
  articles.forEach(article => {
    const inputs = $$('input', article), notes = $$('.step-notes p', article);
    notes[0].hidden = true;
    const update = () => { const at = inputs.findIndex(input => input.checked); notes.forEach((note, i) => note.classList.toggle('off', i !== at)); };
    article.addEventListener('change', update);
    update();
  });
}
