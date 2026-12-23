/*
 * The tear-off calendar of the Kickstart project. Every day is already in the page as text, so this only turns the
 * sheets: with the two buttons, with the tiles, or by pulling the sheet itself.
 */
import { $, $$, clamp, calm } from 'paper';

const stage = $('#calendar'), sheet = $('#sheet'), edges = $('.edges'), tear = $('#tear'), back = $('#back'), tiles = $$('a.tile[data-n]');
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], THAI = stage.dataset.thai.split(' ');

/* Oldest first. After the newest day comes the sheet of the next one, which is still to be written. */
const days = $$('.day').reverse().map(part => ({
  n: +part.dataset.n, day: +part.dataset.day, title: $('h3', part).textContent, date: $('time', part).textContent.split(', ')[1], tomorrow: part.dataset.tomorrow,
}));
const newest = days.at(-1);
days.push({ n: newest.n + 1, day: (newest.day + 1) % 7, title: newest.tomorrow ?? 'Still to come', date: newest.tomorrow ? 'Still to come' : '', next: true });

let at = days.length - 2; // the day on top
let flying = [];          // sheets on their way down or up

/* Print a day on a sheet. */
function print(paper, { n, day, title, date, next }, kind = '') {
  paper.className = `sheet paper d${day} ${kind}${next ? ' next' : ''}`;
  $('.weekday', paper).textContent = NAMES[day];
  $('.thai', paper).textContent = THAI[day];
  $('.n :last-child', paper).textContent = n;
  $('.n', paper).style.setProperty('--digits', String(n).length);
  $('.date', paper).textContent = date;
  const link = $('.what a', paper);
  link.textContent = title;
  if (next) link.removeAttribute('href'); else link.href = `#day-${n}`;
  $('.corner .paper', paper).className = `paper d${(day + 1) % 7}`;
}

/* A loose sheet with a day on it, over the calendar. */
function loose(day, kind = '') {
  const copy = sheet.cloneNode(true);
  for (const name of ['id', 'aria-live', 'aria-atomic', 'style']) copy.removeAttribute(name);
  copy.inert = true;
  print(copy, day, `off ${kind}`);
  stage.append(copy);
  return copy;
}

/* What is left of the last two days, under the tin. */
function stubs() {
  $$('.stub', stage).forEach(stub => stub.remove());
  days.slice(Math.max(0, at - 2), at).forEach(({ day }) => {
    const stub = document.createElement('i');
    stub.className = `stub paper d${day}`;
    stage.append(stub);
  });
}

/* The buttons, the tiles and the edge of the block follow the day on top. */
function controls() {
  const { n, day, next } = days[at];
  tear.textContent = `Tear off day ${n}`;
  tear.setAttribute('aria-disabled', Boolean(next));
  back.textContent = `Put back day ${at ? days[at - 1].n : n}`;
  back.setAttribute('aria-disabled', !at);
  edges.className = `edges d${day}`;
  tiles.forEach(tile => (+tile.dataset.n === n ? tile.setAttribute('aria-current', 'true') : tile.removeAttribute('aria-current')));
}

/* Let a loose sheet move, then take it away. */
function move(paper, frames, options, done = () => {}) {
  const flight = paper.animate(frames, { fill: 'both', ...options });
  flying.push(flight);
  flight.onfinish = () => {
    flying = flying.filter(other => other !== flight);
    paper.remove();
    done();
  };
}
/* A quick reader does not have to wait. The first sheet falls by itself when the page opens. */
function settle() {
  $('.first', stage)?.remove();
  [...flying].forEach(flight => flight.finish());
}

const DOWN = 'cubic-bezier(.5, 0, .9, .55)', UP = 'cubic-bezier(.15, .6, .3, 1)';
/* A sheet hangs on one corner before it falls: the left one when it is pulled to the left. */
const fallen = side => `translate(${-12 * side}%, 160%) rotate(${32 * side}deg)`;

/* Turn to another day. The sheets on the way are torn off or put back, at most four of them. */
function go(to, held) {
  if (to === at || !days[to]) return;
  settle();
  const from = at, forward = to > from;
  at = to;
  controls();
  if (calm.matches) { print(sheet, days[to]); stubs(); return; }
  if (forward) {
    print(sheet, days[to]);
    stubs();
    days.slice(from, to).slice(0, 4).forEach((day, i) => {
      const paper = (!i && held?.paper) || loose(day), side = held?.side ?? 1;
      if (i) stage.prepend(paper); // the later day lies under the earlier one
      paper.style.transformOrigin = side > 0 ? '0 0' : '100% 0';
      move(paper, held
        ? [{ transform: held.transform, easing: DOWN }, { transform: fallen(side) }]
        : [{ transform: 'none', easing: 'cubic-bezier(.3, 0, .5, 1)' }, { transform: `rotate(${5 * side}deg)`, easing: DOWN, offset: .28 }, { transform: fallen(side) }],
      { duration: held ? 620 : 900, delay: i * 130 });
    });
  } else {
    const way = days.slice(to, from).slice(0, 4).reverse();
    way.forEach((day, i) => {
      const paper = loose(day, 'up');
      move(paper, [{ transform: fallen(1), easing: UP }, { transform: 'none' }], { duration: 620, delay: i * 130 },
        () => { if (i === way.length - 1) { print(sheet, days[at]); stubs(); } });
    });
  }
}

/* Pull the sheet. A short pull lets go again, a long one tears it off. Dragging up and down still scrolls the page. */
let hold = null;
sheet.addEventListener('pointerdown', event => {
  if (event.button || days[at].next) return;
  hold = { id: event.pointerId, x: event.clientX, y: event.clientY, width: sheet.offsetWidth };
});
addEventListener('pointermove', event => {
  if (hold?.id !== event.pointerId) return;
  const dx = event.clientX - hold.x, dy = event.clientY - hold.y;
  if (!hold.paper) {
    if (Math.hypot(dx, dy) < 6 || calm.matches) return;
    settle();
    hold.paper = loose(days[at]);
    hold.paper.classList.add('held');
    print(sheet, days[at + 1]);
  }
  hold.side = dx > 0 ? -1 : 1;
  hold.far = Math.max(Math.abs(dx), dy) / hold.width;
  hold.transform = `translate(${dx * .15}px, ${clamp(dy * .12, 0, 30)}px) rotate(${clamp(-dx / hold.width * 26, -15, 15)}deg)`;
  hold.paper.style.transformOrigin = hold.side > 0 ? '0 0' : '100% 0';
  hold.paper.style.transform = hold.transform;
});
function release(event) {
  if (hold?.id !== event.pointerId) return;
  const pulled = hold;
  hold = null;
  if (!pulled.paper) return;
  sheet.addEventListener('click', stop, { capture: true, once: true }); // the end of a pull is not a click
  setTimeout(() => sheet.removeEventListener('click', stop, { capture: true }));
  if (event.type === 'pointerup' && pulled.far > .22) go(at + 1, pulled);
  else move(pulled.paper, [{ transform: pulled.transform, easing: UP }, { transform: 'none' }], { duration: 260 }, () => print(sheet, days[at]));
}
const stop = event => { event.preventDefault(); event.stopPropagation(); };
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
sheet.addEventListener('dragstart', event => event.preventDefault()); // the link in it is not for dragging
sheet.addEventListener('click', event => { if (!event.target.closest('a')) go(at + 1); });

tear.addEventListener('click', () => go(at + 1));
back.addEventListener('click', () => go(at - 1));
tiles.forEach(tile => tile.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  go(days.findIndex(({ n }) => n === +tile.dataset.n));
}));

/* A link to a day opens it, also when it is one of the older ones that are folded away. */
function unfold() {
  const part = /^#day-\d+$/.test(location.hash) && $(location.hash);
  if (part) part.open = true;
}
addEventListener('hashchange', unfold);
unfold();
controls();
